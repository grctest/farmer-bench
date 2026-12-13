# Stage 3: Application mechanics

Entity `compost`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | One `apply_soil_amendment` entry, order 24.95, phase `M/A/E` (`src/farmbench/tools/registry/soil-amendments.ts:43-81`). | source-verified |
| Reachable | Known amendment id, catalog-priced row, field exists, record cap not hit, cash covers the charge (`src/farmbench/engine/soil-amendments.ts:232-300`). | source-verified |
| Executed | `applySoilAmendment` appends the record and posts the ledger entry synchronously (`:308-375`). | source-verified |
| Effect: uptake | `uptakeFactor 1.04` multiplies the crop quality chain in agronomy (`src/farmbench/engine/agronomy.ts:1795`), capped by `MAX_AMENDMENT_UPTAKE_FACTOR` 1.2 (`src/farmbench/engine/soil-amendments.ts:74, 478-491`). | source-verified |
| Effect: water | `waterHoldingUplift 0.08` raises the water channel multiplier (`src/farmbench/engine/agronomy.ts:1969`; `src/farmbench/engine/soil-amendments.ts:494-505`, uplift capped at 0.3). | source-verified |
| Effect: N | 18 kg/ha amortised across `365 × 4` ticks inside the dated window (`src/farmbench/engine/crop-nutrients.ts:42-59`; caller `src/farmbench/engine/agronomy.ts:1391-1394`). | source-verified |
| Duration | Authored `durationDays` 365 plus a real `untilYearIndex`; `untilDay` is capped at 730 for the invariant (`src/farmbench/engine/soil-amendments.ts:179-209, 301-317`). | source-verified |
| Persisted | `field.amendments` record validated by `assertStateInvariants`. | source-verified |

## Trace

- Public tool: `apply_soil_amendment` (`src/farmbench/tools/registry/soil-amendments.ts:46`).
- Handler: the entry's `invoke` → `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221`).
- Engine mutation: `field.amendments` append; `fertilizer`/`cash` or `fertilizer`/`inventory` posting (`:318-353`).
- Scheduler/Night caller: agronomy per-tick pass (`src/farmbench/engine/agronomy.ts:1391, 1795, 1969`).
- Persisted state/invariants: `AmendmentRecord` fields and the 730-day `untilDay` bound (`:304-317`).
- Observation/alert: `get_amendment_status` (`src/farmbench/tools/registry/soil-amendments.ts:92-114`); `amendmentAlerts` (`src/farmbench/engine/soil-amendments.ts:387-430`) projected via `src/farmbench/engine/observe-views.ts:388`.
- Ledger/NAV: expense posted once; inventory credit when a matching lot is consumed.

## Findings

- **C-1 (High):** the out-of-window refusal returns an unregistered code. When the stand is at flowering/grain_fill/mature, `applySoilAmendment` returns `{ ok: false, code: 'OUT_OF_WINDOW' }` (`src/farmbench/engine/soil-amendments.ts:102-111, 235-237`), but `OUT_OF_WINDOW` is not in the result-code union (`src/farmbench/tools/tool-codes.ts`), so the dispatcher turns it into `HARNESS_ERROR` and records it in `session.harnessErrors` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **C-5 (Low):** partial inventory is ignored. `consumeAmendmentInventory` returns `null` unless the full field acreage is covered (`src/farmbench/engine/soil-amendments.ts:113-155`), after which the handler charges the full cash price and leaves every lot untouched (`:279-300`).
- **C-6 (Low):** no acre or zone scoping. The charge and record always cover `field.acres` (`:277, 282`), so an agent cannot treat a small area or a zone.

## Stage verdict

**Partial.** The three published effects genuinely reach persisted soil/crop state, but the window rejection is misclassified as a harness fault and inventory handling has gaps.
