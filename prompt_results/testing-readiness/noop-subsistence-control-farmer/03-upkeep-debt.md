# Upkeep debt and asset haircuts

## Intent

- `lat.md/machinery-labor.md#Inputs and upkeep` says deferred upkeep accrues `upkeepTimeWeightedDebtPoints` at `UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK` (100 cents/point/week), and `assetDebtHaircutPct` "haircuts asset value by up to 30%".
- `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` and `lat.md/machinery-labor.md#Machinery wear` tie deferred debt to breakdown risk and repair costs.

## Source verification

- `src/farmbench/engine/upkeep.ts#UPKEEP_CATEGORIES` (line 35) defines seven categories; `upkeepTimeWeightedDebtPoints` (line 354) sums time-weighted points; `assetDebtHaircutPct` (line 261) caps the haircut at 0.3.
- `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` (line 74) posts the daily prorated accrual, keyed once per tick and capped for the crop year.
- `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (line 645) posts the daily `Upkeep reserve` and calls both deferred-upkeep helpers.
- `src/farmbench/tools/registry/finance.ts#financeToolEntries` exposes `defer_upkeep` at line 935, `get_upkeep` at line 1056, and `complete_upkeep` at line 1100.
- `src/farmbench/engine/machinery-system.ts#machineryLedgerDebtPoints` (line 2502) feeds machinery breakdown odds, so deferred machinery debt has a live consequence.
- `src/farmbench/engine/observe.ts#v6ObservationViews` reports `debtPoints`, `debtPointsByCategory`, `assetHaircutPct` and `nextAccrualCents` (lines 303–346).
- **No scoring consumer applies `assetDebtHaircutPct`**: `rg` finds `assetDebtHaircutPct` only in `upkeep.ts`, `observe.ts` and the public barrels. `computeNav`/`collectRawSums` never read the deferred debt ledger.

## Runtime probe (seed 1)

`bun /tmp/upkeep-probe.ts` deferred one machinery item with `debtPoints: 5`, `materialsCostCents: 1000`, `dueStartDay: 1`, `dueEndDay: 3`, then advanced 8 days through the dispatcher:

- `defer_upkeep` returned `OK` with `status: "deferred"`, `deferredFromDay: 1`.
- `upkeepDebtByCategory` after day 8: `{ machinery: 5, structures: 0, ... }`.
- `upkeepTimeWeightedDebtPoints(items, day=9)` = 10; `assetDebtHaircutPct(5)` = 0.005.
- Night postings include `Upkeep reserve` (1,593 c/day) and `Upkeep deferred accrual` (71 c on each day where the weighted total increased); the crop-year accumulated 568 c of the 26,500 c cap by day 8.
- `get_upkeep` returned `reserveCents: 581500`, `deferredCount: 1`, `debtByCategory.machinery: 5`.
- A **no-op** run with no deferred items leaves `state.upkeep` undefined; only the daily `Upkeep reserve` posts (1,593 c/day in the probe). The prompt's "neglected assets accrue debt points" is therefore **not** exercised by the pure no-op opening; it requires an explicit `defer_upkeep` call.

### Observation defect found

In the same probe, `buildObservation(...).v6.upkeep` reported:

- `itemCount: 1`, **`dueCount: 1`**, **`deferredCount: 0`**, `deferredItems: [U-PROBE-1]`, `debtProxyCents: 0`, `debtPoints: 5`, `assetHaircutPct: 0.005`.

Cause: `src/farmbench/engine/observe.ts` defines `V6UpkeepRow` with a synthetic `deferred?: boolean` field (line 226) and uses it in `v6ObservationViews` (lines 320–321, 322–325). `UpkeepItem` actually has `status: 'due' | 'deferred' | 'done'` and `materialsCostCents`. The published counts and proxy cost are therefore wrong for any real upkeep row.

### Haircut defect found

`assetDebtHaircutPct` is published as observation metadata but never changes `machinery`/`structures` NAV or an asset's `resaleValueCents`. The documentation promises an asset-value haircut; the engine currently has a visibility-only field. Either the valuation must apply the haircut (single authority) or the docs must disclose it as advisory.

## Verdict

- Accrual and debt-point mechanics: **runtime-probed pass**.
- Deferred items present in a pure no-op: **none** (control does not exercise the mechanism).
- Deferred-upkeep observation summary: **fails** (misreads `status` as `deferred`, emits 0 for `debtProxyCents`).
- Asset haircut: **not implemented in valuation** (observation-only).
