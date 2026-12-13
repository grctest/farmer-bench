# Stage 6 - Appeal gate

**Question:** does `appeal_contract_default` refuse to clear the marker until the required evidence is present?

**Answer:** yes on the evidence gate, but the appeal is unconditionally granted once the gate passes, and it cannot be reached in a real run.

## What works (source-verified)

- `appeal_contract_default` is a registered `markets` tool (`src/farmbench/tools/registry/market-channels.ts:263-436`), phase `M/A/E`.
- It requires the buyer to be in `blacklistedBuyers` (`:285-294`).
- It requires a non-empty evidence argument **and** corroborating state: a `buyer_default:` marker, a safety-inspection sign-off, or a filed force-majeure record that met its window (`src/farmbench/engine/marketing-contracts.ts:174-189`; call at `market-channels.ts:295-306`).
- Without evidence it returns `APPEAL_DENIED` and charges nothing (`:295-306`).
- With evidence it charges a 25,000 c fee (`:307-354`), removes the blacklist, raises `counterpartyStanding` by 10, clears the buyer's markers, restores reputation (`restoreDefaultReputation`, +30 and one default) and clears violations (`:355-419`; `marketing-contracts.ts:195-225`; `market-channels.ts:127-139`).
- Caller booleans (`filed`, `inspectorSignoff`, `weatherRecord`) are echoed as ignored (`market-channels.ts:333-337`), so the agent cannot self-certify.
- The checked-in tests `tests/unit/engine/p0-contracts-integrity.test.ts:270-296` and `tests/unit/engine/markets-lien-buyer-default.test.ts:249-273` cover denial and grant from injected state (read, not run).

## What is broken or missing for an agent

### Q35-03 - The appeal always succeeds once evidence passes; the seeded review draw is dead

`const granted = true;` (`market-channels.ts:332`) after a seeded `uniform(...)` draw (`:318-331`) that is returned as `reviewDraw` (`:431`). The draw never affects the outcome, so there is no probabilistic or merit review - any corroborated appeal is granted. If the draw is intended as the review, the hardcoded `granted` is the bug; if the appeal is meant to be deterministic, the draw is dead code.

**Fix:** either use the draw against a published threshold (and document the odds) or remove the draw; do not return an unused random number as if it decided the case.

### Q35-04 / Q35-01 dependencies

The tool cannot be reached without a persisted blacklist, which a real run never creates ([stage-04-blacklist.md](stage-04-blacklist.md)).

## Evidence

- Source symbols: `appeal_contract_default`, `appealEvidenceSatisfied`, `restoreDefaultReputation`.
- Live-caller chain: dispatcher -> `appeal_contract_default` (`market-channels.ts:263`) -> evidence gate (`:295`) -> fee post (`:338-354`) -> reputation restoration (`:413-419`).
- No dispatcher probe was run.
