# Consequence audit — strawberry planting block

Scope: one `strawberry` perennial block: `PERENNIAL_PROFILES.strawberry`, its NAV structure
`PERENNIAL-<fieldId>`, dormant-prune and fruit-thin care, the first-year-bearing harvest into
`FRUIT-<fieldId>-<year>`, and the provisional lot valuation. Parcels, labour, bins and buyers appear only as
coupling paths.

`strawberry` is an engine `PERENNIAL_PROFILES` block id, **not** a catalog `CROP_IDS` entry: `CROP_IDS`
(`src/farmbench/catalog/schemas.ts#CROP_IDS`) lists 17 annual/flower ids and does not contain `strawberry`
[source-verified]. There is no annual planting path, plant path or catalog quote to invent for it.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Opening scenario / perturbation | standard opening scenario / `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for second-season and stand-loss claims |
| Realism variant | `realism_v1` where weather seams matter |
| Runtime probing | **Not re-probed.** No probe was authorized: no tests, lint, typecheck, `lat check`, full checks or live model providers were run. |

## Evidence classes

- **source-verified** — read directly in `src/farmbench/**` at the cited symbol (current working tree).
- **committed-artifact** — stated by committed documentation (`lat.md/**`, `README.md`, `CHANGELOG.md`).
- **runtime-probed** — **none** in this audit; no runtime probe was authorized.
- **historical** — prior `prompt_results/**` reports, used only as leads and never as current truth.

Every material claim below carries one of these labels. Source line numbers are from the current working tree and
can drift; symbol names are the durable citation.

## Overall verdict

**Partially functional.**

The strawberry block is a real, reachable multi-year asset: every mutation has a public tool or a Night caller,
the block's care stamps, yield history, age and provisional lot tags persist, and the provisional haircut is
engine-owned and cannot be removed by a caller. The profile facts are exactly as documented: label
`Strawberry planting`, 400 chill hours, dormancy days 340–60 (wrap), thinning days 90–150, bearing at 1 year,
`biennialStrength: 0.05`, `targetCropLoadPct: 75`, 600,000¢/acre establishment, 12,000¢/acre prune,
18,000¢/acre thin, 14,000 lb/acre at 110¢/lb [source-verified:
`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`].

It is not fully functional because several required consequences are unwired or inverted: a block can never
acquire disease or lose its stand during its own life (F1); a refused `sample` lot still carries positive NAV
(F2); three refusal codes emitted by the sale/disposal authority are unregistered at the dispatcher boundary
(F3); skipping the annual thin costs nothing while performing it costs 18,000¢/acre (F4); the block-aware frost
harvest gate has no caller (F5); a skipped bearing year persists no marker until a later harvest (F6); and
harvest has no maturity window (F7). See `findings-and-fixes.md`.

## Technical support result

**Partially functional.** Gate-by-gate: gates 1, 2, 3, 5, 6, 7 and 10 pass with recorded caveats; gates 4, 8
and 9 are partial. The strongest implemented chains are establishment → `PERENNIAL-<fieldId>` structure →
NAV, seasonal prune/once-a-year thin stamps, one harvest record per field-year into a provisional lot, the
lien-guarded book-value sale, and the salvage-basis removal. The weakest are disease/stand loss, the
consequence of omitting the thin, the frost harvest gate, and the boundary registration of refusal codes.

## Economic result

**Positive only at the top grade, and the care economics are inverted for thinning.** These are source-derived
arithmetic (factor formulas in `perennialBlockFactor` and the profile constants), not runtime-probed:

- One acre, `open_center` training (yield ×1, cost ×1), no frost or disease, seed-1 noise omitted:
  pruned + thinned first year → age term 0.25 + 1/1.5 = 0.917, grade `US No. 1`, about 12,838 lb,
  1,412,180¢ gross, **706,090¢ after the 50% provisional haircut**; care cost 30,000¢ → NAV delta
  ≈ +676,000¢ (noise band 0.889–0.917 → ≈ +655,000¢ to +676,000¢).
- Same block unpruned → 0.917 × 0.85 = 0.779, grade `US No. 2`, grade factor 0.85 → ≈ 509,856¢ after
  haircut; with the 18,000¢ thin → ≈ +492,000¢.
- Skipping both prune and thin → ≈ +510,000¢, i.e. **18,000¢ better than doing the thin** while keeping the
  same grade. Overloading to 100% instead of thinning to target → factor 0.682 → grade `sample`, refused by the
  only outlet, 2,500¢ to dispose.
- The 50% haircut halves gross fruit value. Fruit alone repays the 600,000¢/acre establishment only at
  `US No. 1` (706,090 > 600,000), not at `US No. 2` (509,856 < 600,000); the structure's resale keeps NAV from
  falling, but the fruit does not pay back establishment at the lower grade.
- Owner-hour cap: establish 4 + prune 2 + thin 2 + harvest 3 + remove 2 = 13 h > the 12 h/day
  `OWNER_OPERATOR_BANDS.maxHoursPerDay`, so a full establish→remove day must span two days (see gate 1).

## Coverage caveats

- `lat.md` was read for the core set this session: `tools.md`, `tool-plumbing.md`, `tool-catalog.md`,
  `crops.md`, `crop-operations.md`, `scoring.md`, `finance-night.md`, `state-seams.md`, `invariants.md`, plus
  targeted reads of `finance.md`, `scheduler.md`, `design-decisions.md`; not every top-level `lat.md` document
  was re-read end-to-end. `README.md` and `CHANGELOG.md` were read.
- Runtime behavior is not re-probed. All chain verdicts are source-derived; the only `runtime-probed` evidence
  is none.
- Prior reports in this folder were consulted as **historical** leads only; every prior finding was re-checked
  against current source and none is taken as truth.
