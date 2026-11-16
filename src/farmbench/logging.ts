/** Provides structured application logging with configurable levels and output formats. */
import type { LogLevel } from './settings.ts';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

/** Optional correlation fields attached to every structured log record. */
export interface LogContext {
  readonly run_id?: string;
  readonly day?: number;
  readonly phase?: string;
  readonly tool?: string;
  readonly request_id?: string;
}

// @lat: [[public-api#Public API and runtime#Logging]]
/** Minimal structured logger: severity-filtered JSONL emission with redaction. */
export interface StructuredLogger {
  log(level: LogLevel, message: string, context?: LogContext): void;
}

/** Construction options for the operator logger: level, secrets, and sink. */
export interface LoggerOptions {
  readonly level: LogLevel;
  readonly secrets?: readonly string[];
  readonly writeLine?: (line: string) => void;
}

// @lat: [[cli-and-operations#CLI and operations#Settings and logging]]
/** Creates the operator logger with level filtering and secret redaction. */
export function createLogger(options: LoggerOptions): StructuredLogger {
  const secrets = options.secrets ?? [];
  const writeLine = options.writeLine ?? console.error;

  return {
    /** Emits one structured JSONL record when its severity is enabled. */
    log(level, message, context = {}) {
      if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[options.level]) {
        return;
      }

      const entry: Record<string, string | number> = {
        timestamp: new Date().toISOString(),
        level,
        message: redact(message, secrets),
      };
      if (context.run_id !== undefined) {
        entry['run_id'] = redact(context.run_id, secrets);
      }
      if (
        context.day !== undefined &&
        Number.isSafeInteger(context.day) &&
        context.day >= 0
      ) {
        entry['day'] = context.day;
      }
      if (context.phase !== undefined) {
        entry['phase'] = redact(context.phase, secrets);
      }
      if (context.tool !== undefined) {
        entry['tool'] = redact(context.tool, secrets);
      }
      if (context.request_id !== undefined) {
        entry['request_id'] = redact(context.request_id, secrets);
      }
      try {
        writeLine(JSON.stringify(entry));
      } catch {
        // Logging is best-effort and must never change run behavior.
      }
    },
  };
}

/** Removes configured credential values before text reaches the log sink. */
function redact(value: string, secrets: readonly string[]): string {
  let result = value;
  for (const secret of secrets) {
    if (secret.length > 0) {
      result = result.replaceAll(secret, '[REDACTED]');
    }
  }
  return result;
}
