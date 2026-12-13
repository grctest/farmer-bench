# Stage 6 - Settlement

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Lot creation | `harvestToInventory` (`src/farmbench/engine/harvest.ts:70-...`, called at `crop-completion-harvest.ts:1292-1335`) with `id: L-<order.id>` |
| Loss-adjusted yield | `harvestedYield` (`crop-completion-harvest.ts:608-615`) x quality/stone/combine/exposure factors (`:1300-1320`) |
| Test weight / grade | `harvestGrade`, `grainTestWeightBand`, `harvestQualityOverlay` (`src/farmbench/engine/harvest.ts`, `crop-quality.ts`) |
| Cracked-grain report | `combineLoss.crackedGrainPct` -> lot `harvestReport` / dockage |
| Lot quantity/value | integer bushels (`Math.round`), value from base price × quality |
| Ledger | harvest cost, fuel, wear and repair via the operation completion ledger |
| NAV | `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`); score `scoreFarmRun` (`:1334`) |
| Sale outlets | `settle_elevator` (`logistics.ts:1414`), `sell_spot` (`markets-tool-sell-spot.ts:128`), `sell_direct` (`market-channels.ts:465`) |

## Sale parity for cracked grain / header / rock consequences

- Cracked grain reaches cash as dockage at settlement: the lot's cracked share is
  priced by `settledLotPriceCents`/`crackedGrainDockageCents` in the elevator
  path (`logistics.ts:1812-1820`) and via the lot's persisted value in the spot
  path (`markets-tool-sell-spot.ts:640-700`), not only as an observation.
- Header mismatch loss reduces lot quantity before valuation, so it reaches
  cash through the smaller/cheaper lot.
- Rock downtime keeps the machine out of service, which blocks later orders
  (`registry-work-order-zones.ts:286-295`) - a real cost, not a notice.

## Durability

- Invariants on every mutating call (`src/farmbench/runner/dispatcher.ts:1547-1570`,
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`) reject
  invalid lot/order state before commit.
- Work-order ids are allocated by `allocateWorkOrderId`; lot ids are
  `L-<order.id>`, so no duplicate lot per order.

## Stage verdict

**Fully functional (source-verified).** Loss outcomes reach the lot, the ledger
and the sale outlets; state is invariant-guarded before commit.
