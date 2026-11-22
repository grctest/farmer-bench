# Stage 6 — Standing and yield

Two mechanics are audited here. Beekeeper standing is genuinely docked on drift exposure, but through a direct neighbour write that bypasses complaint accounting and has no NAV consequence. The bee-hazard yield factor is genuinely implemented in `crop-quality.ts`, but its only production caller passes a placeholder `coloniesForaging: false`, so the 12% bloom-spray yield debit **never applies**. This is the exact "wired to live colonies rather than a placeholder" check the prompt calls out: it fails.

## What works

- `beekeeperFallout` (`src/farmbench/engine/apiary-quality.ts:558-589`) is a real helper: when `hivesAdjacent && bloomSpray && !coordinated` it returns `standingHit: 12`, `feeDockShare: 0.25` and a clear note; otherwise zeros. It is called from the apiary tick (`bees.ts:771-775`) and its `standingHit` accumulated into `beekeeperHit` (`:776`). [[lat.md/compliance-trade#Sprayer hygiene and changeover]]
- The standing hit is applied to real state: `state.neighbours.map(... neighbour.kind === 'beekeeper' ? { ...neighbour, standing: Math.max(0, neighbour.standing - beekeeperHit), lastInteractionYearIndex, lastInteractionDay } : neighbour)` (`bees.ts:1068-1081`), plus a `BEEKEEPER_FALLOUT` notice (`:1085-1100`). `get_community` can read the resulting standing/band (`registry/community.ts:109-119`). [[lat.md/community-welfare#Community standing]]
- `nearestSensitiveNeighbour` (`community.ts:234-250`) is live and used by the label checks (`work-order-label-checks.ts:128,296`) and by Night complaint settlement (`community.ts:313-318`). `driftComplaintRisk` (`:215-231`) weights beekeeper neighbours. [[lat.md/community-welfare#Community standing]]
- `beeHazardYieldFactor` (`src/farmbench/engine/crop-quality.ts:786-792`) is a real, correct helper: `return input.sprayedAtBloom && input.coloniesForaging ? 0.88 : 1`. Its docstring (`:782-785`) describes the intended midday-bloom pollinator-kill yield loss.
- It is actually *called* from production: `crop-completion.ts:994-999` computes `bloomSpray = hasInsecticide && stand.cumulativeQuality < 1`, sets `beeHazardLoss = bloomSpray`, and multiplies `diseaseFactor *= beeHazardYieldFactor({ sprayedAtBloom: bloomSpray, coloniesForaging: false })` (`:996-999`). The factor feeds `settledValueFactor` (`:1016-1020`) and thus the harvested lot's value. [[lat.md/crops#Yield and harvest]]

## What is broken or missing for an AI agent

- **The yield factor's bee branch is dead (F-01).** `coloniesForaging: false` is hardcoded at `crop-completion.ts:998`. There is no caller anywhere that passes `true`, so `beeHazardYieldFactor` always returns 1 and the 0.88 debit never reaches a lot. The "bloom spray kills pollinators and the yield boost they carry" mechanic in `crop-quality.ts:782-785` and [[lat.md/precision-agronomy#Pest pressure]] is inert. The agent cannot lose crop yield by spraying bloom beside hives.
- **"Bloom" is not bloom.** `sprayedAtBloom` is `hasInsecticide && stand.cumulativeQuality < 1` (`crop-completion.ts:994`) — any insecticide on any imperfect-quality stand, regardless of crop stage, hive presence, or whether a spray work order was ever active. Even after passing live colonies, the trigger is mis-specified.
- **No live colony count is threaded into harvest settlement.** `beeHazardYieldFactor` takes booleans, not a colony count. There is no call path from `state.apiary` (health, population, placement) or from `nearestSensitiveNeighbour` into `applyCropWorkOrderCompletion` (`crop-completion.ts`). The API shape itself prevents a graded, colony-dependent yield effect.
- **Standing dock bypasses complaint machinery.** `recordNeighbourComplaint` (`community.ts:196-209`) is the documented standing-change path (`adjustNeighbourStanding(..., -12, ...)` + complaint counter). The apiary tick instead writes `neighbour.standing` directly (`bees.ts:1075`), so the complaint count and the community alert/invariant path do not see it, and the standing change is not recorded the way the docs say it is.
- **Standing has no score consequence.** `get_community` explicitly says relationships "do not affect NAV" (`registry/community.ts:114`), and `communityStandingMultiplier` is used only by `trade_with_neighbour` (`:30-35,156`). The dock cannot change the run's score; at most it slightly worsens a local trade price. [[lat.md/scoring#Rankability and validity gates]]
- **`feeDockShare` is unused** (stage 5): the pollination settlement never docks the fee, so "coordination skipped" has no cash price.

## How to fix

- Thread live colonies into harvest: extend `beeHazardYieldFactor` to accept `foragingColonies`/`effectiveHives` (or at minimum derive `coloniesForaging` from `state.apiary` and `nearestSensitiveNeighbour(state)` in `crop-completion.ts:994-999`) and multiply `diseaseFactor` by the real 0.88 debit when a bloom spray actually occurred. Persist `sprayedAtBloom`/`beeHazardLoss` on the work order effect so settlement reads intent rather than a quality proxy.
- Replace the `hasInsecticide && quality < 1` proxy with a persisted `bloomSpray` flag from `createSprayWorkOrder` (live `stage === 'flowering'` + adjacent live colonies), shared with the label check and `beekeeperFallout`.
- Route the apiary standing hit through `recordNeighbourComplaint`/`adjustNeighbourStanding` (`community.ts:196-209`) so complaint counts, notices and invariants stay consistent.
- Apply `feeDockShare` in pollination settlement (`bees.ts:991-1019`) and add a published NAV bucket or score hook for community standing if the dock is meant to matter economically ([[lat.md/scoring#NAV and outcomes]]).
- Add a counterfactual test asserting that a bloom-sprayed, adjacent-colony lot settles at a lower `settledValueFactor` than an unsprayed control on the same seed.

## Evidence

Source-verified: `apiary-quality.ts:558-589`; `bees.ts:771-776,991-1019,1068-1100`; `crop-quality.ts:782-792`; `crop-completion.ts:28,994-999,1016-1020`; `community.ts:196-209,215-231,234-250,313-318`; `registry/community.ts:30-35,109-119,156`. Runtime probe unavailable (environment EIO), see folder README.
