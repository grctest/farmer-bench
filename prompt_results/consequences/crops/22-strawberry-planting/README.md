# Consequence audit — strawberry planting block (`22-`)

## Scope

One `strawberry` perennial block and the state that makes it a multi-year asset:
`PERENNIAL_PROFILES.strawberry`, its NAV structure `PERENNIAL-<fieldId>`, the
dormant-prune / fruit-thin care windows, the one-year-bearing harvest into
`FRUIT-<fieldId>-<year>`, and the provisional lot valuation and sale. Parcels,
labour, bins and buyers are traced only as coupling paths.

`strawberry` is an engine `PERENNIAL_PROFILES` block id, **not** a catalog
`CROP_IDS` entry. `CROP_IDS` (`src/farmbench/catalog/schemas.ts#CROP_IDS`, lines
44–62) is a closed 17-id list without `strawberry`; `isPerennialCropId` is the
membership test over `PERENNIAL_PROFILES`. No annual crop id, plant path or
catalog quote was invented for it. All dynamic ids (`PERENNIAL-<fieldId>`,
`FRUIT-<fieldId>-<year>`) come from the field id in state.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (primary); seeds `2` and `3` named for determinism repeat only — not re-probed |
| Ruleset | `standard` |
| Opening scenario | standard opening scenario (`src/farmbench/engine/scenario.ts`) |
| Observability | `full` |
| Livestock detail | `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days used for second-season / stand-loss claims |
| Realism variant | `realism_v1` where weather seams matter |
| Fixed-seed dispatcher probe | **Not run.** No explicit operator authorization was given. Runtime behavior was not re-probed; every verdict rests on static file/symbol evidence. |
| Forbidden commands | No tests, lint, typecheck, `lat check`, full checks or live model providers were run. |

## Evidence classes

- **source-verified** — read directly in `src/farmbench/**` in the current working tree at the cited symbol. This is the primary class for every finding.
- **committed-artifact** — stated by committed documentation (`lat.md/**`, root `README.md`, `CHANGELOG.md`); used to show intended design, never to override source.
- **runtime-probed** — **none** in this audit.
- **historical** — prior `prompt_results/**` reports, consulted as leads only; every finding was re-derived from current source.

Every material claim below carries one of these labels. Line numbers are from the
current working tree and can drift; symbol names are the durable citation. The
`lat.md` implementation map used is `tool-catalog.md`, `tool-plumbing.md`,
`tools.md` plus `crops.md`, `scoring.md`, `finance-night.md`, `state-seams.md`,
`weather.md`, `invariants.md`, `design-decisions.md` and the other root-level
`lat.md` docs (no `lat.md/tests/**` or `lat.md/.cache/**` content used). Root
`README.md` and `CHANGELOG.md` were read.

## Profile facts (all source-verified)

`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.strawberry` matches
the prompt exactly: label `Strawberry planting`, 400 chill hours, dormancy days
340–60 (wrap because `start > end`), thinning days 90–150, `bearingAgeYears: 1`,
`biennialStrength: 0.05`, `targetCropLoadPct: 75`, 600,000¢/acre establishment,
12,000¢/acre prune, 18,000¢/acre thin, 14,000 lb/acre at 110¢/lb. No other
profile's bearing age was accelerated: `FAST_BEARING_PERENNIAL_PROVISIONAL.cropId
= 'strawberry'` and the haircut branches are gated on that id.

## Overall verdict

**Partially functional.**

The block is a real, reachable multi-year asset. Every core mutation has a
public tool or a live Night caller; care stamps, `yieldHistory` (bounded to 4),
block age, structure condition/resale, provisional lot tags and the field-level
harvest guard persist across day/year boundaries; the 50% provisional haircut is
derived from `SOURCE_REGISTER` through `findSource` and no public tool accepts a
caller price or an unhaircut price. Establishment, care, harvest, sale and
removal all post balanced ledger lines and settle once under their state guards.

It is not fully functional because several required consequences are unwired,
inverted or misclassified. The highest-impact current findings are:

- **F3 (High)** — `QUALITY_REFUSED`, `INSTANT_SALE_ONLY` and `FLOWER_BUNCH_ONLY`
  are emitted by the fruit authorities but absent from `tool-codes.ts`, so a
  normal domain refusal becomes a `HARNESS_ERROR` at the dispatcher boundary.
- **F2 (High)** — a refused `sample` lot keeps positive NAV in the inventory
  bucket (`collectRawSums` sums `lot.valueCents` unconditionally); no Night
  write-down exists.
- **F17 (High, new)** — a frost injury stamped *after* the season's paid prune
  cannot be cleared: `pruneBlock`'s once-per-season guard refuses the recovery
  pass that `perennial:frost:<fieldId>` explicitly advertises. Only full removal
  remains.
- **F1 (High)** — no live caller writes in-season disease/stand-loss state;
  `recordBlockDiseasePressure` is a dead helper and no `standLossPct` exists.

Medium findings cover the lazy skipped-year marker, the unwired frost harvest
gate, the missing maturity window, the inverted thin economics, the
pre-commitment haircut disclosure, the `sell_product` dead-end redirect, the
`equipment` balance stranded at removal, the lien-free disposal outlets, the
plant-order establishment race and the `careWindowData` year omission. Low
findings are the unconsumed `chillHours`, care-window metadata, the
all-seasons provisional haircut and the deliberately absent fruit cold chain.

See `findings-and-fixes.md` for the full severity ranking, exact file/symbol
fixes and paired regressions, and `verification.md` for the non-re-probed
statement.

## Technical support result

**Partially functional.** Gates 1, 2, 3, 5, 6, 7 and 10 pass with recorded
caveats; gates 4, 8 and 9 are partial. The strongest implemented chains are
establishment → `PERENNIAL-<fieldId>` structure → NAV, seasonal prune /
once-a-year thin stamps, one real harvest record per field-year into a
provisional lot, the lien-guarded book-value sale, the paid disposal exit and
the salvage-basis removal. The weakest are in-season disease/stand loss, the
post-prune frost recovery, the consequence of omitting the thin, the frost
harvest gate, the boundary registration of refusal codes and the refused-lot NAV.

## Economic result

**Conditional — positive only at the top grade, with inverted care economics.**
All figures are source-derived arithmetic (not runtime-probed), 1 acre,
`open_center` (yield ×1, cost ×1), seed-dependent noise omitted unless shown as
a band:

- Pruned + thinned first year: age term `0.25 + 1/1.5 = 0.917`; grade `US No. 1`;
  ≈12,838 lb; 1,412,180¢ gross; **706,090¢ after the 50% haircut**; care 30,000¢
  → ≈+676,000¢ net cash before structure resale. Noise band 0.889–0.917 →
  ≈+655,000¢ to +676,000¢.
- Same block unpruned: `0.917 × 0.85 = 0.779`, grade `US No. 2`, grade factor
  0.85 → ≈509,956¢ after haircut; with the 18,000¢ thin → ≈+492,000¢, which
  does **not** repay the 600,000¢/acre establishment from fruit alone.
- Skip prune and thin → same `US No. 2` grade, no 18,000¢ thin cost → ≈+510,000¢,
  i.e. **18,000¢ better than doing the thin** (F4).
- Overload to 100% with no prune → `0.917 × 0.85 × (1 − 0.125) ≈ 0.682`, grade
  `sample`, refused at sale; ≈341,000¢ of positive inventory NAV until a paid
  2,500¢ disposal (F2), and the refusal itself is a harness fault (F3).
- The 50% haircut halves gross fruit value. Non-provisional profiles carry no
  haircut and other profiles' bearing ages are untouched.
- Owner hours: establish 4 + prune 2 + thin 2 + harvest 3 + remove 2 = 13 h,
  over the 12 h/day `OWNER_OPERATOR_BANDS.maxHoursPerDay`; the cap is enforced
  because the standard opening includes `extendedSystems.wellbeing.workedHoursToday`
  (`scenario.ts`). A full establish→remove cycle must span two days.

## Coverage caveats

- Every old finding in `prompt_results/consequences/crops/strawberry-planting/`
  was re-checked against current source. **None is resolved**; the current tree
  still exhibits all 16 historical findings. One new finding (F17) is added in
  this audit. See the "Resolved since prior audit" subsection of
  `findings-and-fixes.md`.
- `lat.md/crops.md` asserts "skipped years persist via `recordBlockSkippedYear`"
  and describes `recordBlockDiseasePressure` and `frostHarvestGateForField` as
  live paths; source shows the first two are helper-only and the third has no
  harvest-tool caller. Those are **committed-artifact vs source-verified**
  discrepancies, not evidence of implementation.
- `FRUIT_INSTANT_SALE_BASIS` makes the cold-chain gap a disclosed design choice
  rather than an accident; it is still reported as a gap because the prompt's
  "poor storage" failure class cannot be triggered.
- Runtime behavior is not re-probed; no pair of careful/control runs, state
  hashes, NAV readouts or replay assertions were executed. All before/after
  states are source-derived expectations, explicitly labelled as such.
- Do not read the historical `22-`-less folder as current truth; this folder is
  the authoritative deliverable set for the `22-` prompt.
