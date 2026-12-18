# Stage 2 — Accumulation

**Question:** does `PARASITE_GAIN_PER_GRAZE_DAY` raise the persisted load from real graze days?

## Design intent (docs)

- `lat.md/livestock-systems.md#Housing and grazing` — `grazePaddock` enforces rest/residual
  limits; grazing is clock-based, a bout capped at seven days, one graze per herd per day.
- `lat.md/nutrient-herd-detail.md#Cohort and animal limits` / `lat.md/livestock-systems.md` —
  constants are published numbers shared by engine and tools so one authority drives outcome and
  readout.

## What works (source-verified)

- `src/farmbench/engine/grazing.ts#99` — `PARASITE_GAIN_PER_GRAZE_DAY = 0.05`.
- `src/farmbench/engine/grazing.ts#256-321` — `grazePaddock(...)` validates paddock and demand,
  computes real forage `intakeKg` (capped by standing biomass, `waterShare`), degrades the ceiling
  only on an actual take below `RESIDUAL_MIN_CM`, resets `restDays: 0`, and writes
  `parasiteLoad: Math.min(1, paddock.parasiteLoad + PARASITE_GAIN_PER_GRAZE_DAY * demand.days)`
  (312-315). The returned `GrazeResult` is persisted by both graze tools.
- `src/farmbench/tools/registry/housing.ts#712-744` — `rotate_pasture` builds a real
  `GrazeDemand{head, auPerHead, dailyForageKgPerAu, days: 1}` and writes the resulting
  `parasiteLoad`, `restDays`, forage and ceiling into `state.paddocks` (745-758). The vacated
  paddock is rested through `restHousingPaddock` (207-241 → `restPaddockGrowth`, 7 days).
- `src/farmbench/tools/registry/housing.ts#904-950` — `graze_paddock` accepts `days` clamped to
  1–7 and persists the same load increment; caller `tMinC` is echoed as ignored (699-702,
  887-890); the herd is stamped `lastGrazeYearIndex`/`lastGrazeDay` (930-935) and the
  one-bout-per-day gate (`grazedTodayToday`, 859-869) blocks repeat stripping.
- `src/farmbench/engine/intercropping.ts#346` — cover-crop grazing also routes through
  `grazePaddock`, so the same load authority is reused.
- Load is bounded at 1 (`assertPaddock`, 234-236; `Math.min(1, ...)`, 312-315), matching the
  `PaddockState` contract — no unbounded growth.

## Broken / missing for an AI agent

- **[Medium] Gain uses planned days, not animals or consumed forage.** The increment is
  `0.05 × demand.days` only. `demand.head`, `demand.auPerHead`, `dailyForageKgPerAu` and
  `waterShare` all affect `intakeKg` but **not** the parasite increment. A one-head herd and a
  500-head herd grazing the same paddock for the same number of days add the identical load.
  Residual-limited intake (a hungry herd eating far below plan) still adds the planned load.
  This is the "planned animal-days" caveat, and it is stronger than the prompt notes: the animal
  count is ignored entirely.
- A seven-day `graze_paddock` bout adds `0.35` to the load in one tool call without advancing the
  day clock by seven days, while `rotate_pasture` adds `0.05` per move. The two levers price the
  same thing differently; the agent has no published equivalence (the seven-day cap is a per-call
  convenience, not a week of simulated nights).
- No paid or free action reduces the load other than rest/decay (see `03-decay.md`), so an
  agent that cannot rest a paddock is locked into ever-higher load until health collapses.

## Fix (exact file/symbol)

1. `src/farmbench/engine/grazing.ts#grazePaddock` (312-315) — accrue from consumed animal-days,
   e.g. `PARASITE_GAIN_PER_GRAZE_DAY * demand.days * clamp(demand.head / referenceHead)` or from
   `intakeKg` scaled by the stand's contamination share; keep the `Math.min(1, ...)` cap. Publish
   the new basis in `GrazeResult` (`parasiteGain`) so tool results and readout agree.
2. `src/farmbench/tools/registry/housing.ts#invokeGrazePaddock` (904-920) — reconcile the
   `days` lever with the phase clock (either advance occupancy/rest consistently or relabel the
   argument as an intensity multiplier) and disclose the equivalence in `data`.
3. `src/farmbench/engine/grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY` — document the calibration
   basis (per-head / per-kg) beside the constant, mirroring the `lat.md` "one published number"
   convention.

**Status:** load accumulation is real, persisted and capped; its calibration basis is the gap.
