# Stage 10 - Profit, invariants and repeatability

A fixed-seed year must reconcile SKU price, deposit, delivery, seed expense, planting and bunch yield, and a second season must preserve lot identity, inventory and expense persistence.

**Verdict: Not verifiable (economics); Partial for source-level invariants.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Price -> deposit -> delivery -> expense chain is traceable | Pass | source-verified | `src/farmbench/engine/input-market.ts:661-846`, `1048-1132`; `src/farmbench/tools/registry-work-order-planting.ts:1655-1684` |
| Bunch basis (not bushels) | Pass | source-verified | Crop rows price `bunch`; `src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre` returns null on a unit mismatch |
| Seed expense posts once | Pass | source-verified | `markPlantingSeedSettled` plus the consumption key (`input-market.ts:1486-1545`) |
| Invariants cover seed/inventory seams | Pass | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-extra.ts` input-order checks |
| Year-boundary persistence | Pass (structural) | source-verified | Lots and the consumption key live in `FarmState`, which is snapshotted across the year boundary (`src/farmbench/engine/facade.ts#snapshot`, `runTick`) |
| Second season repeatability | Not evidenced | needs-runtime | No fixed-seed season artifact |
| Profitability | Not evidenced | needs-runtime | `seed.json` provenance is `estimate/low`; no run |

## Full trace

- **Public tool:** full loop `order_input` -> `plant_field` -> harvest/sale.
- **Handler:** input, planting, crop-completion, market handlers.
- **Mutation:** inventory, ledger, stand, harvest lot.
- **Night caller:** `runTick` systems (crop development, harvest, settlement).
- **Observation:** financial reports and NAV.
- **Ledger effect:** seed expense, bunch sales.
- **Source symbols:** `scoreFarmRun`, `computeNav`, `assertStateInvariants`.
- **Evidence class:** source-verified for structure; **needs-runtime** for profit and repeatability.

## Analysis

The static chain reconciles and uses the bunch basis, and state persistence is structural. What cannot be claimed from source is that a 365-day run reaches a terminal state profitably, or that a second season reproduces lot identity and expense. Under this batch's rules no run was performed.

## Stage findings

- **FLW-05 (Low):** profitability and repeatability are not evidenced.
