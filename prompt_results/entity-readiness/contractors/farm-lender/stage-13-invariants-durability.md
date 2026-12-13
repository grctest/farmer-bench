# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Partially functional.** Ledger invariants hold for lender postings, but there are no lender-specific invariants and permanent markers survive every tick and year boundary.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Ledger invariants run on state checks | `state/invariants.ts` ledger balance checks (`:1499-1500`); `ledger.ts#assertLedgerBalanced` | source-verified |
| No lender/credit-specific invariant | grep of `state/invariants.ts` finds no lender, credit, lien or pledge assertion | source-verified |
| Wrong-phase paths fail safely | `phase: 'M/A/E'` on credit tools; dispatcher phase gate in `registry-types.ts#isToolAvailableInPhase` | source-verified |
| Sale with lien fails with a specific code | `lender.ts#pledgedSaleAllowed:952-964` | source-verified |
| Incomplete package and breach paths fail closed | `lender.ts#operatingLineLimit`, `#operatingLineRollover`, `#checkLenderCovenants` | source-verified |
| Markers survive runTick | applications list is ordinary state, copied every tick | source-verified |
| Markers survive the year boundary | `credit.ts#withCovenantMarker` has no clearing path; `lender_consent:new_debt` likewise | source-verified |
| Line freeze survives the year boundary | `finance.operatingLineCents` is only written at rollover refusal | source-verified |
| 365-day terminal run with credit | not run in this audit | not re-probed |

## Trace

`runTick` -> Night composer -> `covenantsNight` -> `checkLenderCovenants`/`rolloverOperatingLine`/`applyOverdraftDistress` -> `assertStateInvariants` at the state boundary -> snapshot/serialize.

## Notes

- No harness crash, money mint or state corruption was found in the source paths reviewed.
- Durability is mostly good (year-stamped package keys, breach markers re-derived), except for the permanent markers and frozen line (LENDER-01, LENDER-04).
- A fixed-seed 365-day run remains the outstanding proof for terminal-state behaviour.
