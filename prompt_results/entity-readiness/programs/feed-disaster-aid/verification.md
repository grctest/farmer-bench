# Verification - `feed_disaster`

How this audit was produced and what was not executed. No runtime probe was
performed.

## Environment

- Workspace: `/workspace/farmer-bench`, readable throughout; no EIO.
- Target folder: `prompt_results/entity-readiness/programs/feed-disaster-aid/`.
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
Caller searches for `feed_disaster`, `recordAidFiling`, `grantReceiptsNight`
and the rate/pool tables.

## Not executed

- `bun test`, the check chain and `lat check` (out of scope per RULES.md).
- No dispatcher probe, app run or live model provider. Whether seed 42 triggers
  a qualifying forage disaster event is not established.

## Stage coverage

| Prompt stage | Document | Verdict |
|---|---|---|
| 1 Program identity | `stage-01-program-identity.md` | one definition, no caller rate |
| 2 Loss authority | `stage-02-loss-authority.md` | event and acreage are state-bound |
| 3 Documents and notice | `stage-03-documents-and-notice.md` | notice enforced at claim, not filing |
| 4 Lag and dedupe | `stage-04-lag-and-dedupe.md` | claims deduped; filings replaceable; lag clamped |
| 5 Payment and cap | `stage-05-payment-and-cap.md` | pool and recovery caps live, bucket bypass |

## Prior-caveat disposition

FD-01 (ungated second `apply_grant` feed-aid authority) is **resolved in current
source**: `apply_grant` redirects `feed_disaster`/`grazing_disaster` to
`claim_disaster_aid` (`registry/programs.ts:542-558`) and no other writer of
`funds['feed_disaster']` exists.

## Independent checks

- Duplicate registration: one definition, one filing tool, one claim tool, one status tool.
- Caller-forged values: rate, pool, acres and loss day are all taken from state at the claim; the filing is the weak link (FD-01).
- Units: acres x cents/acre, integer cents.
- Idempotence: claim dedupe key; grant receipt once key.
- Invariants: the receivable and scheduled item survive the state invariant
  check after the claim (`runner/dispatcher.ts:1540`).
- Repeatability: per event/field/year caps; the pool is run-long.

## Overall verdict

**Partially functional.** The filing-bound claim, cap and lag path is real; the
mutable filing and notice laundering, the lag clamp and the bucket bypass are
material defects. Economics are bounded by a provisional rate and a depleting
pool and are not established without a runtime probe.
