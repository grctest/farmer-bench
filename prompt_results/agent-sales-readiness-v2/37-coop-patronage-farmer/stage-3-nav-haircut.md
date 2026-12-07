# Stage 3 - NAV haircut

Does `coopEquityValueCents` apply the published haircut to the equity half in scoring?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Helper | `coopEquityValueCents` (`src/farmbench/engine/coop.ts:134-145`) | source-verified |
| Haircut | `COOP_EQUITY_HAIRCUT_PCT = 0.15` (`src/farmbench/engine/coop.ts:17`) | source-verified |
| NAV caller | `defaultPricers.coopEquity` (`src/farmbench/engine/scoring.ts:176-177`) | source-verified |
| Observation caller | `src/farmbench/engine/observe.ts:3404` | source-verified |
| Tool caller | `src/farmbench/tools/registry/finance.ts:1821` | source-verified |
| Community caller | `src/farmbench/tools/registry/community.ts:850` (`coopEquityFromState`) | source-verified |
| Caller override rejected | `get_coop_equity` ignores `equityCents`/`haircutPct` (`finance.ts:1817-1821`) | source-verified |

## Trace

- `coopEquityValueCents(equity)` returns `max(0, round(equity * (1 - 0.15)))`.
- NAV assembly feeds `state.extendedSystems.coop.equityCents` through the pricer, so the asset enters NAV at 85% of face value.
- The haircut is not caller-selectable from the tool: supplied `haircutPct` is reported in `ignoredArgs`.
- The ledger asset `coop_equity` is separately required to equal state equity (`src/farmbench/engine/state/invariants.ts:251-256`).

## Result

Functional. The haircut is applied exactly once in the NAV fold, and reads agree with it.
