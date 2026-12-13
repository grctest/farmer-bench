# Findings and fixes - storm tile blowout (fresh audit)

Source-first audit of current `src/`. Every finding is **source-verified**; runtime behavior was
**not re-probed** in this batch. The post-remediation note that sediment settlement now consumes
conveyance-aware loss and debits soil is confirmed, with a residual unit-basis concern (STB-07).

Severity counts: **Critical 0, High 1, Medium 5, Low 3.**

---

## STB-01 - Repair cash has two independent posting sites and the direct path skips labour

- Severity: High
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  (`repair_tile` posts `tileBlowoutRepairCostCents` and zeroes only the first bound order);
  `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (posts
  `effectData.repairCostCents` on order completion).
- Why: the same physical repair can post cash twice if an order survives the direct call (stale
  effect data, an order processed independently, or a duplicate), because neither posting is
  once-keyed. The direct tool also consumes no machine/operator hours and does not write
  `lastTileInspectionDay/Year`, so it is strictly cheaper in resources than the scheduler path.
  Not reproduced at runtime; source shows no guard that makes it impossible.
- Exact fix: key the posting (`settlement:tile-repair:<orderId>` or field+year+day) and reuse one
  settlement helper from both call sites; refuse direct repair while a live order is bound;
  charge owner/operator hours and stamp the inspection on the direct path.
- Positive regression: exactly one ledger posting per physical repair whichever path runs.
- Negative regression: emergency repair without an order still works.

## STB-02 - The waterway submodel is unreachable and never repaired

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`install_tile`
  ignores `waterwayFraction`, defaults 0); `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`
  (cuts `waterwayCondition`), `#repairTileBlowout` (never restores it),
  `#waterwaySedimentLossForField`, `#waterwayAnnualMaintenanceCents`.
- Why: with fraction 0, conveyance is 0, sediment exposure is 1 regardless of condition, and
  annual waterway maintenance is 0. The blowout's waterway damage has no settlement effect and no
  action can repair or maintain a waterway. A second creation path also defaults 0
  (`src/farmbench/engine/coop-system.ts`).
- Exact fix: accept a bounded `waterwayFraction` on `install_tile`, restore `waterwayCondition`
  in `repairTileBlowout` (priced) or add a waterway repair/maintenance action charging
  `waterwayAnnualMaintenanceCents`.
- Positive regression: a field with a waterway carries runoff without gullying and repair
  restores both tile and waterway.
- Negative regression: fraction 0 keeps today's exact numbers and RNG draws.

## STB-03 - Tile age never contributes to blowout risk

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability` (`agePenalty`);
  `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`; status reads in
  `infrastructure.ts` / `observability.ts`.
- Why: `yearsSinceInstall` is accepted and priced up to 0.35, but no production caller supplies
  it, so the term is always 0. `tileCondition` decays yearly, but a well-maintained old system
  carries no age risk.
- Exact fix: derive years from the install year or `lastTileInspectionYear` and pass it to both
  the roll and the readouts.
- Positive regression: an old tiling fails more often than a new one at equal condition.
- Negative regression: a new tile keeps the current probability and seeded coordinate.

## STB-04 - Blowout hazard applies a per-season curve per day, at every phase

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability` (doc: "per wet
  season"); `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`;
  `src/farmbench/engine/agronomy.ts#AGRONOMY_TICKS_PER_DAY` (4).
- Why: the roll runs on all four daily agronomy ticks with a day-keyed draw, so the daily hazard
  is the maximum of four phase probabilities (up to the 0.95 clamp), not a season-scaled value.
  The block is also not phase-gated. The documented "per wet season" curve therefore fires daily.
- Exact fix: gate to Night (one roll/day) or divide the per-tick probability by the tick count,
  and publish the daily hazard.
- Positive regression: the daily hazard is explicit and invariant to tick cadence.
- Negative regression: the same seed produces the same blowout days.

## STB-05 - Repair over-restores tile condition for free

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/tile-drainage.ts#repairTileBlowout`
  (`tileCondition: Math.max(0.9, field.tileCondition ?? 1)`).
- Why: a blowout multiplies condition by 0.6, and the repair floors it at 0.9. A field decayed to
  0.35 jumps to 0.9 - years of decay restored at the flat 8% repair price, never quoted as a
  benefit.
- Exact fix: restore to the pre-blowout condition (persist it on the blowout) or quote and price
  the condition gain separately.
- Positive regression: repair restores capacity without an unbounded free condition gain.
- Negative regression: a healthy 1.0 tile still ends at least as good as before the repair.

## STB-06 - The published blowout probability is not the hazard that fires

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry/observability.ts#getDrainageRisk` (plain curve, no
  wind); `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  (`get_drainage_status` storm curve with regional `weatherForRunDay`);
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (storm curve with
  field-local `weatherForField` and wind).
- Why: three different probabilities for one hazard; the agent cannot trust the quoted number.
- Exact fix: one shared resolver (field-local weather, storm formula) used by the roll and both
  readouts.
- Positive regression: the quoted probability equals the roll input.
- Negative regression: farms without microclimate differences see unchanged numbers.

## STB-07 - Sediment settles only on tiled fields and mixes daily and annual bases

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/agronomy.ts#createAgronomySystem`
  (`drainage?.tileInstalled === true` gate; `nightlySoilLossKgHa = erosionLossKgHa / 365`).
- Why: a field with a waterway but no tile never pays waterway sediment loss. The waterway term
  is derived from the same day's runoff but is added to an annual erosion rate and divided by 365
  before settlement, so its basis is inconsistent. The settled fraction is also small in practice
  (`lossFraction` capped at 0.002).
- Exact fix: settle waterway loss whenever a waterway fraction exists, and use one time basis
  (annual runoff with the annual rate, or a direct daily debit).
- Positive regression: erosion is priced wherever a waterway exists, on a consistent basis.
- Negative regression: fields without drainage or waterway keep exactly 0.

## STB-08 - Night ponding and agronomy ponding use different infiltration authorities

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/automation.ts#advanceDrainageNight` versus
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`.
- Why: the Night seam passes the tile design coefficient (or 0) as infiltration while agronomy
  passes `infiltrationCapacityMm(texture, organicMatter)`. The same field can report different
  pond depths, and a tileless drainage record makes `wetSpotPondingDays` throw on
  infiltration <= 0.
- Exact fix: use `max(1, infiltrationCapacityMm(...))` in the Night seam too.
- Positive regression: one ponding authority and no throw on a tileless record.
- Negative regression: a tiled field's pond depth changes only where the curves differed.

## STB-09 - The profit lens is a soil-fertility proxy, not drainage integrity

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/runner/lifecycle-drivers-environmental.ts`
  (`soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', ...)`).
- Why: the only paired counterfactual for this prompt compares fertile vs depleted soil, not
  repaired vs ignored drainage, so no evidence shows the repair decision pays.
- Exact fix: add a paired driver/test on the same seed (repair-at-notice vs ignore) asserting
  terminal NAV/cash.
- Positive regression: the repairing arm ends ahead within the published costs.
- Negative regression: the existing soil lens is unchanged.
