# Gate 10 — Repeatable and economical

Verdict: **Partial**.

Repeatability: the storage loop is stateless-per-run and deterministic; a second season re-uses the same helpers. Prep stamps are year-scoped so the same bin can be prepped again next year. Pest/co-storage stamps refresh every Night.

Economy issues (source-verified):
- Drying fuel is charged only when `state.dryer` exists: `fuelCostCents = persistedDryer === undefined ? 0 : dryerFuelCostCents(...)` (`tools/registry/storage.ts:998`). The opening scenario defines no dryer (`engine/scenario.ts:119` structures list), and the enhancement pass found no production code path that ever creates one (`DryerAssetState` is only read or disposed; tests build it directly), so on-farm drying is always fee-only, understating support cost.
- Dryer service recovery is unreachable (F1), so a dryer that becomes `outOfService` is a permanent dead end within a run.
- Dust cleanup recovery is unreachable (F1), so explosion risk cannot be reduced by the agent.
- `NO_DRYER_FUEL` names `refuel_generator` (`tools/registry/storage.ts:994`, `:1097`), which refuels the backup generator, not the dryer (NEW-01).

No harness faults are asserted; nothing was executed. Guards reject safely (capacity, mixing, funds, custom codes) rather than mutating state.
