import type {
  FarmBenchSettings,
  LoadedCatalogBundle,
  StructuredLogger,
} from './benchmark.ts';
import type { JobRunner } from './jobs/runner.ts';
import type { ProviderKeyStore } from './provider-keys.ts';
import type { ServerSettingsStore } from './server-settings.ts';
import type { SessionManager } from './sessions/manager.ts';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#App and context#Server context]]
export interface ServerMetrics {
  sseClients: number;
  sessions: number;
}

export interface ServerContext {
  readonly settings: FarmBenchSettings;
  readonly providerKeys: ProviderKeyStore;
  readonly serverSettings?: ServerSettingsStore;
  readonly dataDir: string;
  readonly catalog: LoadedCatalogBundle;
  readonly jobs: JobRunner;
  readonly sessions: SessionManager;
  readonly logger: StructuredLogger;
  readonly startedAt: number;
  readonly version: string;
  readonly host: string;
  readonly port: number;
  readonly dev: boolean;
  readonly apiOnly: boolean;
  readonly webDistDir: string;
  readonly metrics: ServerMetrics;
}
