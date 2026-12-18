# Stage 13 - Profit, invariants and repeatability (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed. This document reasons about the fixed-seed year; it does not claim a run result.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Costs reconcile through the ledger | pass structurally | seed expense (flat or consumed inventory), fertilizer/lime/spray postings, fuel/wear per work order, drying fee and shrink at the outlet, freight, insurance premium, custom work: all post through `postLedgerEntry` with balanced legs (`src/farmbench/engine/ledger.ts#postLedgerEntry`) |
| Revenue through the graded 460 c/bu sale | pass structurally | `settledLotPriceCents` + `buildSettlementTicket`; spot reference is the catalog 460 base price, moved by the seeded market |
| Receivables/inventory/NAV | pass | scoring prices inventory, growing crops (`growingCropValueCents`), structures, liabilities and the optional environmental buckets (`src/farmbench/engine/scoring.ts#scoreFarmRun, computeNav`); dual holding/forced bases |
| Central thesis: shorter, frost-flexible, 195 ceiling, 96% yield, 55% disease earns its place only where frost escape matters | **partially represented** | Shorter season is real: 1,250 vs corn's 1,425 GDD and Sep 5-Oct 15 vs Sep 20-Nov 10 windows. Lower ceiling is real: 195 vs 220. 96% yield is applied only when the SKU is named. Frost escape is real via earlier maturity but inverted by hardiness (CE-07). The 55% disease trade-off is weak (CE-10). No counterfactual warm-field run is committed for this entity |
| Second season: rotation interval 1, continuous-corn penalty and pathogen/weed pressure durable | pass | `ROTATION_INTERVAL_YEARS.corn_early = 1`; `consecutiveCornSeasons` spans corn/corn_early across years; `refinedRotationQualityFactor` reads the bounded four-season history; unharvested carryover penalty (`field-history.ts#unharvestedCarryoverFitnessFactor`) |
| Guard paths fail safely: late/voided planting, untrafficable field, broken combine, wet bin | pass (each priced or refused, recoverable) | CE-03/CE-02 for lateness; `FIELD_NOT_TRAFFICABLE`; `machineGrounded`/pause with `repair_machine` + `activate_work_order`; wet bin clock + dryer path |
| 365-day run reaches terminal state without harness faults | **not verifiable** | No runtime probe authorized. Source-level: no corn_early-specific throw path was found on the happy path; the season is 365 days and the crop harvests within the year (`year_offset 0`, `requiredHarvestHorizonDays` 365 fallback) |
| Profitability is not inferred from the scripted reference | pass | The scripted reference is a different driver/opening; no claim is made here |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | whole-season tools (plant, spray, fertilize, irrigate, harvest, store, sell, finance) | standard surface | source-verified |
| Availability predicate | `availableToolsForState` + phases | no corn_early-specific lock | source-verified |
| Handler | per-domain handlers | shared corn path | source-verified |
| Engine mutation | `runTick` sixteen-slot canonical order, invariants each Night | one choke point | source-verified |
| Scheduler/Night | scheduler, agronomy, markets, finance Night passes | fixed order | source-verified |
| Persisted state/invariants | `FarmState` + `assertStateInvariants` | fail closed | source-verified |
| Observation | per-field status, sales slices, finance wall | bounded | source-verified |
| Ledger/NAV | `scoreFarmRun` dual basis | one policy hash | source-verified |
| Repeat path | year 2 on the same state | rotation memory bounded to four seasons | source-verified |

## Findings

- Overall economic viability of `corn_early` is **not established**: no fixed-seed 365-day run was executed (none is authorized), and the seed-premium/disease-trait issues (CE-10, CE-11) mean the advertised trade-off is only partly represented.

## Verdict

**Not verifiable** (economic result). Technical support for the full-year loop is present on the shared corn path; the benchmark must not read this as evidence of profitability.
