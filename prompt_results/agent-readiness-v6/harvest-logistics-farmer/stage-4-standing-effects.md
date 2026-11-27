# Stage 4: Standing effects

Trace hire_contractor/cancel into reputation, price/terms and future capacity; identify advertised standing feedback with no live caller.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_reputation`/`get_community` (community.ts `community/*`); `adjustReputation` (reputation.ts:199) live in coop-system.ts/finance.ts; `reputationAdjustedContractorCapacityPct` (contractor-capacity.ts:483).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | community.ts#communityToolEntries | source-verified | Pass |
| Executed | contractor-capacity.ts#reputationAdjustedContractorCapacityPct:483 via :433 | source-verified | Pass |
| Effective | adjustReputation live in coop-system.ts:261/463/528 | source-verified | Pass |
| Partial | manage_harvest crew has no standing feedback | source-verified | V33-02 |
| Observable | get_reputation/get_community | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_reputation` (`*`), `get_community` (`*`)
- **Registration and availability predicate:** Phase `*` with active community domain.
- **Handler / dispatcher validation & normalization:** Read-only standing views.
- **Engine mutation:** `hire_contractor` and cancellation adjust contractor standing through coop-system/finance paths.
- **Scheduler / Night caller:** No extra standing mutation for `manage_harvest crew`.
- **Persisted state and invariants:** Reputation bounded and persisted.
- **Observation / alert / recovery:** Standing readouts expose score.
- **Ledger / NAV settlement:** Standing affects future quote/capacity, not immediate crew cost.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V33-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
