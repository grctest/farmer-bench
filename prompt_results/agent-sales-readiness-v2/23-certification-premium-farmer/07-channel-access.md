# Stage 7 - Channel access

Question: confirm decertification closes premium channels, not merely relabels them.

## Evidence chain

- Direct/channel sale gate: `src/farmbench/tools/registry/market-channels.ts:555-580` reads `channel.requires_certification`, takes `activeCertifications(state.extendedSystems?.certifications, definitions, state.clock)` and returns `CERTIFICATION_REQUIRED` with the required program id when no active claim matches. This is a hard refusal before any sale posting.
- Premium-channel eligibility (haul/delivery path): `src/farmbench/tools/registry/logistics.ts#premiumChannelEligible` (`logistics.ts:395-430`) returns false for a direct channel whose `requires_certification` is not active, which removes the channel from the eligible set rather than renaming it.
- Definitions authority: the gate compares `definition.id === channel.requires_certification` (`market-channels.ts:566-571`; `logistics.ts:412-418`), and `certificationOutletMatches` uses the same id equality for `local_csa` at settlement (`certifications.ts:523-530`).
- Quote surface: `src/farmbench/tools/registry/quotes.ts:325-340` publishes the channel's required certification so the agent sees the gate before committing.

## What works

Suspension removes the claim from `activeCertifications`, so the gated channel is closed with an explicit `CERTIFICATION_REQUIRED` (or is simply ineligible), not merely relabelled. Reinstatement reopens it.

## What is broken or missing

- The channel gate uses the catalog definitions only (`market-channels.ts:554-557`, `logistics.ts:407-409`), while sale settlement uses `certificationsWithTransitional` (`markets.ts:846`) or catalog only (`markets-tool-sell-spot.ts:389`). Today the catalog contains `organic_transitional`, so all paths agree; if the transitional profile ever lives only in the code constant, a channel could open while settlement does not pay, or vice versa.
- A channel that requires `organic` is not unlocked by `organic_transitional` (correct by id), but the refusal data only names `required`, not the agent's held-but-insufficient program, so the agent must compare itself.

## Agent impact

Decertification is a real channel loss; the agent should reinstate before booking a premium channel.

## Fix

- Use one definition resolver in gate and settlement.
- Include `heldCertifications: [...]` in the `CERTIFICATION_REQUIRED` data so the mismatch is explicit.
