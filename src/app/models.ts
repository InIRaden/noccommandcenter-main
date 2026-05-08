export type ServiceStatus = "UP" | "WARNING" | "DOWN";

export interface MonitoredService {
  id: string;
  name: string;
  version: string;
  status: ServiceStatus;
  lastHeartbeat: string;
  region: string;
  uptime: number;
}

export interface LogEntry {
  timestamp: string;
  level: "INFO" | "WARN" | "ERROR";
  message: string;
}

export interface ApiError {
  code: number;
  message: string;
}
