# Stage 2 — View application

**Verdict: PARTIAL.** Both transforms are live and reachable, but the run-config fidelity knobs are dead (FB-07), one public surface applies the wrong transform (FB-12), and the four-level type is not accepted by `createRun` (FB-16).

## The two transforms and their live callers

`src/farmbench/runner/observability.ts` owns both:

- `#applyObservability(observation, options)` rewrites the canonical `Observation`. Live callers: `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 540) and `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (line 91).
- `#applyAgentObservability(value, options)` rewrites arbitrary read-tool payloads. Live callers: `dispatcher-transcript.ts#observationWithSessionContext` (line 72, for every read tool except `get_observation`) and `src/farmbench/runner/play.ts#playBriefing` (line 180, incorrectly applied to the canonical observation — FB-12).

**Live-caller chain (dispatcher):** `runProviderDay` → `invokeTool` → `invokeToolDispatch` → `invokeToolCore` → `observationWithSessionContext` → `applyObservability` / `applyAgentObservability`.

No engine module calls either transform. `session.observability` is assigned once in `src/farmbench/runner/dispatcher.ts#createSession` (from `SessionOptions.observability`, else `state.runConfig?.observability`, else `full`) and has no writer afterwards.

## Exact rewrites per level

### `applyObservability` on the canonical `Observation` (`observability.ts:185`)

| Level | Slices rewritten |
|-------|------------------|
| `full` | None — returns the input object by identity (line 190). |
| `noisy` | `fields[]`: `soilWaterMm` ×(1±8%), `soilTemperatureC` ±1 °C, `gddAccrued` ×(1±3%). `herds[]`: `healthPct` ±3 points, `feedReserveKg` ×(1±5%) floored at 0. `alerts`: may append a synthetic `observability:ambiguous-alert`. Adds `observability {level, reportKey, notes}`. Ids, head counts, record counts and all other slices untouched. |
| `delayed` | `notices` filtered to `yearIndex*365 + day < yearIndex*365 + runDay` (strictly before today). `activity.postings` and `activity.events` emptied. `alerts` filtered to `expiresAtTick === undefined || expiresAtTick <= tick`. `activity.transcript`, `deadlines`, `fields`, `herds`, `workOrders`, `finance`, `yesterday` untouched (FB-13). Adds `observability`. |
| `missing` | `fields`, `herds`, `workOrders`, `notices` each filtered independently at a 20% per-id rate. Rewrites `fieldCount`, `workOrderIds`, `workOrderCount`, `noticeCount`. Leaves `noticesDropped`, `actionableNotices`, `capacity`, `readiness.herdCare`, `speciesChoreView`, `poultryNextActions`, `advisoryProjection.fieldIds/herdIds`, `alerts` and `deadlines` stale or full (FB-08). Adds `observability` with an `omitted` note. |

### `applyAgentObservability` on arbitrary read payloads (`observability.ts:351`)

| Level | Rewrites |
|-------|----------|
| `full` | Identity (line 362). |
| `noisy` | Object-valued numbers whose key is in `NOISY_NUMERIC_KEYS` are rescaled (soil water 8%, soil temperature 1 °C, GDD 3%, herd health 3 points, feed 5%, water 5%). Primitive array numbers are rescaled only when `noisyScalars` is set, which the dispatcher never sets. |
| `delayed` | Only values under keys in `CURRENT_DAY_KEYS` (`notices`, `postings`, `events`, `transcript`, `activity`) are filtered by `day === currentDay` (with an optional year match). Everything else, including a root-level array, is untouched (FB-01, FB-14). |
| `missing` | Arrays whose containing key is in `MISSING_RECORD_KEYS` are filtered at 20% per id. No sibling totals are reconciled; the root note explicitly says "sibling totals remain as originally reported" (FB-02). |

## Defects

### FB-07 (Medium) — catalog/run-config fidelity knobs have no consumer
`src/farmbench/engine/run-config.ts#resolveRunConfig` resolves `noisePct`, `delayHours`, `missingRecordPct` and `ambiguousAlertPct` from `src/farmbench/catalog/data/run-modes/modes.json` (noisy 8/0/5/50, delayed 5/24/10/25) and persists them in `RunConfigState` (`engine/state/advanced-systems-state.ts`); `engine/state/invariants-advanced-systems.ts#assertRunConfig` validates them. A grep over `src/` finds no reader other than that invariant: `applyObservability` hard-codes its own bands (8% water, 3% GDD, 3 health points, 1 °C, 5% feed), a 20% missing rate and a 50% ambiguity roll, applies no noise/missing/ambiguity at `delayed`, and has no catalog row for the four-level `missing` level. The published knobs are therefore decorative, and the implemented behaviour contradicts the catalog.

### FB-12 (Medium) — `playBriefing` applies the generic payload projection to the canonical observation
`src/farmbench/runner/play.ts#playBriefing` calls `applyAgentObservability(buildObservation(state), …)` instead of `applyObservability`. Consequences under the same level: `delayed` loses the expiry-aware alert filter but keeps all alerts; `missing` drops more record kinds (including `alerts` and `deadlines`, plus any payload array named in `MISSING_RECORD_KEYS`) without fixing `fieldCount`/`workOrderCount`/`noticeCount`; `noisy` uses different noise keys and never adds the ambiguous alert. `farmbench play --observability <level>` therefore shows a different farm than `get_observation` at the same level. The session itself is created with the level (`startPlayDay` → `createSession`), so only the briefing diverges.

### FB-16 (Low) — `createRun({observability:'missing'})` crashes instead of rejecting
`RunConfigState.observability` is the three-level engine type (`engine/state/advanced-systems-state.ts`), but `resolveRunConfig` indexes `FALLBACK_OBSERVABILITY[observability]` and immediately reads `noise.noisePct` (`run-config.ts`), so a JavaScript caller passing the fourth level gets a `TypeError: Cannot read properties of undefined`, not a `RangeError` naming the valid set. The CLI and season paths deliberately exclude `missing` from `createRun` and pass it only to `createSession` (`season/attempt.ts`), so this only hits direct API callers.

## What works

- Both transforms are pure: they copy and never mutate the input, and they are never called from an engine system.
- Full fidelity is the identity on both paths.
- The level reaches the provider prompt and the dispatcher read path from the same `session.observability` value.
- `parseObservabilityLevel` accepts all four documented levels, so `missing` is legal for a session even though it is not legal run-config state.
