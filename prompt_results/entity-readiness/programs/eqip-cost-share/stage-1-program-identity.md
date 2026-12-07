# Stage 1 - Program identity

**Verdict: Fully functional.**

The `eqip` definition loads with a 50% cost-share, a payment lag, a per-acre rate and a
practice/pool scope, and a caller-supplied rate is not read.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `eqip` definition | `src/farmbench/tools/registry/programs.ts:134-149` | source-verified |
| Exposed | calibrated band | `src/farmbench/engine/calibrated-finance.ts:349-357` | source-verified |
| Exposed | `apply_grant` cost-share branch | `programs.ts:260-269`, `:506-695` | source-verified |
| Reachable | `apply_eqip_preapproval` | `programs.ts:944-1009` | source-verified |
| Executed | rate resolved from calibrated band, not caller | `programs.ts:145`, `:563-570` | source-verified |
| Executed | caller cost/rate args reported as ignored | `programs.ts:557-562`, `:615-617` | source-verified |
| Executed | `CALLER_COST_REJECTED` for declared cost | `src/farmbench/engine/programs.ts:567-572` | source-verified |

## Trace

- **Public tool/action and schema**: `apply_grant` (action `apply`) with `programId:
  eqip`; `apply_eqip_preapproval`.
- **Registration/availability**: phase `M/A/E`, no prerequisite (`registry.ts:751-768`).
- **Handler**: `baseProgram = 'eqip'`, `definition = COST_SHARE_DEFINITIONS.eqip`
  (`programs.ts:506`).
- **Engine mutation**: `evaluateExtendedProgram` (`programs.ts:585-604`) ->
  `extendedProgramPaymentCents` (`programs.ts:631-646`).
- **Scheduler/Night**: `grantReceiptsNight` (`src/farmbench/engine/finance/transfers-night.ts:224-287`),
  composed at `finance-system.ts:186`.
- **Persisted state**: `programsState.applications` and `funds`, `scheduled`.
- **Observation**: `apply_grant` returns `costSharePct`, `rateCentsPerAcre`,
  `eligibleCostCents`, `paymentBasis`, `reimbursementLagDays` (`programs.ts:673-693`).
- **Ledger/NAV**: `receivables`/`gov_payments` at approval; `cash`/`receivables` at due day.

## Notes

`rateCentsPerAcre: eqipCoverCropRateCentsPerAcre()` is the band midpoint
(`calibrated-finance.ts:371-376`), so the per-acre rate is inside the published
3,400-4,200 band. `paymentLagDays` is the band *minimum* (`programs.ts:141`), which is
divergent (EQ-02).
