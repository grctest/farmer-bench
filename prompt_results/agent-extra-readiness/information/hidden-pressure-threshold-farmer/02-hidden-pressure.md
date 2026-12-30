# Stage 2 — Hidden pressure

## Contract from the docs

- `lat.md/precision-agronomy.md#Vertebrate pests`: "Hidden pressure stays
  authoritative after sightings go stale." `wildlifeFieldFactor` returns 1 when
  the optional `WildlifeFieldState` seam is absent, otherwise applies
  run-day-window damage reduced by `wildlifeDamageRemainingForSpecies`; it
  feeds `agronomy.ts#fieldPestQuality` as an optional trailing factor.
- `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure`: per-species
  pressure is a uniform draw times a triangular seasonal band, rounded to two
  decimals, zero for non-host crops and outside `vulnerableFromDay` /
  `vulnerableToDay`.

## Code path verified (live-caller chain)

- `wildlifePressure` (`src/farmbench/engine/wildlife.ts:239`) — live callers:
  `wildlifeObservation` (`:278`), `wildlifeFieldFactor` (`:595`),
  `tools/registry/wildlife.ts#get_wildlife_status` (`:208`; see the leak in
  [06-leak-check.md](06-leak-check.md)).
- `wildlifeFieldFactor` (`src/farmbench/engine/wildlife.ts:595`) — live callers:
  settlement at `src/farmbench/engine/agronomy.ts:1777` and `:2275`, plus
  `get_wildlife_status` (`tools/registry/wildlife.ts:219`) and the observation
  tail (`engine/observe-alerts.ts:4586`).
- Settlement path: `wildlifeFieldFactor` → `fieldPestQuality(..., wildlifeFactor)`
  (`src/farmbench/engine/agronomy.ts:1047`, `:1089`) → daily quality
  accumulator (`pestQuality`, `agronomy.ts:2066`) → harvest grade/yield.
- `wildlifeVulnerableOnDay` (`:577`) requires a planted stand
  (`daysPlantedFor >= 0`) and the run-day window.

## What works (seed 1 evidence)

From `probes/probe-01-stream-isolation.seed1.out` and
`probes/probe-05-threshold-settlement.seed1.out`:

- Pressure is host-crop gated and seasonal: corn at day 110 draws
  `deer 0.22 / goose 0.22 / crow 0.06 / vole 0.22 / rabbit 0`; day 120 (goose
  peak) draws `goose 0.93`; day 300 draws only `deer 0.13`.
- A planted field with **no** wildlife seam has factor 1; the same field with a
  seam has factor `0.973` at day 110 (`probe-05`), i.e. the seam is the opt-in
  that activates real hidden-pressure damage.
- The hidden pressure keeps damaging after the sighting ages out: the seam is
  sufficient, `freshWildlifeObservation` is not consulted by
  `wildlifeFieldFactor`.
- Damage is capped at `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`
  (`src/farmbench/engine/wildlife.ts:189`).

## What is broken or missing

- **The raw hidden draw escapes the engine through a tool.** The seam's own
  engine helper is correct, but `get_wildlife_status` calls `wildlifePressure`
  directly and publishes a threshold decision built from it when the sighting
  is stale. See [06-leak-check.md](06-leak-check.md) F-01/F-02.
- The per-species **economic threshold acts as a hard damage floor**
  (`src/farmbench/engine/wildlife.ts:613-614`): a species below its threshold
  contributes exactly zero damage rather than pro-rata loss. At day 300 seed 1
  the hidden deer draw is 0.13 (below the 0.1316 threshold) and the field keeps
  factor 1 despite a live wildlife seam (`probe-05`). This is a step
  discontinuity in the settlement curve.

## Fixes

- Route the status decision read through the noisy observation only (see F-01).
- Document (and test) the threshold-floor semantics, or replace the floor with a
  proportional damage band clipped at zero once pressure is below the
  break-even, so the damage curve is continuous.
