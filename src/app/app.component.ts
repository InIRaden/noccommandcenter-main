import { AsyncPipe, CommonModule, NgClass, NgFor, NgIf } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  ChangeDetectorRef,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { timer } from "rxjs";
import { MonitoringService } from "./monitoring.service";
import { ApiError, LogEntry, MonitoredService, ServiceStatus } from "./models";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [CommonModule, AsyncPipe, NgFor, NgIf, NgClass],
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.css",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  private readonly destroyRef = inject(DestroyRef);
  private currentServices: MonitoredService[] = [];

  readonly services$ = this.monitoringService.services$;
  readonly error$ = this.monitoringService.error$;
  readonly errorMode$ = this.monitoringService.errorMode$;
  readonly countdown$ = this.monitoringService.countdown$;

  selectedId = "auth";
  logs: LogEntry[] = [];
  logError: ApiError | null = null;

  constructor(
    private readonly monitoringService: MonitoringService,
    private readonly cdr: ChangeDetectorRef,
  ) {
    this.monitoringService.services$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((services) => {
        this.currentServices = services;
        if (!services.some((service) => service.id === this.selectedId) && services.length > 0) {
          this.selectService(services[0]);
        }
        if (services.length > 0 && !this.logs.length) {
          const selected =
            services.find((service) => service.id === this.selectedId) ?? services[0];
          this.loadLogs(selected);
        }
      });

    // tick every second to update time-based displays under OnPush
    timer(0, 1000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.cdr.markForCheck();
      });
  }

  selectService(service: MonitoredService): void {
    this.selectedId = service.id;
    this.loadLogs(service);
  }

  setErrorMode(mode: 0 | 404 | 500): void {
    this.monitoringService.setErrorMode(mode);
    const currentService = this.selectedService(this.currentServices);
    if (currentService) {
      this.loadLogs(currentService);
    }
  }

  orderedServices(services: MonitoredService[]): MonitoredService[] {
    const rank: Record<ServiceStatus, number> = { DOWN: 0, WARNING: 1, UP: 2 };
    return [...services].sort((a, b) => {
      const statusDiff = rank[a.status] - rank[b.status];
      if (statusDiff !== 0) {
        return statusDiff;
      }
      return a.name.localeCompare(b.name);
    });
  }

  counts(services: MonitoredService[]): Record<ServiceStatus, number> {
    return services.reduce(
      (accumulator, service) => {
        accumulator[service.status] += 1;
        return accumulator;
      },
      { UP: 0, WARNING: 0, DOWN: 0 },
    );
  }

  selectedService(services: MonitoredService[] | null | undefined): MonitoredService | null {
    if (!services || services.length === 0) {
      return null;
    }
    return services.find((service) => service.id === this.selectedId) ?? services[0] ?? null;
  }

  timeAgo(iso: string): string {
    const diff = Math.max(0, Date.now() - new Date(iso).getTime());
    const seconds = Math.floor(diff / 1000);
    if (seconds < 60) {
      return `${seconds} dtk lalu`;
    }
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
      return `${minutes} mnt lalu`;
    }
    const hours = Math.floor(minutes / 60);
    return `${hours} jam lalu`;
  }

  statusDotClass(status: ServiceStatus): string {
    if (status === "DOWN") {
      return "status-dot status-dot-down";
    }
    if (status === "WARNING") {
      return "status-dot status-dot-warning";
    }
    return "status-dot status-dot-up";
  }

  statusBadgeClass(status: ServiceStatus): string {
    if (status === "DOWN") {
      return "badge-down";
    }
    if (status === "WARNING") {
      return "badge-warning";
    }
    return "badge-up";
  }

  statusToneClass(status: ServiceStatus): string {
    if (status === "DOWN") {
      return "text-status-down";
    }
    if (status === "WARNING") {
      return "text-status-warning";
    }
    return "text-status-up";
  }

  meterWidth(value: number, total: number): string {
    if (total === 0) {
      return "0%";
    }
    return `${Math.max(8, (value / total) * 100)}%`;
  }

  private loadLogs(service: MonitoredService): void {
    this.logError = null;
    this.monitoringService
      .getLogs(service.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (logs) => {
          this.logs = logs;
          this.logError = null;
        },
        error: (error: ApiError) => {
          this.logs = [];
          this.logError = error;
        },
      });
  }
}
