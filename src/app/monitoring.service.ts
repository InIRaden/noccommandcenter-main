import { Injectable, DestroyRef, inject } from "@angular/core";
import { BehaviorSubject, Observable, of, timer, throwError } from "rxjs";
import { catchError, map, switchMap, tap } from "rxjs/operators";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ApiError, LogEntry, MonitoredService, ServiceStatus } from "./models";

const SEED: MonitoredService[] = [
  {
    id: "auth",
    name: "Auth Gateway",
    version: "v3.4.1",
    status: "UP",
    lastHeartbeat: new Date().toISOString(),
    region: "us-east-1",
    uptime: 99.98,
  },
  {
    id: "payments",
    name: "Payments API",
    version: "v2.11.0",
    status: "UP",
    lastHeartbeat: new Date().toISOString(),
    region: "us-east-1",
    uptime: 99.92,
  },
  {
    id: "search",
    name: "Search Cluster",
    version: "v1.8.7",
    status: "WARNING",
    lastHeartbeat: new Date().toISOString(),
    region: "eu-west-1",
    uptime: 98.41,
  },
  {
    id: "notifications",
    name: "Notifications Worker",
    version: "v0.9.3",
    status: "UP",
    lastHeartbeat: new Date().toISOString(),
    region: "us-west-2",
    uptime: 99.71,
  },
  {
    id: "billing",
    name: "Billing Service",
    version: "v4.0.2",
    status: "DOWN",
    lastHeartbeat: new Date(Date.now() - 120_000).toISOString(),
    region: "eu-central-1",
    uptime: 94.1,
  },
  {
    id: "cdn",
    name: "CDN Edge",
    version: "v5.2.0",
    status: "UP",
    lastHeartbeat: new Date().toISOString(),
    region: "global",
    uptime: 99.99,
  },
  {
    id: "analytics",
    name: "Analytics Pipeline",
    version: "v2.0.5",
    status: "UP",
    lastHeartbeat: new Date().toISOString(),
    region: "us-east-1",
    uptime: 99.55,
  },
  {
    id: "ml",
    name: "ML Inference",
    version: "v1.3.0",
    status: "WARNING",
    lastHeartbeat: new Date().toISOString(),
    region: "us-west-2",
    uptime: 97.8,
  },
];

const LOG_TEMPLATES = [
  { level: "INFO" as const, message: "Heartbeat OK — latency 42ms" },
  { level: "INFO" as const, message: "Connection pool healthy (12/50)" },
  { level: "WARN" as const, message: "Elevated p95 latency 380ms" },
  { level: "ERROR" as const, message: "Upstream timeout after 5000ms" },
  { level: "INFO" as const, message: "Cache hit ratio 94%" },
  { level: "WARN" as const, message: "Memory usage 82%" },
  { level: "ERROR" as const, message: "Failed to acquire lock on resource" },
  { level: "INFO" as const, message: "Deployment verified — version pinned" },
  { level: "INFO" as const, message: "Health probe responded 200" },
  { level: "WARN" as const, message: "Retry attempt 2/3 succeeded" },
];

@Injectable({ providedIn: "root" })
export class MonitoringService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly servicesSubject = new BehaviorSubject<MonitoredService[]>(SEED);
  private readonly errorSubject = new BehaviorSubject<ApiError | null>(null);
  private readonly errorModeSubject = new BehaviorSubject<0 | 404 | 500>(0);
  private readonly countdownSubject = new BehaviorSubject<number>(15);

  readonly services$ = this.servicesSubject.asObservable();
  readonly error$ = this.errorSubject.asObservable();
  readonly errorMode$ = this.errorModeSubject.asObservable();
  readonly countdown$ = this.countdownSubject.asObservable();

  constructor() {
    const POLL_INTERVAL = 15_000;
    const COUNTDOWN_INTERVAL = 1_000;

    // Main polling loop: fetch every 15 seconds
    timer(0, POLL_INTERVAL)
      .pipe(
        tap(() => {
          // Reset countdown to 15 when poll starts
          this.countdownSubject.next(15);
        }),
        switchMap(() =>
          this.mockFetch().pipe(
            tap((next) => {
              this.errorSubject.next(null);
              this.servicesSubject.next(next);
            }),
            catchError((error: ApiError) => {
              this.errorSubject.next(error);
              return of(this.servicesSubject.value);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();

    // Countdown timer: decrement every second
    timer(COUNTDOWN_INTERVAL, COUNTDOWN_INTERVAL)
      .pipe(
        tap(() => {
          const current = this.countdownSubject.value;
          const next = current > 0 ? current - 1 : 15;
          this.countdownSubject.next(next);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  setErrorMode(mode: 0 | 404 | 500): void {
    this.errorModeSubject.next(mode);
    if (mode === 0) {
      this.errorSubject.next(null);
    }
  }

  getLogs(serviceId: string): Observable<LogEntry[]> {
    const mode = this.errorModeSubject.value;
    if (mode !== 0) {
      return throwError(
        () => ({ code: mode, message: `Log stream unavailable (${mode})` }) as ApiError,
      );
    }

    const entries: LogEntry[] = Array.from({ length: 8 }).map((_, index) => {
      const template = LOG_TEMPLATES[Math.floor(Math.random() * LOG_TEMPLATES.length)];
      return {
        timestamp: new Date(Date.now() - index * 30_000).toISOString(),
        level: template.level,
        message: `[${serviceId}] ${template.message}`,
      };
    });

    return of(entries).pipe(
      map((logs) => logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp))),
    );
  }

  private mockFetch(): Observable<MonitoredService[]> {
    const mode = this.errorModeSubject.value;
    if (mode === 404) {
      return throwError(
        () => ({ code: 404, message: "Not Found — monitoring endpoint missing" }) as ApiError,
      );
    }
    if (mode === 500) {
      return throwError(
        () =>
          ({
            code: 500,
            message: "Internal Server Error — telemetry pipeline crashed",
          }) as ApiError,
      );
    }

    const current = this.servicesSubject.value;
    const next = current.map((service) => {
      const random = Math.random();
      let status: ServiceStatus = service.status;

      if (random < 0.08) {
        status = "DOWN";
      } else if (random < 0.25) {
        status = "WARNING";
      } else {
        status = "UP";
      }

      const heartbeat =
        status === "DOWN"
          ? new Date(Date.now() - Math.floor(Math.random() * 300_000)).toISOString()
          : new Date().toISOString();

      const uptime = Math.max(90, Math.min(100, service.uptime + (Math.random() - 0.5) * 0.05));

      return {
        ...service,
        status,
        lastHeartbeat: heartbeat,
        uptime: Number(uptime.toFixed(2)),
      };
    });

    return of(next);
  }
}
