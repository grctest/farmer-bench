# Stage 6 — Standing and yield (beekeeper coordination)

**Intent.** Is standing docked and is the bee-hazard yield factor passed live colonies?

**Source-verified chain.** `apiary-quality.ts#beekeeperFallout:913` returns 12 standing points and 0.25 fee dock for an uncoordinated bloom spray with hives adjacent. `bees.ts:1630-1645` converts the accumulated `beekeeperHit` into `recordNeighbourComplaint` calls against the nearest beekeeper (`community.ts#recordNeighbourComplaint`), which docks standing; `BEEKEEPER_FALLOUT` notice is emitted (`:1679-1694`). Delivered contracts instead gain up to 5 standing points (`:1613-1629`). `crop-quality.ts#beeHazardYieldFactor:1708` returns 0.88 for `sprayedAtBloom && coloniesForaging`; `crop-completion.ts:2088-2104` supplies `bloomSpray` from persisted work orders and `coloniesForaging` from live `state.apiary` (population > 0, plus active contract IDs).

**Finding (Medium).** `coloniesForaging` is a boolean `state.apiary.some(...)`, not the live hive count or health-weighted `effectiveHives`; the 12 % yield haircut is all-or-nothing. The old "placeholder constant" claim is stale — live state is used — but the dose response is missing. **Fix:** pass `effectiveHives(state.apiary, foragingIds) > 0 ? ...` with a graded factor.

**Verdict:** standing and yield effects are real and state-derived; only the colony-dose resolution is coarse.
