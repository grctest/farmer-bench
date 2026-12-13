# Verification - `eqip`

How this audit was produced and what was not executed. No runtime probe was
performed.

## Environment

- Workspace: `/workspace/farmer-bench`, readable throughout; no EIO.
- Target folder: `prompt_results/entity-readiness/programs/eqip-cost-share/`.
  The previous run's files were replaced by this audit.
- Nothing outside the target folder was written.

## Executed

Static reads of `src/farmbench/tools/registry/programs.ts`,
`src/farmbench/engine/programs.ts`,
`src/farmbench/engine/calibrated-finance.ts`,
`src/farmbench/engine/infrastructure-service.ts`,
`src/farmbench/engine/finance/transfers-night.ts`,
`src/farmbench/runner/tool-validation.ts` and
`src/farmbench/tools/input-schema-fallbacks.ts`.
Caller searches for `program_practice_cost`, `allocateExtendedPrograms`,
`fieldInfrastructureServiceFactor`, `eqipReimbursementLagDays`,
`eqipCoverCropRateCentsPerAcre` and `eqipWorkOrderCostCents`.

## Not executed

- `bun test`, the check chain and `lat check` (out of scope per RULES.md).
- No dispatcher probe, app run or live model provider.

## Stage coverage

| Prompt stage | Document | Verdict |
|---|---|---|
| 1 Program identity | `stage-01-program-identity.md` | definition live; rate/lag presentation drift |
| 2 Preapproval | `stage-02-preapproval.md` | ordering not enforced (EQ-03) |
| 3 Conservation gate | `stage-03-conservation-gate.md` | narrow conservation; loose cost basis |
| 4 Stacking conflict | `stage-04-stacking-conflict.md` | CRP conflict enforced, not parcel/year scoped |
| 5 Payment and provenance | `stage-05-payment-and-provenance.md` | share and lag live; provenance loose |

## Prior-caveat disposition

- EQ-01 (published rate band): **partially open** as EQ-01 (dead lag midpoint,
  midpoint-only rate, unpersisted contract).
- EQ-02 (caller-declared practice cost): **changed, still open** as EQ-02 - the
  caller `eligibleCostCents` is now ignored for EQIP, but the basis is an
  unrelated work-order cost or a synthesized fallback, shareable across
  practices.

## Independent checks

- Duplicate registration: one definition, one application tool, one preapproval tool.
- Caller-forged values: rate and share are not caller-settable; cost is derived
  (loosely) from state.
- Units: cents, integer via `Math.round`.
- Idempotence: per field/practice/year marker; grant receipt once key.
- Invariants: the receivable and scheduled item pass the state invariant check.
- Repeatability: distinct practices on one field can each claim.

## Overall verdict

**Partially functional.** The definition, share, lag and once-only settlement
are real; preapproval ordering, cost basis and allocation are material gaps.
Economics are bounded by the aggregate cap and not established without a
runtime probe.
