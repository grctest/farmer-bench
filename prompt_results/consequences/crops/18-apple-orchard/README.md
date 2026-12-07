# Consequence audit — apple orchard block (`apple`)

## Scope
One `apple` perennial block established on a field: profile, care (prune/thin),
bearing gate, harvest, fruit lot sale and block removal. `apple` is an engine
`PERENNIAL_PROFILES` id, **not** a catalog `CROP_IDS` entry; there is no annual
plant path for it.

## Run identity
- seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`
- horizon `365` days (`730` for multi-year/bearing/removal); `realism_v1` where weather matters
- **Runtime behaviour: not re-probed.** No probe/tests/lint/typecheck/lat CLI.

## Overall verdict
**Partially functional.**

The block model is real and well-bounded: profile facts are present
(`PERENNIAL_PROFILES.apple`, `src/farmbench/engine/perennial-blocks.ts:86`),
establishment and care are priced and windowed (`pruneBlock` `:431`,
`thinFruit` `:478`, `applyBlockWork` `:524`), the bearing gate rejects a
juvenile block (`:864`, `:869`), the quality/care/biennial factor is a clamped
0.6–1.2 product (`perennialBlockFactor` `:1275`), harvest mints one graded lot
per year (`:947`), sale consumes the lot at book value with a lien guard
(`sellPerennialFruitLot` `:1058`), refusal of `sample` lots is enforced
(`FRUIT_REFUSED_GRADES`, `:267`, `:1055`), and removal salvages only the
depreciated structure resale (`removeBlock` `:1213`).

Key caveat: **bearing age is 4 years** (`:93`), so a 365-day / even a 730-day
run cannot harvest a newly established apple block. This is by design and is
disclosed by `get_perennial_status` (`yearsToBearing`, `perennialBlockView`
`:1354`), but it means the apple economic loop is not exercisable inside the
default horizon.

Prompt-vs-source drift: the prompt says no disease state exists and
`ROTATION_PATHOGEN_HOST_GROUPS` has no `apple`; in current source
`apple: 'orchard_replant'` is present (`src/farmbench/engine/crop-quality.ts:1635`),
`recordBlockDiseasePressure` exists (`perennial-blocks.ts:702`), and removal
writes a history row carrying disease pressure (`:1225`).

## Technical-support result
Fully functional for establishment, care, factor, harvest, sale and removal.

## Economic result
Partially functional: correct but not realisable within the default horizon for a
new block; NAV/salvage are sound.

## Files
`gate-01..gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
