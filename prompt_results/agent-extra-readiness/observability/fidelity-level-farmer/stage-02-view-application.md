# Stage 2 — View application

**Claim under test:** trace `applyObservability` and `applyAgentObservability` to see which slices each level rewrites.

**Source-verified.** `src/farmbench/runner/observability.ts#applyObservability` (lines 185–272): `full` returns the input unchanged (line 190); `noisy` rewrites `fields` (soilWaterMm ±8%, soilTemperatureC ±1, gddAccrued ±3% via `#transformFields` lines 98–117), `herds` (healthPct ±3 points, feedReserveKg ±5% via `#transformHerds` lines 120–150) and `alerts` (may append an ambiguous alert, `#ambiguousAlerts` lines 163–178); `delayed` filters `notices` to `day < runDay`, empties `activity.postings`/`activity.events`, and filters alerts to `expiresAtTick <= tick` (lines 213–238); `missing` drops ~20% of fields/herds/workOrders/notices via `#withoutRecord` (lines 152–160) and republishes `workOrderIds`, `workOrderCount`, `noticeCount` (lines 240–271).

`#applyAgentObservability` (lines 339–356) projects arbitrary read-tool data through `#projectValue`: `delayed` strips current-day keys (`CURRENT_DAY_KEYS` lines 280–286), `missing` drops records from `MISSING_RECORD_KEYS` (lines 289–312), `noisy` perturbs only keys in `NOISY_NUMERIC_KEYS` (lines 314–321, 400–411).

**Live callers:** `src/farmbench/providers/prompt.ts#buildDayPrompt` line 373 (prompt observation); `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` line 88 (observability applied to `get_observation` results) and line 72 (`applyAgentObservability` on other reads); `lat.md/providers.md#Providers#Fidelity and perturbation` line 39 documents all of this.

**Verdict:** PASS — both helpers are live; rewrites are view-only (the functions accept observations/data, never `FarmState`).
