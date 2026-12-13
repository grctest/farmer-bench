# Stage 5 - Payment and provenance (`eqip`)

Whether a single state-derived share posts after the documented lag and whether
the tool rate and allocation agree with the calibrated band.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Share | 50% of eligible cost | `programs.ts:632-641`; `registry/programs.ts:140-169` | source-verified |
| Per-acre cap | `acres x 3,800c` (band midpoint) | `calibrated-finance.ts:371-377`; `programs.ts:637-639` | source-verified |
| Aggregate cap | 45,000,000c in `funds['eqip']` | `registry/programs.ts:995-996`, `:1089-1101` | source-verified |
| Caller cost argument | read for non-EQIP only; for EQIP it is echoed in `ignoredArgs` | `registry/programs.ts:974-985`, `:1030-1033` | source-verified |
| Lag | 60 days (`reimbursementLagMinDays`) | `registry/programs.ts:147`; `programs.ts:543` | source-verified |
| Due day / year | application day + 60, wrapped | `registry/programs.ts:1043-1046` | source-verified |
| Night caller | `grantReceiptsNight` settles the scheduled item on its exact due day | `transfers-night.ts:260-326` | source-verified |
| Ledger at claim | receivable debit / gov income credit | `registry/programs.ts:1057-1073` | source-verified |
| Ledger at receipt | cash debit / receivable credit, once key | `transfers-night.ts:279-298` | source-verified |
| Duplicate guard | per field, practice and year (`eqip_paid:` funds and `eqip:` application) | `registry/programs.ts:292-307`, `:940-960` | source-verified |
| Multi-practice sharing | the same completed work-order expense total backs every practice claim on the field | `registry/programs.ts:362-382`, `:424-431` | source-verified |
| Live allocation helper | `allocateExtendedPrograms` has no production caller | `public/engine.ts:278`; `public/engine-finance.ts:196` | source-verified |
| NAV | receivable at par until receipt | `scoring.ts:845`, `:992` | source-verified |

## Trace

At claim time the handler resolves an eligible-cost basis (state practice cost, else work-order expenses, else the per-acre fallback), passes a state-bound cost to the evaluator when it is not a fallback, and receives `min(cost x 50%, acres x 3,800c)` bounded by the pool. The receivable is posted at the claim and settled to cash 60 days later by `grantReceiptsNight` on the exact due day.

Provenance issues:

- The rate band is 3,400-4,200c/acre but only the midpoint is ever used; the published lag helper (90 days) disagrees with the live 60-day lag and has no caller (EQ-01).
- The per-acre fallback pays 50% of a synthesized cost, and an unrelated completed work order's expenses can justify the claim (EQ-02).
- Because the duplicate guard is per practice, one work-order cost total can be claimed against several preapproved practices on the same field, each up to the per-acre cap, bounded only by the aggregate pool.
- `allocateExtendedPrograms`, which the prompt names as the allocation authority, is not used by any production path (EQ-04).

## Gate classification

- **Executed: pass** - claim and receipt mutate real ledger state.
- **Effective: partial** - share and cap are state-derived but the cost basis is loose.
- **Settled and durable: pass** - one receivable and one receipt.
- **Repeatable: partial** - per-practice guard, shared cost basis.
