# Stage 4 — Housing and hygiene

**Question:** do `checkBarnHygiene`, night shelter and guarding actions mutate state?

**Source-verified mechanics:**
- `src/farmbench/engine/predation.ts:79-104` — `PREDATOR_CONTROLS`: electric_fence 35,000¢/0.65, night_penning 8,000¢/0.45, lighting 18,000¢/0.25, trap 10,000¢/0.7 (permit required); `installPredatorControl` writes a dated control with decay to a 0.3 floor over 730 days (`controlEfficacy` `:340-356`).
- `src/farmbench/engine/predation.ts:554-589` — `checkBarnHygiene` charges bedding+clean care tasks, records both, sets `beddingConditionPct = 95`, re-rolls `pestCount`, stamps `lastHygieneDay`; nightly decay `:606-623` reverses it at 1.5 points/night.
- `src/farmbench/engine/housing.ts:177-262` — `HOUSING_GUIDE_MATRIX` gives free-range `predationTakeSharePerNight = FOX_RAID_TAKE_SHARE (0.03)`, pasture `0.005`, confined/sheltered `0`; `applyFoxRaid` (`livestock-tick.ts:697-703`) uses this to remove real head.
- Guardian-dog path: `predation.ts:406-413` combines assigned guardian reduction multiplicatively; `species-husbandry.ts#guardianWalkReduction` (0.55 installed ceiling, 30-day freshness) feeds it.
- Tool exposure: `src/farmbench/tools/registry/predation.ts:119-160` (`manage_predation`: risk, hygiene, control, disposal, status), housing tool group in `tool-catalog.md#Field and animals`.

**Assessment:** Exposed, reachable and state-mutating with priced costs and enabling hints. Hygiene's *health* effect is via disease introduction, not via the kill draw — `predationRisk` reads controls/guardians/carcasses but not `beddingConditionPct`/`pestCount` (`:399-421`). This is by design per `lat.md/livestock-systems.md:113`, but differs from the prompt's implied "hygiene reduces predation".

**Fix (LOW):** if hygiene should reduce kills, include a bounded `beddingFactor` in `predationRisk`; otherwise document the disease-only hygiene path in `lat.md/community-welfare.md#Housing and pasture`.
