# Consequence audit — apple orchard (`apple` perennial block)

Scope: the `apple` entry of `PERENNIAL_PROFILES` and the managed block it creates on a field:
`PerennialBlockState` on the field, the NAV structure `PERENNIAL-<fieldId>`, paid prune/thin care,
the bearing-gated harvest, and the `FRUIT-<fieldId>-<year>` fruit lot through sale, refusal,
disposal and block removal. An orchard id is an engine block id, not a catalog `CROP_IDS` entry:
`apple` is absent from `src/farmbench/catalog/schemas.ts#CROP_IDS` (17 annual/flower ids) and is
rejected by every annual-crop path. No annual apple crop id or plant path was invented.

This is a fresh source-first audit. The target folder held no prior reports when the audit began;
reports elsewhere in the repository (`gameplay_ux_reports/consequences/crops/18-apple-orchard.md`,
`frontend_reports/17-perennial-orchard-vineyard-farmer/report.md`,
`future_plans/similar/crops/apples.md`) were read only as **historical** leads and none is treated
as current truth.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Opening scenario | canonical `standard` opening (`src/farmbench/engine/scenario.ts`): one field `F-001`, 40 acres, no perennial block, cash `10,000,000¢`, operating line `5,000,000¢` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days default; 730 days for removal/year-boundary claims; bearing claims need ≥ 1,095 days and are source-derived only |
| Realism variant | `realism_v1` where frost-pocket / microclimate seams matter |
| Runtime probing | **Not re-probed.** No dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or live provider was run. No probe authorization was exercised. There is no `runtime-probed` claim in this folder. |
| Repeat seeds | `2` and `3` are required by the contract but were not executed; all results are source-derived and seed variation is not claimed. |

## Evidence classes

- **source-verified** — code read in `src/farmbench/**` with its live caller chain.
- **committed-artifact** — shipped JSON/catalog/register values and generated reference docs.
- **runtime-probed** — none in this audit.
- **historical** — prior reports or plan prose, used only as leads.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The block lifecycle is real and tool-driven:
  `establish_perennial_block` posts establishment capital and a NAV structure,
  `prune_perennial_block`/`thin_perennial_fruit` post paid care with owner-hour caps,
  `harvest_perennial_block` enforces the four-year bearing gate and mints a value-bearing lot,
  `sell_perennial_fruit` settles the lot once, `remove_perennial_block` releases the structure at
  its worn resale basis, and the Night pass persists winter injury and structure wear. Gaps
  remain in reachability (no way to afford a 40-acre block from the opening cash), in the
  winter-injury clock (first qualifying night wins the year; a prune early in dormancy can
  re-lock injury for the whole following season), in the biennial/skipped history markers, in
  disease (no live writer), in chill hours (no consumer), and above all in the valuation gate:
  a post-harvest line can relabel a refused or low-grade fruit lot as grade `A` at a premium and
  `sell_perennial_fruit` then settles it.
- **Economic result: Not viable within the scored 365-day horizon; conditionally viable only over
  four or more years.** Apple bears from age 4 (`bearingAgeYears: 4`), so no apple harvest or sale
  can exist in a 365-day run, and even a 730-day run cannot reach bearing. On the 40-acre opening
  field establishment is `40 × 1,800,000 = 72,000,000¢` against `10,000,000¢` cash (plus a
  `5,000,000¢` line `establishBlock` never draws), so the block cannot even be established in
  the default scenario without a partial-acre path that does not exist. At bearing, one acre
  yields at most `20,000 lb × 45¢ = 900,000¢` gross against a `1,800,000¢` establishment cost
  before carrying care (`24,000¢/ac` prune, `32,000¢/ac` thin each year).

## Per-entity coverage matrix

Verdicts for the five entities the prompt requires: **Pass**, **Partial** (mechanic exists but a
required consequence is weak or missing), **Gap** (no live consequence), **N/A** (no such state).
Every row carries an explicit verdict for all eight dimensions; details are in the gate files.

