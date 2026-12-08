# Findings and fixes - three-enterprise shared-capacity farmer

Ranked.

## Counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

Enhancement pass: confirmed 2, corrected 0, invalidated 0, new 1.

---

## F105-01 - Medium - source-verified

- File/symbol: `src/farmbench/engine/power-system.ts#advancePowerNight` (ledger post at lines 356-372); `src/farmbench/engine/scheduler/work-orders.ts#enterpriseId` (lines 427,608).
- Why: work orders already carry an `enterpriseId`, but the shared-asset cost (generator fuel, and the corresponding wear) is posted as one farm-level `utilities`/`cash` entry with no enterprise key. With three enterprises contending for the same generator/cooler, the farm total is right but no enterprise can see its own cost, so per-enterprise profit and "is this enterprise worth running" cannot be measured from the ledger.
- Exact fix: thread `enterpriseId` (or the consuming work-order id) into the shared-asset ledger postings and aggregate a per-enterprise cost view; e.g. post each enterprise's pro-rata share by installed load or by work-order hours, or add an `enterpriseId` memo field and expose a grouped readout. Keep the single physical fuel decrement.
- Positive regression scenario: three enterprises each run orders that draw the generator; the per-enterprise cost report sums exactly to the farm-level fuel ledger entry, and each enterprise's profit changes when its own load changes.
- Negative regression scenario: with one enterprise active, the whole farm-level fuel cost is attributed to it and the total is unchanged from today.
- Re-verified: `power-system.ts:356-372` posts `utilities`/`cash` with no enterprise key; `WorkOrderState.enterpriseId` is at `work-orders.ts:427` and set at `:608` (source-verified).
- Fix assessment: valid as written. Collision note: `advancePowerNight` is shared by every power/energy report (solar, wind, outage), so the attribution field must be additive and optional - do not change the posting total here (the total is separately wrong, NEW-01).

---

## F105-L1 - Low - source-verified

- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts` line 608 (`enterpriseId: input.enterpriseId ?? input.fieldId`).
- Why: when an order omits `enterpriseId`, it defaults to `fieldId`. Two distinct enterprises working the same field collapse into one round-robin queue key (`work-orders.ts:1489-1508`), so fairness between them is not enforced.
- Exact fix: require an explicit `enterpriseId` for multi-enterprise runs, or key the queue by `enterpriseId + fieldId` when enterprises share a field.
- Positive regression scenario: two enterprises on one field with equal priority alternate dispatches instead of one dominating.
- Negative regression scenario: a single-enterprise field keeps its current queue behaviour.
- Re-verified: the default is still at `work-orders.ts:608`, and the round-robin still groups by `order.enterpriseId ?? order.fieldId` at `:1489` (source-verified).
- Fix assessment: valid as written.

---

## New findings (enhancement pass)

## NEW-01 - Medium - source-verified

- File/symbol: `src/farmbench/tools/registry/infrastructure.ts#refuel_generator` (cost at 730, ledger at 744-756, tank fill at 769,777); `src/farmbench/engine/power-system.ts#advancePowerNight` (cost at 356, ledger at 357-372, burn-down at 377-380).
- Why: generator fuel is charged to cash twice for the same litre. `refuel_generator` prices the delivered litres with `fuelDeliveryCostCents` and debits `fuel_expense`/credits `cash` while adding them to `generatorFuelL`. On every carried outage night `advancePowerNight` burns those same litres and again posts `fuelDeliveryCostCents` to `utilities`/`cash`. A refuelled generator therefore pays the diesel price plus delivery fee at purchase and again at burn. (The dedicated grain-dryer automation does not have this defect: it checks the persisted `fuelGallonsAvailable` tank before charging once, `automation-effects.ts:501-539`.)
- Exact fix: charge the fuel once. Either treat the generator tank as an asset (refuel debits a fuel-inventory asset, the burn debits `utilities` and credits that asset, with no second cash credit), or stop posting cash at burn and publish consumption as a non-cash memo. Keep `generatorNightFuelLitres` as the single litre authority.
- Positive regression scenario: refuel 100 L, run one outage night that burns N L; total cash spent is the delivered price of 100 L (not 100 + N), `generatorFuelL` falls by N, and the utilities expense for the night equals the delivered cost of N L only once.
- Negative regression scenario: a generator whose fuel arrived from the opening scenario (no refuel posting) still expenses its burned litres once; a night with zero carrying load posts nothing.

---

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F105-01 | Confirmed (Medium); fix valid |
| F105-L1 | Confirmed (Low); fix valid |
| NEW-01 | New (Medium): generator fuel double-charged at refuel and at burn |

No finding was invalidated and none required a severity change. Stage-1 was corrected where it cited `dailyLaborCycle` at `labor-system.ts:500-517`: `dailyLaborCycle` is at `:133`; `:500-517` is part of `runNightDomainPasses` (`:487-525`).
