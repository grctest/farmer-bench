/** Shared run-usage schema and normalization for result records.
 *
 * Purpose: keep usage validation out of the result-record module while
 * preserving the public re-exports from `runner/results.ts`.
 *
 * Owner: runner/run-usage.ts.
 */
import { type Static, Type } from '@sinclair/typebox';

/** Optional inference telemetry; never a score input. */
export const RunUsageSchema = Type.Object(
  {
    promptTokens: Type.Integer({ minimum: 0 }),
    completionTokens: Type.Integer({ minimum: 0 }),
    totalTokens: Type.Integer({ minimum: 0 }),
    costMicros: Type.Optional(Type.Integer({ minimum: 0 })),
    wallClockMs: Type.Optional(Type.Integer({ minimum: 0 })),
  },
  { additionalProperties: false },
);

/** Validated run usage record derived from its TypeBox schema. */
export type RunUsage = Static<typeof RunUsageSchema>;

// @lat: [[runner-internals#Runner internals#Results and provenance]]
/**
 * Normalizes provider usage into the result-card contract.
 *
 * Providers occasionally report a total that is not the sum of the prompt and
 * completion counts. The result schema requires the identity
 * `total = prompt + completion`, so use that sum rather than discarding an
 * attempt or producing an invalid card. Callers that need to preserve the
 * discrepancy should record it separately in attempt telemetry.
 */
export function normalizeRunUsage(usage: {
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
}): RunUsage {
  const promptTokens = Math.max(0, Math.round(usage.promptTokens));
  const completionTokens = Math.max(0, Math.round(usage.completionTokens));
  const declaredTotal = Math.max(0, Math.round(usage.totalTokens));
  if (promptTokens + completionTokens === 0 && declaredTotal > 0) {
    return {
      promptTokens: declaredTotal,
      completionTokens: 0,
      totalTokens: declaredTotal,
    };
  }
  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
  };
}
