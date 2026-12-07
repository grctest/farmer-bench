# Stage 7 — Profit

Reconcile rejected and completed sales, fines, inventory removal, receivables, cash and
NAV over a second clean cycle and a deliberately blocked cycle; separate technical gate
support from persona economics.

## Evidence

| Claim | Evidence | Class |
|---|---|---|
| Failed test is priced | `RESIDUE_TEST_FINE_CENTS = 30000` (`food-safety.ts:178`) | source-verified |
| Refused lot cannot mint cash | `refusedLotDisposal` pays 0, posts 2500c cost (`:635-720`) | source-verified |
| Contaminated eggs disposed at cost | `CONTAMINATED_EGG_DISPOSAL_COST_CENTS = 2500` (`:727-797`) | source-verified |
| Lab service priced by rule | `RESIDUE_TEST_FEE_CENTS = 1500` (`:186`) | source-verified |
| Once-only posting | `postOnceKeyedLedgerEntry` with lot-keyed once keys | source-verified |
| Withdrawal scoping parity | **No** (H-37-1) | source-verified |
| 365-day fixed-seed outcome | **not re-probed** | n/a |

## Reasoning

- Costs are real and on-ledger; a refused lot cannot be laundered into a premium (`payableCents: 0`).
- The gate that decides whether a lot is refused depends on withdrawal scoping that is
  inconsistent (H-37-1), so the economic difference between "clean" and "blocked" cycles
  cannot be attributed reliably from source alone.
- No second clean cycle or blocked cycle was executed; persona profitability is neither
  asserted nor denied.

## Assessment

**Not verifiable (economics).** Technical gate support is partial; economic viability
requires a fixed-seed 365-day run (seed 42 / current ruleset / standard diversified farm),
which was not authorized.
