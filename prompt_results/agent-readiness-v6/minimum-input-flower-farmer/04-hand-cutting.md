# Stage 4 - Hand cutting

Persona: minimum-input flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Evidence: source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Harvest settles through one flower completion path | source-verified | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | Re-checks cut window/cycle at completion; mints `FL-<orderId>` bunch lot |
| Repeat-cut readiness gate | source-verified | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady` | Requires stage `flowering`, cuts < expected, inside a catalog window |
| Catalog cut plan | source-verified | `src/farmbench/catalog/data/crops/cut_flowers.json` (4 cuts, Jun-Sep windows) | Valid plan; `createFlowerCuttingState` rejects invalid plans |
| Cut labour is charged per cut | source-verified | `src/farmbench/engine/labor.ts#postFlowerCutLabour`; `src/farmbench/engine/crop-completion.ts` (`Flower cut labour` ledger line) | Wage accrual when an employed worker posts; otherwise a `labor`/`cash` line from `HAND_HARVEST_LABOUR` (cut_flowers 4 crew / 12 h / 48,000c per acre divided by skill factor) |
| Dedupe key is per crop-year-cut (and scope) | source-verified | `src/farmbench/engine/labor.ts#flowerCutPostingKey` | Two zones cannot dedupe into one posting |
| Unique lot id per cut | source-verified | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`FL-${order.id}`); zoned path `src/farmbench/engine/crop-zones.ts#harvestZone` (`-cutN`) | Distinct per order/cut |
| Owner hours and fatigue are charged | source-verified | `src/farmbench/engine/labor.ts#updateWorkerDay`, `#recordOperatorHoursWorked`, `#withinOperatorDailyShiftCap` | Shared 1.5x shift cap; owner labour price is 0 |
| Zoned cut labour | source-verified | `src/farmbench/engine/crop-zones.ts#harvestZone` | Books its own cut labour with `field:zone` scope |
| Cut labour refusal reason is surfaced | source-verified | `src/farmbench/engine/labor.ts#postFlowerCutLabour` returns `reason`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` ignores it and harvests anyway | PPE/shift-cap refusal does not block the cut (F93-03) |

## Trace

- Public tool/action and schema: `harvest_field` (whole-field or `zoneId`/`zones[]`), `create_harvest_work_order`, `activate_work_order`.
- Registration and availability predicate: harvest is a proposal unless `requireRunnable`; needs a ready stand and, for zoned, eligible zones within `ZONE_ACRES_TOLERANCE`.
- Handler: `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`, then scheduler completion into `applyFlowerHarvestCompletion`.
- Engine mutation: stand reset or clear, bunch lot, field history (once per crop year at final cut), nutrient/residue settlement, harvest summary.
- Scheduler/Night caller: `src/farmbench/engine/scheduler/index.ts#runScheduler`; cut labour inside completion.
- Persisted state and invariants: `FlowerCuttingState` on the stand; `assertHistoryAndGradedLots`.
- Observation/alert: flower expiry/settlement notices via `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight`.
- Ledger/NAV settlement: cut labour posts once (worker wage or fallback `labor`/`cash`); bunch inventory enters NAV.
- Repeatability: four cuts per stand year by catalog; stand reset makes the next cut a fresh cycle.

## Gate verdict

Exposed: yes. Reachable: yes (with a cooler - see Stage 6). Executed: yes. Effective: yes. Observable: partly - the cut-labour refusal reason is dropped (F93-03). Settled: posts once. Repeatable: yes.

Stage verdict: functionally supported for hand cutting with a cooler; one Medium recoverability gap (F93-03).
