# Stage 6 — Appeal gate

Question: does `appeal_contract_default` refuse to clear the marker until the required evidence is
present?

## What works

- **source-verified** `appeal_contract_default` (`src/farmbench/tools/registry/market-channels.ts:269-430`) requires the buyer to be in `blacklistedBuyers` (`:287-295`), requires an evidence argument corroborated by state through `appealEvidenceSatisfied` (`marketing-contracts.ts:174-189`), charges a 25,000-cent filing fee with an insufficient-funds path, then clears the blacklist, raises standing by 10, clears `buyer_default` markers and restores reputation.
- **source-verified** `appealEvidenceSatisfied` accepts only: a `buyer_default:` marker, a safety-inspection sign-off, or a filed force-majeure record covering the window (`:174-189`). A bare argument is refused as `APPEAL_DENIED` with `evidenceTool: file_force_majeure`.
- **source-verified** `restoreDefaultReputation` restores 30 points and decrements one default counter, but only if a default was recorded (`:195-225`).

## What is broken

- **source-verified** `granted` is hard-coded `true` after the evidence check (`market-channels.ts:334-337`); the seeded `draw` is computed but only echoed as `reviewDraw`. The appeal is deterministic, not a review.
- **source-verified** The gate is only reachable if the buyer is listed, and the list is never written by ordinary play, so the appeal tool cannot be exercised in a normal season.
- **source-verified** A score-band blacklist (cause `'band'`) is refused by the appeal tool because the buyer is not in the list.

Fix: allow appeals for band-caused blacklists, and either make `granted` depend on the draw or remove the draw.
