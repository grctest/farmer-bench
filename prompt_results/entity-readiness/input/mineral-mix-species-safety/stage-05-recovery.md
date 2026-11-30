# Stage 5 — Recovery (`mineral-mix / sheep-mineral`)

`sheep-mineral` is a copper-free SKU whose assessment is clean for sheep, so switching resolves the deficiency without a second toxicity charge, and the withdrawal expiry is observable through the sale gate.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Clean recovery SKU | `assessCopperPoisoning` returns clean when `productId !== 'mineral-mix'` (:522-524) | source-verified | present |
| Recommended product | `assessCopperRisk` -> `recommendedProductId: sheep-mineral` (:630) | source-verified | present |
| Deficiency clearing | `mineralBalancingDose` / `setMineralDeficiencies` (registry-livestock-followups.ts:653-665) | source-verified | present |
| Withdrawal expiry | `withdrawalTicksRemaining` in sale gate (livestock-sale-gate.ts:190,400-415) | source-verified | present |

## Complete trace

- **Public tool/action:** `manage_livestock action=minerals` with `sheep-mineral`; sale-status reads.
- **Registration/availability:** shared registry chain.
- **Handler:** supplements minerals, clears at most the oldest permitted deficiency flag, and applies no poisoning for the clean SKU.
- **Engine mutation:** deficiency flags reduced; no new treatment stamp.
- **Scheduler/Night caller:** withdrawal clock advances in ticks; sale gate recomputes remaining ticks.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** risk read and sale gate disclose withdrawal state.
- **Ledger/NAV:** no second vet charge; value realized only after gate opens.

## Related findings

None on this stage.

## Resolved / now-fixed

Species-correct recovery confirmed live with no second toxicity charge.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `livestock-nutrition.ts`, `livestock-sale-gate.ts`, `livestock-welfare.ts`, `scoring.ts`, `registry-livestock.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
