# Stage 2 - Preapproval

**Verdict: Partially functional.**

The `eqip` application requires a prior `apply_eqip_preapproval` record and returns a
specific `PRACTICE_BEFORE_APPROVAL` with an enabling tool otherwise. But preapproval is
scoped only to the crop year, and "practice started" is any completed work order on the
farm, so the gate is both too broad (one approval covers every field/practice) and too
narrow (an unrelated completed work order can falsely trigger it).

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `apply_eqip_preapproval` | `programs.ts:944-1009` | source-verified |
| Executed | preapproval key is year-only | `programs.ts:202-205`, `:958` | source-verified |
| Executed | `ALREADY_PREAPPROVED` | `programs.ts:959-966` | source-verified |
| Executed | conservation check before approval | `programs.ts:967-977` | source-verified |
| Executed | stacking check before approval | `programs.ts:978-989` | source-verified |
| Executed | application reads preapproval | `programs.ts:571-573` | source-verified |
| Executed | `practiceStarted` = any completed work order | `programs.ts:574-577` | source-verified |
| Observable | `PRACTICE_BEFORE_APPROVAL` + `enablingTool` | `programs.ts:605-619` | source-verified |

## Trace

- **Public tools**: `apply_eqip_preapproval`, `apply_grant`.
- **Handler**: preapproval appends `eqip_preapproval:<year>` to applications
  (`programs.ts:990-1006`); application checks `applications.includes(key)`
  (`programs.ts:571-573`).
- **Engine mutation**: `evaluateExtendedProgram` preapproval branch
  (`programs.ts:589-603`).
- **Scheduler/Night**: payment via `grantReceiptsNight`.
- **Persisted state**: `programsState.applications`.
- **Observation**: `preapproved` flag in the response (`programs.ts:689`).
- **Ledger/NAV**: none at preapproval.

## Notes

`practiceStarted` at `programs.ts:574-576` is
`state.workOrders.some((order) => order.status === 'complete')` - any completed work
order, not an EQIP-practice order. Conversely, the preapproval key has no field or
practice component, so one approval authorizes an unlimited number of fields in the year.
