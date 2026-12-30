# Stage 2 — Exposure

## Scope

Does `openAirExposureLossBu` apply the uncovered and vermin multipliers from
persisted stage state?

## What exists (source-verified)

- `OPEN_AIR_UNCOVERED_MULTIPLIER = 1.5` and `OPEN_AIR_VERMIN_MULTIPLIER = 1.4`
  (`src/farmbench/engine/drying.ts:579,581`) are module constants.
- `openAirExposureLossBu(quantity, days, rate, prepMultiplier, coverMultiplier,
  verminMultiplier)` (`drying.ts:621`) compounds `1 - (1 - rate)^days` and
  multiplies by all four factors.
- `grainNightShrinkLossBase` (`drying.ts:725`) calls it for `stagedOutdoor` lots
  with `days = 1`, `rate = 0.001`, `prepMultiplier` from the bin, and the two
  published multipliers hard-coded (lines 762–769).
- `grainNightShrinkLoss` (`drying.ts:803`) then applies the crop's
  `storage_sensitive` flag (×1.25). Corn, wheat, barley, soybean, canola and
  sorghum are all flagged, so the effective staged rate for corn is
  `0.1% × 1.5 × 1.4 × 1.25 = 0.2625%` per Night.
- `stagedOutdoor` is **derived** in `market-system.ts:667` as "no structure, or
  structure missing, or structure capacity unit incompatible". It is not a
  persisted lot field and no cover/vermin control state exists.
- `grainNightShrinkLoss` has one production caller
  (`market-system.ts:686`); `openAirExposureLossBu` has no other production
  caller.

## Runtime evidence (`runtime-probed`, seed 1)

Source: `probes/probe-exposure.seed1.ts` / `.out`. Night pass on day 210 at
night phase, 10,000 bu corn lots, cold wet lots (10 °C) so the silo-heating
path is not in play.

| Lot | Before → after (bu) | Loss | Effective rate | Grade |
|---|---|---|---|---|
| staged dry | 10,000 → 9,974 | 26 | 0.26% | US No.1 → US No.3 |
| staged dry, `covered: true` + `binBaited: true` claimed | 10,000 → 9,974 | 26 | 0.26% | US No.1 → US No.3 |
| staged wet (24 h clock) | 10,000 → 9,704 | 296 | 2.96% | US No.1 → `feed` |
| binned dry, unprepped | 10,000 → 9,987 | 13 | 0.125% | US No.1 → US No.2 |
| binned dry, prepped | 10,000 → 9,992 | 8 | 0.08% | US No.1 |
| binned dry with `storageQuality` record | 10,000 → 9,987 | 13 | 0.125% | US No.1, `storageLossPct` 0.0013 |
| binned wet (own bin, 24 h) | 10,000 → 9,704 | 296 | 2.96% | US No.1 → `feed` |

- Rain vs dry night: day 210 had 6.2 mm precipitation, day 211 had 0 mm; the
  soil/shrink output is byte-identical per lot (probe flag `rainEqualsDry:
  true`).
- Math check from the helper: `openAirExposureLossBu(10000, 1, 0.001, 1, 1.5,
  1.4) = 21` bu before the ×1.25 storage-sensitive multiplier; the Night pass
  applies the extra 1.25 (26 bu).
- One storage ledger posting per Night (`Market realized loss:storage: 0-210`,
  172,350c on the mixed probe state; isolated 2-lot probe 23,400c), which equals
  the NAV drop to the cent (see [04-night-writer.md](04-night-writer.md)).

## What works

- The multipliers are really applied on the staged path and really reduce lot
  quantity, lot value and NAV.
- The uncovered and vermin coefficients (1.5 / 1.4) are visible published
  constants, and the storage-sensitive ×1.25 acceleration is applied from the
  catalog flag.
- Staged lots and binned lots are distinguished correctly by structure
  membership: the same dry lot loses 26 bu outside versus 13 bu in an unprepped
  bin.

## What is broken or missing for an AI agent

1. **The multipliers never read stage state.** They are hard-coded constants and
   the only stage predicate is "is there a compatible `storageStructureId`".
   There is no cover state, no vermin-control state, and no tool that can set
   either (probe `coverOrVerminTools: []`; a lot carrying `covered: true` loses
   exactly the same 26 bu). This is the prompt's named "dead/advisory seam":
   the two multipliers are an advisory pair that can never be turned off.
2. **A damp staged lot never pays the open-air multipliers.** In
   `grainNightShrinkLossBase` the wet-clock branch (`line 748`) is tested before
   `stagedOutdoor` (`line 760`), so `LOT-STAGED-WET` pays the wet-bin rate
   (296 bu) and no 1.5/1.4 uplift. Outside grain and inside grain are identical
   for a wet lot.
3. **No weather coupling.** Rain, humidity and temperature are not inputs; a
   wet evening at 6.2 mm and a dry evening produce the same shrink. The
   `weather.md#Daily weather` seam is not read by the storage path.
4. **The rate is fixed at 0.1%/day.** No catalogue or `grain-handling`
   `field_drydown`/`field_rewet` value feeds it, unlike the drydown path.

## Evidence class

- `runtime-probed` for the loss table, rain equality, ignored cover claim and
  ledger total (`probes/probe-exposure.seed1.out`).
- `source-verified` for constants, helper and branch ordering.

## How to fix

- Persist a small `stagedExposure` sub-record on the lot (or a structure-like
  `StageState` record): `{ covered: boolean, verminControlled: boolean,
  coveredSinceDay?, baitedSinceDay? }`, exposed by a new
  `manage_storage action=cover_grain` / `cover_pile` (price it from a published
  cost) and by `store_grain` (entering a bin implies covered).
- In `grainNightShrinkLossBase`, replace the hard-coded multipliers with
  `coverMultiplier = stage.covered ? 1 : OPEN_AIR_UNCOVERED_MULTIPLIER` and
  `verminMultiplier = stage.verminControlled ? 1 :
  OPEN_AIR_VERMIN_MULTIPLIER`. Keep the published constants as the "uncovered,
  uncontrolled" defaults so the stated multiplier remains true.
- Resolve `stagedOutdoor` from the persisted stage record as well as the
  structure membership so it can be published on `get_storage_status`.
- Feed a rain/humidity factor from `weatherForStateRead` at the Night clock into
  the per-day loss rate (e.g. `rate × (1 + k × precipShare)`), with a default
  of 1 for dry nights.
- Decide and document the precedence: either charge the wet-bin rate inside a
  structure only and stage a wet lot under open-air rules, or compose both
  rates. Today neither rule makes the outdoor damp pile worse than the bin.

