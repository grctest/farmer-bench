# Verification - `grazing_disaster`

How this audit was produced and what was not executed. No runtime probe was
performed.

## Environment

- Workspace: `/workspace/farmer-bench`, readable throughout; no EIO.
- Target folder: `prompt_results/entity-readiness/programs/grazing-disaster-aid/`.
  The previous run's files were replaced by this audit.
- Nothing outside the target folder was written.

## Executed

Static reads of `src/farmbench/engine/disaster-aid.ts`,
`src/farmbench/tools/registry/disaster-aid.ts`,
`src/farmbench/tools/registry/logistics.ts`,
`src/farmbench/tools/registry/programs.ts`,
`src/farmbench/tools/registry/quotes.ts`,
`src/farmbench/engine/finance/transfers-night.ts`,
`src/farmbench/engine/non-crop-insurance.ts` and
`src/farmbench/catalog/data/events/events.json`.
Caller searches for `grazing_disaster`, `recordAidFiling`, `grantReceiptsNight`
and the rate/pool tables.

## Not executed

- `bun test`, the check chain and `lat check` (out of scope per RULES.md).
- No dispatcher probe, app run or live model provider. Whether seed 42 triggers a
  qualifying forage disaster event is not established.

## Stage coverage

| Prompt stage | Document | Verdict |
|---|---|---|
| 1 Program identity | `stage-01-program-identity.md` | distinct rate/pool/docs; no caller amount |
| 2 Event authority | `stage-02-event-authority.md` | active-event check from state |
| 3 Evidence | `stage-03-evidence.md` | acreage state-bound; documents not |
| 4 Lag and dedupe | `stage-04-lag-and-dedupe.md` | claims deduped; filings replaceable; lag clamped |
| 5 Payment and stacking | `stage-05-payment-and-stacking.md` | pool/cap live; later insurance not reserved |

## Prior-caveat disposition

- GD-01 (ungated `apply_grant`): **resolved in current source** -
  `apply_grant` redirects `grazing_disaster` to `claim_disaster_aid`
  (`registry/programs.ts:542-558`).
- GD-04 (double-recovery cap): **partially open** as GD-02 - the shared
  event/field/year recovery key bounds feed+grazing aid, but the field-bucket
  split and insurance that settles after aid still allow double recovery.

## Independent checks

- Duplicate registration: one definition, one filing tool, one claim tool, one status tool.
- Caller-forged values: rate, pool, acres and loss day come from state at the claim; the filing is the weak link (GD-01).
- Units: acres x cents/acre, integer cents.
- Idempotence: claim dedupe key; grant receipt once key.
- Invariants: the receivable and scheduled item pass the state invariant check after the claim.
- Repeatability: per event/field/year caps; the pool is run-long.

## Overall verdict

**Partially functional.** Grazing aid is a distinct, live, filing-bound payment path; the mutable filing, cap bucket split, lag clamp and self-attested documents are material defects. Economics are bounded but not established without a runtime probe.
