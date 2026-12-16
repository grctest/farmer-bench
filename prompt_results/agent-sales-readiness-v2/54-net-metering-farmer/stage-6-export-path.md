# Stage 6 - Export path

- Status: **works for metered energy-site surplus; advisory-only for standalone generator surplus**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/power-system.ts#creditPowerExportMeter` (524), `#standalonePowerSurplusKwh` (568), `#creditStandalonePowerSurplus` (587), `#powerExportQuoteCents` (596), `#settlePowerExport` (630), `src/farmbench/tools/registry/diversification.ts#sell_power_export` (298), `#settle_power_export` (310), `src/farmbench/tools/registry/operations.ts:999-1005`.

## What works

- A grid-export tool exists: `sell_power_export` (canonical) with `settle_power_export` as a registered alias. It pays the state-metered `exportMeterKwh` at the catalog export tariff, guarded by a `(year, meter-credit-sequence)` once key, refusing `GRID_DOWN` during an outage (`power-system.ts:652-679`).
- The meter is credited by `creditPowerExportMeter`, called from `settleEnergyContracts` (`diversified-enterprises.ts:1006-1008`) for the export share of generation from converted energy sites. That path is live and once-keyed.

## What is broken

- `creditStandalonePowerSurplus` has **no live caller** (only its own definition and an `authority-map.ts` entry). `standalonePowerSurplusKwh` is called only by the read at `operations.ts:1003` and by the advisory note at `diversification.ts:547-550`.
- The power status still advertises `enablingTool: 'settle_power_export'` for `standaloneSurplus`, but settling does not credit standalone generation. An agent following the hint gets `NO_POWER_EXPORT` (or settles someone else's meter balance).
- A farm with no converted energy site has no way to turn generator surplus into a receivable.

## Fix

Wire `creditStandalonePowerSurplus(state, generatedKwh)` into the export tool (or a dedicated action) behind the same once key, or delete the misleading enabling tool and state that standalone surplus is not sellable.
