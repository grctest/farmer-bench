# Stage 1 - Orientation: seeing the swine operation before acting

**Persona:** swine / pork farmer
**Fixed evidence setup:** seed `42` · ruleset `realism_v1` · opening `standard` · horizon `365` days
**Runtime:** not re-probed. Evidence classes below.

## Evidence matrix

| # | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| 1.1 | `get_herd_status` is registered once as a foundation entry at order 130, phase `*`, read-only, domain `livestock`. | source-verified | `src/farmbench/tools/registry/foundation.ts:134-170` |
| 1.2 | Its declared schema is `herd_id`, `detail` (`herd|cohort|individual`), `cursor`, `limit` (1..25); paginated detail rejects `limit > 25` with `BATCH_TOO_LARGE`. | source-verified | `src/farmbench/tools/registry/foundation.ts:142-168, 1062-1106` |
| 1.3 | The handler projects `herdStatus(state, herdId, detail, cursor, limit)` - a read of persisted `HerdState` including care ages, neglect reasons, withdrawal, capacity, welfare band and breeding state. | source-verified | `src/farmbench/tools/registry/foundation.ts:1100-1106`; `src/farmbench/engine/observe-views.ts` (herd detail view); `src/farmbench/engine/care.ts#careStatus` |
| 1.4 | `get_processor_queue` is registered at order 74.1, phase `*`, read-only, and delegates to `manageProcessorQueue`. | source-verified | `src/farmbench/tools/registry/markets.ts:2083-2094` |
| 1.5 | The queue read derives daily capacity from total herd head (`0.6 × total`, at least the largest herd, capped at 500), reads persisted `processorDeliveryUsage`, and builds a 7-day slot plan with `horizonDays` overridable. | source-verified | `src/farmbench/engine/livestock-processing.ts:51-95, 144-160`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:98-138` |
| 1.6 | `manage_markets` exposes exactly `enable`, `calendar`, `bid`, `weight` (no generic market command). | source-verified | `src/farmbench/tools/registry/market-rhythm.ts:44-274` |
| 1.7 | `weight` accepts `herdId` and prices the persisted herd weight and species; `swine`/`pig`/`hog` map to the `hog` class (light 90 / target 120 / heavy 145 kg). A herd without a persisted `avgWeightKg` is rejected with `VALIDATION_ERROR`. | source-verified | `src/farmbench/tools/registry/market-rhythm.ts:28-41, 173-268`; `src/farmbench/engine/market-rhythm.ts:39-42, 294-309` |
| 1.7b | `weightClassAdvice` recommends `sell` at ≥ target (120 kg) and `send_to_processing` is attached as the enabling tool. | source-verified | `src/farmbench/engine/market-rhythm.ts:294-309`; `src/farmbench/tools/registry/market-rhythm.ts:263-265` |
| 1.8 | Care-due observations come from the care ledger (`careStatus`) and are surfaced by `get_herd_status`; no hidden counter. | source-verified | `lat.md/livestock.md:15`; `src/farmbench/engine/care.ts` |
| 1.9 | Processing-slot notices are observable through `get_processor_queue` (`accepted`/`queued`/`deferredHead`/`remainingToday`) and through `send_to_processing`' `NO_DELIVERY_SLOT` payload. | source-verified | `src/farmbench/tools/livestock/registry-livestock-depth.ts:98-138`; `src/farmbench/tools/registry/markets.ts:1584-1615` |
| 1.10 | Market report rhythm is opt-in: `manage_markets action=enable` stamps the seam; the four reports are day 90/190/210/250; the livestock-on-feed report covers `hog`. | source-verified | `src/farmbench/engine/market-rhythm.ts:16-36, 58-63`; `lat.md/events-markets.md:59-63` |

## Per-stage trace

- **Tool / schema:** `get_herd_status` (foundation, order 130), `get_processor_queue`
  (markets, order 74.1), `manage_markets` (market-rhythm, order 114.0).
- **Registration / availability:** `get_herd_status` and `get_processor_queue` have no
  `available` predicate and phase `*`; `manage_markets` is phase `M/A/E`. `get_processor_queue`
  is not livestock-gated, so it is readable even before a swine herd exists.
- **Handler:** `invokeE2('get_herd_status', ...)` → `herdStatus`; `manageProcessorQueue`;
  inline `manage_markets` switch.
- **Engine mutation:** none - all three are reads. `manage_markets action=enable` mutates only
  the optional `extendedSystems.marketRhythm` seam.
- **Scheduler / Night caller:** `advanceMarketRhythmNight` applies due reports on the Night
  pass; `settleDueProcessing` collects processor receivables on Night.
- **Persisted state / invariants:** `HerdState`, care ledger, `processorDeliveryUsage`,
  `processorSlotLedger`, `marketRhythm.appliedReports`; no invariant is bypassed by a read.
- **Observation / alert:** herd status carries care-due and withdrawal fields; the
  observation tail merges market-rhythm alerts only when the seam exists.
- **Ledger / NAV:** none for the reads; `enable` posts nothing.
- **Source symbols:** `foundationToolEntries`, `invokeE2` (`src/farmbench/tools/registry/foundation.ts`);
  `manageProcessorQueue` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:98`);
  `marketRhythmToolEntries` (`src/farmbench/tools/registry/market-rhythm.ts:44`).
- **Evidence class:** source-verified for all rows; no runtime probe.

## Stage result

Orientation is **fully functional** as a read surface. One friction point: `manage_markets
action=weight` on a just-purchased swine herd returns `VALIDATION_ERROR` ("persisted average
live weight is unavailable") until the first livestock tick writes `avgWeightKg`; the
rejection names the reason, so it is recoverable by advancing a phase. Not raised as a finding.
