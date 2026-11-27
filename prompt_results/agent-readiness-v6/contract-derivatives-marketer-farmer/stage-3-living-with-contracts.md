# Stage 3: Living with contracts

Trace roll/cancel repricing, fee overrides inside bands, shortfall buyback, status/notices persistence and force-majeure evidence requirements.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure` in advanced-systems.ts (`markets/*`); `contractRollOutcome` (:1397), `contractCancelOutcome` (:1463), `appealEvidenceSatisfied` (marketing-contracts.ts:168).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | advanced-systems.ts#advancedSystemsToolEntries roll/cancel/force | source-verified | Pass |
| Executed | advanced-systems.ts:1046/1186 | source-verified | Pass |
| Effective | DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU:4; CONTRACT_FEE_BANDS | source-verified | Pass |
| Effective | appealEvidenceSatisfied→market-channels.ts:168 | source-verified | Pass |
| Settled/durable | status/notices persisted | source-verified | Pass |
| Observable | get_options / get_notices | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `roll_forward_contract` (`*`), `cancel_forward_contract` (`*`), `claim_force_majeure` (`*`)
- **Registration and availability predicate:** Registration phase `*`; dispatcher phase rules apply; contract must exist.
- **Handler / dispatcher validation & normalization:** Handlers call `contractRollOutcome`/`contractCancelOutcome` with the engine mark and clamped fee bands.
- **Engine mutation:** Fee overrides stay inside published bands; shortfall buyback posts once.
- **Scheduler / Night caller:** Night collection/settlement consumes persisted status.
- **Persisted state and invariants:** Contract status and notices persisted.
- **Observation / alert / recovery:** Relief requires recorded evidence; enabling tools returned.
- **Ledger / NAV settlement:** Fees and buyback post once to ledger.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
