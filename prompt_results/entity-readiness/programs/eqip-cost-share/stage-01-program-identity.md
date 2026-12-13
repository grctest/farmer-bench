# Stage 1 - Program identity (`eqip`)

Whether the `eqip` definition loads with its share, lag and practice scope, and
whether a caller-supplied rate is rejected. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Program definition | `eqip`: cost_share, deadline 336, lag `reimbursementLagMinDays` (60), documents none, conflicts `crp`, pool `aggregateCapCents` (45,000,000), rate midpoint, share 50%, preapproval required, conservation required | `src/farmbench/tools/registry/programs.ts:140-169` | source-verified |
| Calibrated band | rate 3,400-4,200c/acre, lag 60-120d, contract 3y, cap 45,000,000c | `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_PROGRAMS` (`:350-358`) | source-verified |
| Live rate | `eqipCoverCropRateCentsPerAcre()` = 3,800c midpoint | `calibrated-finance.ts:371-377` | source-verified |
| Published lag helper | `eqipReimbursementLagDays()` = 90c midpoint, **no caller** | `calibrated-finance.ts:339-344` | source-verified |
| Contract years | 3 in the catalog, **not persisted** in any EQIP record | `calibrated-finance.ts:354`; claim record `registry/programs.ts:1079-1100` | source-verified |
| Public tools | `apply_grant` (programs), `apply_eqip_preapproval` (programs) | `registry/programs.ts:499-1151`, `:1402-1507` | source-verified |
| Registration | one entry each | `registry.ts:855` | source-verified |
| Caller-supplied rate | no rate argument is read; unknown keys are rejected by the closed schema | `registry/programs.ts:776-981`; `runner/tool-validation.ts:157-183` | source-verified |
| Share authority | `definition.costSharePct` = 50 | `programs.ts:632-641` | source-verified |
| Pool authority | `funds['eqip']` or 45,000,000c | `registry/programs.ts:995-996` | source-verified |

## Trace

The definition is the single EQIP authority. The rate used for the per-acre cap and the fallback cost is the midpoint of the calibrated band (3,800c), and the share is 50%. The lag actually used is the band minimum (60 days) from `reimbursementLagMinDays`, while the published midpoint helper `eqipReimbursementLagDays()` has no caller - a presentation divergence recorded as EQ-01.

The 3-year EQIP contract is not persisted: the claim writes `eqip:<field>:<practice>:<year>` and an `eqip_paid:` fund entry, with no end date or contract id.

Callers cannot supply a rate: the tool's closed schema does not declare one.

## Gate classification

- **Exposed: pass** - definition plus two tools.
- **Effective: pass** - share and rate come from the definition.
