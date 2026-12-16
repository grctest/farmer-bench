# Stage 7 - Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability are reported separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Injury gates availability | `workerAvailable` (`labor.ts:491-502`) | source-verified |
| Biosecurity gates | care-task and herd-health gates in `src/farmbench/engine/herd-health.ts`/`care.ts` | source-verified |
| STK-01 prior caveat | Night duty rounds bypassing care-task cost/domain settlement - not re-confirmed | historical |

## Trace

- Tool: duty round
- Mutation: herd care ledger
- Symbols: `workerAvailable`
- Class: source-verified / historical

## Assessment

Partial: the prior STK-01 caveat was not re-confirmed; a targeted Night duty-round probe is still owed.
