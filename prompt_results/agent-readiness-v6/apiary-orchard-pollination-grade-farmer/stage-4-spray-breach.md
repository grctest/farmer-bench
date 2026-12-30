# Stage 4 — Spray breach

**Scope:** `contractBloomSpray` prices a bloom spray beside rented hives through standing, fee docket and colony health, not just a notice.

Audit context: seed `apiary-orchard-audit-106`, ruleset `realism_v1`, default opening, horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Partial — the fee docket is real and once-keyed; the fruit grade is never docked, and the standing/colony-health legs are only the separate probabilistic drift path.**

`contractBloomSpray` is live and derives breach evidence from persisted `spray_field` work orders (active/complete) whose applied tick falls inside the contract window. At apiary Night settlement it folds a 25% fee dock into `feeFactor` for a delivered/coordinated-absent contract. It does **not** dock the fruit lot grade (F106-02), and the contract settlement does not itself write standing or colony health; those only occur through the daily drift exposure roll (`spray_drift_exposure_probability = 0.1`, `spray_drift_health_loss_points = 5`).

## Gate evidence matrix

| Gate | Result | Evidence | Source (line) | Class |
|---|---|---|---|---|
| Exposed | pass | `contractBloomSpray` exported; called from the apiary Night settlement; `bloomSprayHiveRisk` is the advisory readout; `POLLINATOR_ADJACENCY` label points at `manage_bees,spray_field` | `src/farmbench/engine/apiary-gates.ts:152`; `src/farmbench/engine/bees.ts:1878-1895`; `bees.ts:707`; `work-order-label-checks.ts:225-250` | source-verified |
| Reachable | pass (annual) | Requires an `active`/`complete` `spray_field` work order on the contract's target field with `lastProgressTick ?? createdTick` within `[startDay, endDay]` and the contract's `yearIndex`. A block field can receive a spray order, but its `floweringFieldIds` entry never exists. | `apiary-gates.ts:152-183`; `bees.ts:1190-1225`, `1878-1888` | source-verified |
| Executed | pass | Settlement sets `bloomSprayBreach = sprayEvidence.bloomSpray`; `bloomSpray = breach && floweringFieldIds.has(targetFieldId)`; `beekeeperFallout({hivesAdjacent:true, bloomSpray, coordinated})`; `feeFactor` multiplies `(1 - feeDockShare)`; persists `bloomSpray`, `sprayOrderId`, `beekeeperFeeDockShare`, `deliveryBasis`. | `bees.ts:1878-2007`; `apiary-quality.ts:1128-1155` | source-verified |
| Effective | **partial** | Fee: intended 25% dock when uncoordinated; however `bloomSpray` is gated on `floweringFieldIds.has(targetFieldId)` at the settlement Night tick, and the field is at/past `grain_fill` by then (the code itself notes `endDay` is the 70% GDD boundary). In a normal contract the dock can therefore be 0 (F106-07). Standing: contract settlement discards `fallout.standingHit`; only the daily drift roll adds `beekeeperHit` → neighbour complaint (`BEEKEEPER_FALLOUT`). Health: only the daily drift roll subtracts `spray_drift_health_loss_points`; contract settlement does not. Grade: no path (F106-02). | `bees.ts:1329-1340`, `1878-1920`, `2122-2136`; `apiary-quality.ts:1128-1155`; `crop-completion-harvest.ts:1302`, `1452-1464`, `1531-1550` | source-verified |
| Observable | pass | `bloomSpray`/`sprayOrderId` in contract data, `BEEKEEPER_FALLOUT` notice, `POLLINATOR_ADJACENCY` work-order label, `get_apiary_quality` advisory | `bees.ts:2003-2006`, `2171`; `observe-alerts.ts:5736`; `work-order-label-checks.ts:250` | source-verified |
| Settled & durable | pass (fee) | Fee background is kept under the contract's persisted `feeFactor`; settlement posts once via `pollinationSettlementOnceKey`; `assertApiaryContracts` recomputes `settlementCents` from `feeFactor`. | `apiary-booking-fee.ts:74`; `invariants-livestock.ts:821-849`; `bees.ts:2072` | source-verified |
| Repeatable & economical | **fail** | Apple/grape/peach/cherry cannot bear in horizon; no block delivery; a 25% dock is small relative to the 4-year capital lockup (F106-01) | `perennial-blocks.ts:112`, `979` | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | `spray_field` creates the work order (has `fieldId`, `productId`, `rateLPerAc`, etc.); the breach is engine-derived, not a caller argument |
| Registration & availability | `spray_field` is a field_work mutation available M/A/E; `manage_bees` contract actions are available M/A/E |
| Dispatcher path | `spray_field` work order completion → persisted `WorkOrderState`; Night settlement `createApiarySystem` reads `contractBloomSpray(state, targetFieldId, contract)` |
| Handler | `contractBloomSpray` (`apiary-gates.ts:152`); `beekeeperFallout` (`apiary-quality.ts:1128`); `createApiarySystem` settlement (`bees.ts:1823-2020`) |
| Engine mutation | Reads `state.workOrders`; sets fee dock / settlement cents; persists breach fields. The daily tick separately rolls drift (`uniform`), subtracts colony health and increments `beekeeperHit` → complaint |
| Scheduler / Night caller | `spray_field` work order; apiary Night system at `endDay`; daily apiary tick for drift |
| Persisted state / invariants | `ApiaryPollinationContract.bloomSpray`, `sprayOrderId`, `beekeeperFeeDockShare`, `feeFactor`, `settlementCents`; invariant recomputes settlement |
| Observation / alerts | `BEEKEEPER_FALLOUT` notice, `POLLINATOR_ADJACENCY` label, `bloomSprayHiveRisk` observation; `bloomSpray` in contract readout |
| Ledger / NAV | Rent-out fee income posts once (cash debit / `custom_work` credit); internal contract moves no cash; NAV `apiary` + `environmentalQuality.honeyGradeCents` |
| Exact source symbols | `contractBloomSpray`, `beekeeperFallout`, `pollinatorNoticeActive`, `beeDriftExposureFactor`, `createApiarySystem` |
| Evidence class | source-verified; no runtime re-probe |

