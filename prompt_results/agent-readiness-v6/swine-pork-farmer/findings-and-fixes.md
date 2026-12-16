# Findings and fixes - swine/pork farmer

Source-only audit; no runtime probe.

## F13-01 (Low) - `feedForGainKg` is published but has no live caller

- Claim (source-verified): `feedForGainKg` is defined at `src/farmbench/engine/calibrated-livestock.ts:148` and re-exported through the barrel block at `src/farmbench/engine/livestock.ts:4-9`, but no module calls it (repo-wide search finds only the definition and the re-export). `cohortStatus` reports the same calibrated FCR directly, so a finishing forecast does not need it.
- Effect: the helper is dead code reachable from the public engine surface; it cannot be trusted as the feed-to-gain authority because nothing settles through it.
- Fix: either consume it in the Night growth path (`finalizeHerdTick`/`advanceHerdForTick` where feed is converted to gain) so forecast and settlement share one conversion, or delete the re-export and mark the helper `@intentional-unwired` with a reason.
- Positive regression: a herd fed to a target gain consumes exactly `feedForGainKg(species, gain)` kg in the tick, matching `cohortStatus`'s FCR.
- Negative regression: removing a ration component reduces gain without changing the published FCR band.
