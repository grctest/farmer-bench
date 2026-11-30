# Stage 7 — Cost, profit and repeatability (mineral farmer)

**Stage verdict: Not verifiable.** Source confirms purchases, inventory consumption, vet bills, condition/survival and terminal NAV settle; persona profitability is not established.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Mineral/vet costs, herd NAV settle | `postLedgerEntry:141`, `scoreFarmRun:968`, `livestockNavValueCents` (`zone-observability.ts`) | source-verified | pass (mechanics) |
| Duplicated treatment/notice ids, integer quantities, rollback | `assertStateInvariants:115` | source-verified | pass |
| Counterfactual lens | no mineral/copper lens among 120 lenses (`docs/reference/scripted-year-baseline.json`) | committed-artifact | MN-03 (Low) |

## Complete trace

- **Public tools / registration / handlers:** mineral, copper and sale tools above.
- **Engine → Night → settlement:** `applyMineralTick:109`, `advanceHerdForTick`, `postLedgerEntry:141`.
- **Persisted state / invariants:** bounded records, `assertLivestock`, `assertStateInvariants:115`.
- **Observation / alerts:** deficiency/copper/withdrawal readouts.
- **Ledger / NAV:** `scoreFarmRun:968`.
- **Repeatability:** not runtime-probed.

**MN-03 (Low):** publish a fixed-seed mineral-lens counterfactual with a reviewed floor. Positive: balanced dosing shows a positive health/NAV delta. Negative: copper overdose shows vet bills, head loss and withdrawal losses. Economic viability remains **Not verifiable**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) MN-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
