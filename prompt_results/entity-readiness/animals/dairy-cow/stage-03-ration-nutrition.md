# Stage 3 — Ration and nutrition (dairy cow, rerun3)

Verified current: TMR components via `TMR_COMPONENTS`, persisted-mix-authoritative `evaluateRation`, heat intake, 22 kg/day intake, 80 L water, 6.5 FCR, and calf colostrum are live. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| TMR components | `SPECIES_RATIONS.dairy_cow.required=['tmr-ration']`, `substitutes=['hay','silage','cattle-grain','mineral-mix']`; `livestock-ration.ts#TMR_COMPONENTS` | source-verified | pass |
| Component-shortfall yield/health | `evaluateRation` dairy branch (`:239-269`, outputMultiplier 1/0.75/0.5) | source-verified | pass |
| Heat intake | `heatIntakeFactor` in `livestock-tick.ts` | source-verified | pass |
| Intake/water/FCR | `animals.json` (22 kg, 80 L), `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | source-verified | pass |
| Calf colostrum | `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` | source-verified | pass |

## Full trace

- **Tool/action:** `manage_livestock action:feed` with persisted `components`/`mixedComponents`.
- **Handler:** `evaluateRation('dairy_cow', ...)` computes completeness from the persisted mix, not the lot label.
- **Night:** intake × heat × ration multiplier drives milk yield and health via `advanceHerdDetail`.
- **Settlement:** milk components/lots persisted and consumed by `milkAndBlock`.

## Findings / now-fixed

- No current finding. Note: when no persisted `mixedComponents` are supplied, a `tmr-ration` lot is treated complete by design; this is the documented persisted-mix authority, not a finding.

## Renewal (current source, 2026-11-30)

**Stage 3 — Ration and nutrition (dairy cow, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
