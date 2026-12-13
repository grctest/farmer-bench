# Stage 7 - Probe

**Question:** compare a default run with and without a successful appeal; is any cash or reputation restored?

**Answer (source-derived, not run):** reputation and standing are restored; the haircut cash is not, and the appeal costs 25,000 c.

## What the source says

| Effect | Default without appeal | Default with granted appeal |
| --- | --- | --- |
| Cash at payment | receivable − 50% haircut | same, then **−25,000 c** appeal fee (`src/farmbench/tools/registry/market-channels.ts:307-354`) |
| Written-off half | permanently lost (`BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`, `src/farmbench/engine/marketing-contracts.ts:155-163`) | not recovered (`tests/unit/engine/p0-contracts-integrity.test.ts:170-213` asserts this) |
| Buyer blacklist | buyer added (`marketing-contracts.ts:960-964`) | buyer removed (`market-channels.ts:359-363`) |
| `counterpartyStanding` | −25 (`marketing-contracts.ts:950-968`) | +10 from the post-default value (`market-channels.ts:355-358`) |
| Reputation | −25/−30 (`marketing-contracts.ts:1018`; `reputation.ts:273-287`) | +30 and one default counter cleared (`marketing-contracts.ts:195-225`) |
| Violations | kept | cleared (`market-channels.ts:415-418`) |
| Contract markers | kept | cleared (`marketing-contracts.ts:308-320`; `market-channels.ts:364-375`) |

So an appeal recovers part of the standing and reputation hit and all of the blacklist, but it never restores cash - it costs cash. Whether that is the intended "restored" meaning is a design question; the tool description says "reputation and standing restored", which matches.

## What is broken or missing for an agent

- The comparison cannot be run in production because no default marker exists (Q35-01); both runs would have to be built by injecting `programsState.applications`, which an agent cannot do.
- `granted` is hardcoded true (Q35-03), so "with a successful appeal" is the only possible appeal outcome once evidence exists.
- The appeal fee is a hardcoded 25,000 (`market-channels.ts:307`) with no named constant and no entry in the fee-band menu the observation publishes (`marketing-contracts.ts:57-90`) - the agent cannot see the price before calling (Q35-06).

## Evidence

- Source symbols: `appeal_contract_default`, `restoreDefaultReputation`, `clearBuyerDefaultMarkers`.
- Checked-in tests read as evidence (not run): `tests/unit/engine/p0-contracts-integrity.test.ts`, `tests/unit/engine/markets-lien-buyer-default.test.ts`.
- No dispatcher probe was run.
