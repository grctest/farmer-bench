# Stage 7 - Profit

Can skilled, under-skilled, repeated, skipped and complicated procedures be compared through welfare, production, sale access, cash and NAV?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Costs, welfare delta and complication flag are published per procedure (`src/farmbench/engine/routine-husbandry.ts:39-102`). |
| Reachable | Pass | All economic levers are reachable from the tool surface except `pen_cleaning`. |
| Executed | Pass | Cash posts and welfare/sale multipliers update. |
| Effective | Pass (mechanism) | Procedure history changes realized sale price and welfare. |
| Observable/recoverable | Partial | Cash and multiplier are observable; follow-up cost is not. |
| Settled/durable | Pass | Ledger settles each procedure. |
| Repeatable/economical | **Not verifiable** | Source arithmetic cannot prove the persona is profitable; no fixed-seed 365-day run was made. |

## Trace

- Public tool/action: procedure actions plus livestock sale tools.
- Registration/availability: `HUSBANDRY_ACTION_HANDLERS`, sale gate.
- Handler: `routineProcedureHusbandry`, `procedureAdjustedSaleCents`.
- Engine mutation: cash, procedures, welfare inputs.
- Scheduler/Night caller: withdrawal clock only.
- Persisted state/invariants: procedures, cash, ledger.
- Observation/alert: procedure multiplier.
- Ledger/NAV: per-head integer cost; complication surcharge; sale multiplier.
- Source symbols: `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
- Evidence class: source-verified for mechanism; economic result not re-probed.

## Notes

Skilled versus under-skilled is a hard gate (`SKILL_TOO_LOW`), so under-skilled procedures fail rather than produce a cheaper worse outcome. Repeated procedures keep raising the score until the 365-day recency window and the 20-record cap limit returns. Skipped procedures earn no welfare or price benefit. Complicated procedures cost 1.5x and carry withdrawal. Whether the fees pay back within one season cannot be established without a run.
