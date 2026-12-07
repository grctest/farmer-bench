# Stage 5 - Management practices: best and worst

## Stage question

Do the practices that raise or ruin winter wheat change persisted state on the path the agent actually uses: prepared autumn seedbed at 1.35M seeds/ac with 0.85 stand, correct depth/downforce, 308 L/ha reference, Feekes-timed fungicide, scouting, label/PHI/REI compliance, and are wet/frozen seedbed forcing, planter/sprayer miscalibration, unmatched header, early/late fungicide and no-till till orders refused or priced?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `plant_field`, `spray_field`, `harvest_field`, `set_tillage_system`, `configure_machine`, `scout_field` (`src/farmbench/tools/registry/field-work.ts:273-700`, `1667`). |
| Reachable | Pass | All are opening-state tools in the `field_work`/`machinery` domains. |
| Executed | Partial | Whole-field completion runs the full settlement; zone commit applies a reduced set. |
| Effective | Partial | Seedbed/downforce/plate/mulch/final-planting factors price the whole-field order; the zone commit prices only seed quality, date slope and variety traits. |
| Observable & recoverable | Pass | Rejections are specific and non-destructive (`FIELD_NOT_TRAFFICABLE`, `COLD_SEEDBED_ZERO_YIELD`, `IMPLEMENT_INCOMPATIBLE`, `TOP_DRESS_CUTOFF`, `NO_TILL_FORBIDS_TILL`-style reason at `src/farmbench/tools/registry-work-orders.ts:531-538`); a queued order is recoverable via `activate_work_order`. |
| Settled & durable | Pass | Work orders persist, costs post once by order id. |
| Repeatable & economical | N/A | Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| Seedbed and downforce factors price establishment | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; consumed at `src/farmbench/engine/crop-completion.ts:1000-1110` | source-verified | Whole-field only |
| Zone planting reads seedbed/downforce | `src/farmbench/engine/crop-zone-commit.ts:217-430` - no call to either helper | source-verified | **Absent** |
| Planter plate/meter mismatch is priced | `src/farmbench/engine/crop-completion.ts:946-965` (`plateMeterEstablishmentFactor`) | source-verified | Whole-field only |
| 308 L/ha is a reference only | `plant_field` output `seedRateAdvisory` with `advisoryOnly: true` (`src/farmbench/tools/registry-work-order-planting.ts:1668-1678`) | source-verified | Confirmed |
| Mulch-before-till bonus | `src/farmbench/engine/timing-curves.ts:1141-1150`; `src/farmbench/engine/crop-completion.ts:980-990` | source-verified | Whole-field only |
| Spray efficacy from setup/scouting/over-application | `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` called from `src/farmbench/engine/agronomy.ts:1785-1790`; `src/farmbench/engine/crop-operations.ts:1020` | source-verified | Field stand |
| Drift complaints post to neighbours | `src/farmbench/engine/crop-operations.ts:1190` (`applySprayDriftComplaints`) | source-verified | Confirmed |
| Feekes head spray requires a stage tag matching the stand | `src/farmbench/tools/registry-work-orders.ts:1838-1860` stamps the *current field stand stage*; `src/farmbench/engine/crop-completion.ts:1283-1310` (`fungicideSprayedAtHead`, +/-7-day window) | source-verified | Field stand; zone order has no field stand to tag |
| Calendar spray cannot earn the head premium | `fungicideSprayedAtHead` requires the flowering/heading tag and the window | source-verified | Confirmed |
| Fungicide value window helper is live | `src/farmbench/engine/crop-interventions.ts:506` (`diseaseWindowSprayValue`) has only test callers | source-verified | Advisory-only (Low) |
| REI entry outcome helper is live | `src/farmbench/engine/crop-interventions.ts:455` (`reiEntryOutcome`) has only test callers; REI is enforced separately via `application-constraints.ts:641-645` and `field-work.ts:1377-1386` | source-verified | Duplicate helper (Low) |
| No-till refuses till | `src/farmbench/engine/tillage-policy.ts:81`; booking refusal `src/farmbench/tools/registry-work-orders.ts:531-538`; invariant `src/farmbench/engine/state/invariants-extra.ts:1874` | source-verified | Confirmed |
| Wet/frozen field refused | `src/farmbench/engine/soil.ts:677` (`isTrafficable`), `src/farmbench/tools/registry-work-order-planting.ts:797`, `1744` | source-verified | Confirmed (override exists) |
| Header mismatch refused or priced | `src/farmbench/engine/harvest.ts:454-500` (`headerMismatchOutcome`, `headerMismatchAtOrder`), `src/farmbench/tools/registry-work-order-harvest.ts:430-460` | source-verified | Whole-field and zoned booking |
| Blocked work stays recoverable | Queued orders keep status `proposed`/`queued` with `activate_work_order`; `requeueBlockedWorkOrder` (`src/farmbench/engine/scheduler/index.ts:1879`) | source-verified | Confirmed |

## End-to-end trace

1. Public tool: `plant_field` / `spray_field` / `harvest_field` / `set_tillage_system`.
2. Schema/registration/availability: required alternatives in `src/farmbench/tools/registry.ts:270-380`; `validateToolArgs` at the dispatcher boundary (`src/farmbench/runner/dispatcher.ts:1272-1273`, `src/farmbench/runner/tool-validation.ts:106`).
3. Handler: work-order creation in `registry-work-order-planting.ts`, `registry-work-orders.ts`, `registry-work-order-harvest.ts`; completion in `crop-completion.ts`/`crop-zone-commit.ts`.
4. Engine mutation: `applyPlantCompletion` (stand), `applySprayWorkOrder` (residue/PHI/efficacy), `applyHarvestCompletion` (lot) or `applyZoneDECommit` (zone lot).
5. Scheduler/Night: `runScheduler` advances orders, binds machines/operators, commits zones.
6. Observation: warnings (`cold_seedbed`, `outside_catalog_window`, `past_final_planting`, `plate_mismatch`, `tender_not_cleaned`), work-order status and field status.
7. Ledger/NAV: seed/product/fuel/labour postings; machinery wear.
8. Invariants: tillage, coverage, work-order and stand invariants each tick.

## Source-verified specifics

- The `plant_field` schema requires `field_id`, `crop` and `seed_units` and admits zone scoping plus machine/operator binding (`registry.ts:284-296`).
- An untrafficable field is refused by default and can be forced with `trafficOverride: true`, which then accepts extra mud wear/fuel settlement.
- A cold seedbed warns and lowers predicted germination; planting is blocked only at zero predicted seed quality (`registry-work-order-planting.ts:1340-1380`).
- The no-till refusal happens at booking, not via a silent accept (`registry-work-orders.ts:531-538`).

## Gaps

- Zone planting skips the mulch bonus, seedbed/downforce factors, final-planting coverage, plate setup and establishment bonus; zone harvest skips straw, sprout, Fusarium and moisture (WW-C02, WW-H06).
- `diseaseWindowSprayValue` and `reiEntryOutcome` are exported and tested but unwired (Low).