| Entity | Care and bearing | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|---|
| Profile `apple` (`PERENNIAL_PROFILES.apple`, `isPerennialCropId`, `get_perennial_profiles`, absent from `CROP_IDS`) | Pass: 900 chill, dorms 350–70, thin 100–160, bearing 4, biennial 0.18, target 65, 1.8M/24k/32k, 20,000 lb at 45¢ | Partial: profile data is complete but `chillHours` has no consumer | Partial: bearing age is inclusive of the establishment year | Gap: profile never reaches another entity except through the block | Pass: profile is static source data | Pass: `get_perennial_profiles` publishes every field, `noMonetizationPath: true` for apple | N/A: profiles are not repaired | N/A | N/A |
| Block `PERENNIAL-<fieldId>` (`establishBlock`, `perennialBlockValueCents`, `establish_perennial_block`, structure at condition 100) | Pass: training system, initial load 65, empty history | Pass: cash −cost, structure +cost, block written | Partial: structure wears 0.5 condition per 30 days | Pass: structure is a NAV bucket; owner hours are shared | Pass: stamps, age, history, condition survive rollover | Pass: status/view disclose age, bearing, salvage | Pass: paid removal at resale basis | Partial: salvage at resale, forced NAV haircut 0.5 | Pass: one balanced posting; removal once |
| Care work `apple` (`pruneBlock`, `thinFruit`, `applyBlockWork`, `PERENNIAL_OWNER_HOURS`) | Pass: annual dormant prune, one in-window thin | Pass: persisted prune/thin stamps, paid ledger | Partial: missed prune ×0.85 persists; thin has no benefit when skipped | Pass: 2 owner hours from a 12-hour shared cap | Pass: season/year guards persist | Pass: `perennial:prune:`, `perennial:thin:` alerts with window and enabling tool | Pass: prune clears frost injury; thin resets load | N/A | Pass: one posting per action; duplicates rejected |
| Harvest `apple` (`harvestBlock`, `perennialBlockFactor`, `recordBlockYield`) | Pass: grade by quality, one real record per year | Pass: lot minted, history written, field harvest guard | Partial: biennial 0.18 term lags; no skipped marker until a later harvest | Partial: lot + history; disease never spreads | Pass: history ≤ 4 and `lastPerennialHarvestYearIndex` persist | Partial: harvest alert after day 160; no pre-breach window | Pass: a later bearing year can be harvested | Partial: grade thresholds 0.85/0.7; sample refused | Pass: `ALREADY_HARVESTED`, `DUPLICATE_LOT` guards |
| Fruit lot `FRUIT-<fieldId>-<year>` (`sellPerennialFruitLot`, `lienSaleGuard`, `removeBlock`) | Pass: book value from quality-adjusted grade | Pass: cash posted, lot consumed | Gap: no cold-chain or holding degradation | Partial: lien can pledge it; donation/processing bypass the lien | Pass: lot persists until sold/disposed | Partial: no lien badge in the block view; refusal only at sale | Pass: paid disposal 2,500¢ via donate/forced-sale/processing branches | **Gap: post-harvest grading launders refusal and upgrades grade; refused lots still count in NAV** | Pass: sale/disposal post once; second sale `NO_SUCH_LOT` |

## Coverage caveats

- No runtime path was executed. Every verdict is source-derived or committed-artifact.
- A 365-day run cannot reach apple bearing; 730 days cannot either. Bearing claims are derived
  from `age = yearIndex - establishedYearIndex + 1 >= bearingAgeYears` and are not probed.
- The `sell_perennial_fruit` provider schema was read from the generated
  `docs/reference/tools/field-work-19.json` (committed artifact): it advertises `lot_id`, not
  `lotId`; the validation schema expands the alias.
- UI-only surfaces (web client/desk) are out of scope except where a tool result feeds them.
- Severity uses Critical/High/Medium/Low: Critical = live harness fault, minted money or corrupt
  state; High = a required consequence is bypassable or silently missing on a live path;
  Medium = a consequence exists but is miscalibrated or partially observable; Low = disclosure
  or schema quality.