## Traced gaps

- **F106-02 confirmed at the current symbol owner.** `harvestBeeHazardFactor` (`crop-completion-harvest.ts:262`) detects `spray` at `flowering` with colonies and returns `factor: 0.88`, but line 1303 folds it only into `diseaseFactor`, which feeds `settledValueFactor` (`:1452`), not the `grade` expression (`:1531-1550`). `harvestBlock` (`perennial-blocks.ts:961`) has no `beeHazardLoss` or `contractBloomSpray` call at all. Thus a bloom-spray breach cannot dock fruit grade on either an annual or a perennial lot.
- **F106-07 (High, new): fee-dock gate can be off in a normal season.** Settlement requires `floweringFieldIds.has(targetFieldId)`, but `createAgronomySystem` runs before `createApiarySystem`, `endDay` is the 70% GDD boundary, and `stageForGdd` turns `grain_fill` at `>= 0.7` (`phenology.ts:549-550`, `STAGE_GDD_FRACTIONS.grain_fill = 0.7`). The apiary settlement therefore sees a `grain_fill` stand for a normally timelined contract and sets `bloomSpray=false` even when `bloomSprayBreach=true`; `fallout.feeDockShare` becomes 0. The code comment at `bees.ts:1851-1853` already states the stand is at or past `grain_fill` on settlement day for delivery, but the spray gate still re-checks flowering.
- **F106-07 also blocks the coordination relief logic**: `coordinated = pollinatorNoticeActive(...)` is combined with the same false `bloomSpray`, so the dispatcher cannot distinguish "coordinated" from "never docked".
- **F106-08 (Medium, new): contract settlement discards the standing hit; colony health is only the separate drift roll.** `beekeeperFallout` returns `standingHit: 12`, but the contract settlement only reads `feeDockShare`; the only `beekeeperHit` writer is the daily drift roll (`bees.ts:1329-1340`), which is gated on `uniform(...) < spray_drift_exposure_probability` and runs on the spray's active/complete tick, not the contract window. A late sheet that is flagged as a contract breach can incur no standing or colony-health effect at all.

## Findings referenced

- F106-02 (Medium, confirmed open): bloom-spray breach never docks fruit grade.
- F106-04 (Critical): no block harvest consumer.
- F106-07 (High, new): fee dock is gated on settlement-day flowering (normal stand is `grain_fill`).
- F106-08 (Medium, new): contract settlement drops standing hit; health/standing only via daily drift roll.


