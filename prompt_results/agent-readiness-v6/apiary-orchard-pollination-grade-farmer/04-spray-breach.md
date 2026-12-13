# Stage 4 - Spray breach

`contractBloomSpray` must price a bloom spray beside rented hives through standing, fee docket and colony health, not just a notice.

## Trace

- **Exposed.** Spray orders (`spray_field`) and the apiary contract settlement; `manage_bees inspect_contracts` reports the contract's bloom-spray fields.
- **Reachable.** `contractBloomSpray(state, fieldId, contract)` scans persisted work orders for a `spray` with `spray_field` effect on that field that is `active` or `complete` and was applied (`lastProgressTick` or `createdTick` through `clockAtTick`) inside the contract year and day window. An undelivered pass is not a breach; no caller label is accepted.
- **Executed.** In the apiary Night tick a spray-induced drift exposure with no pollinator notice applies `beekeeperFallout({hivesAdjacent, bloomSpray, coordinated})`, adding its standing hit to the beekeeper standing and its health loss to the colony. At contract settlement the same helper supplies `feeDockShare` (0.25 when uncoordinated) to the fee factor.
- **Effective.** Standing falls 12 points on an uncoordinated bloom spray; the contract fee is docked 25%; colony health loses `spray_drift_health_loss_points`. On the fruit side, harvest computes `beeHazardLoss` from a completed flowering-stage insecticide and multiplies yield by `beeHazardYieldFactor` 0.88 when colonies forage.
- **Observable.** Settlement rows carry `bloomSpray`, `sprayOrderId`, `beekeeperFeeDockShare` and a delivery basis naming coordination and spray; harvest data carries `beeHazardLoss`; a bloom-spray hive risk is surfaced by observation/spray-planning tools.
- **Settled.** The docked fee reduces one once-keyed settlement; standing and colony health persist.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Evidence | spray order | `contractBloomSpray` | - | work orders | [[src/farmbench/engine/apiary-gates.ts#contractBloomSpray]] | source-verified |
| Standing/health | apiary Night | `beekeeperFallout` | standing hit, colony health | apiary, standing | [[src/farmbench/engine/apiary-quality.ts#beekeeperFallout]] | source-verified |
| Fee dock | contract settlement | `createApiarySystem` | fee factor | contract settlement | [[src/farmbench/engine/bees.ts#createApiarySystem]] | source-verified |
| Fruit yield | harvest | `beeHazardYieldFactor` | yield x0.88 | lot | [[src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor]] | source-verified |

## Findings in this stage

- **F106-02 (Medium):** a bloom-spray breach never docks the fruit grade. Harvest records `beeHazardLoss` and only multiplies yield by 0.88 when colonies forage; no grade cap or grade factor is applied to the fruit lot. The apiary side is priced (standing, fee, colony health), but the orchard's product quality is not, so the same breach is cheaper than intended for the fruit enterprise.

## Result

**Partially functional.** The breach is state-derived and has apiary economic consequences; the fruit-grade consequence is missing. Not runtime-probed.
