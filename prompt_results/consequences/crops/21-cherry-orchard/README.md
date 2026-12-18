# Consequence audit — cherry orchard block (`cherry`)

## Scope

One `cherry` perennial block: the engine profile `PERENNIAL_PROFILES.cherry`, its optional
field record `FieldState.perennialBlock`, its NAV structure `PERENNIAL-<fieldId>`, the paid
care work (`prune`, `thin`), the bearing-gated harvest into `FRUIT-<fieldId>-<year>`, and its
sale/disposal/removal exits. `cherry` is **source-verified** as a block id in
`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (line 162) and **source-verified**
as absent from `src/farmbench/catalog/schemas.ts#CROP_IDS` (lines 44–62). No annual crop id,
planting operation or catalog quote for cherry was invented. Parcels, labour, bins, liens and
buyers are audited only as coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed | `1`; repeats `2` and `3` declared but **not executed** (runtime not re-probed) |
| Ruleset / run mode | audit mode `standard`; engine's sole ruleset is `realism_v1` |
| Opening scenario | canonical standard opening: field `F-001` ~40 ac (leased), cash 10,000,000¢, operating line 5,000,000¢ (`src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS`, `#OPERATING_LINE_CENTS`, lines 82–83) |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for bearing, carry-over and removal claims (source-derived only) |
| Realism variant | `realism_v1` where the weather/frost seam matters |
| Runtime | **Not re-probed.** No fixed-seed dispatcher probe was authorized. No tests, lint, typecheck, `lat check`, full checks or live providers were run. |

## Evidence classes

- **source-verified** — current `src/` definitions and callers (the primary evidence here).
- **committed-artifact** — `lat.md/` (non-test), root `README.md`, `CHANGELOG.md` and reference data.
- **runtime-probed** — none in this audit.
- **historical** — prior `prompt_results/consequences/crops/cherry-orchard/` reports, leads only.

A helper, constant, profile field, notice or advisory projection without a live caller is not
counted as an implemented consequence.

## Profile facts verified (not invented)

`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.cherry` (lines 162–177): label
`Cherry orchard`, `chillHours 1000`, dormant `355–65` (wrap), thinning `105–165`, bearing age
`5`, `biennialStrength 0.1`, `targetCropLoadPct 68`, establishment `2,000,000¢/ac`, prune
`26,000¢/ac`, thin `28,000¢/ac`, `10,000 lb/ac` at `90¢/lb`. Structure id from
`#blockStructureId` (line 274) is `PERENNIAL-<fieldId>`; lot id from `#harvestBlock` (line 1000)
is `FRUIT-<fieldId>-<year>`.

## Overall verdict

**Partially functional** (technical support), with the economic result reported separately.

### Technical support — Partially functional

Live and source-verified: establishment writes the field block and the `PERENNIAL-<fieldId>`
structure and posts one balanced `equipment`/`cash` entry; prune and thin are windowed, annual,
paid, once-per-season/year and owner-hour-capped; `perennialBlockFactor` applies juvenile age,
missed-prune ×0.85, overload, persisted frost injury, disease-health and biennial ×0.9 under a
0.6–1.2 clamp with integer settlement; `harvestBlock` is bearing-gated and creates one fruit lot
with a real yield record; `sellPerennialFruitLot` settles book value with grade, instant-sale
basis and lien guards; `disposePerennialFruitLot` is the single paid 2,500¢ refusal exit;
`removeBlock` releases the structure at its worn resale basis with a lien guard; status, profiles,
block view and alerts disclose windows, ids, severity, enabling tools and the horizon warning.
The cherry profile honestly reports `noMonetizationPath` (profiles tool) and
`paybackBeyondHorizon` (status tool).

Material gaps: disease pressure has no live nonzero writer; the block-aware frost-harvest gate
is helper-only; skipped-bearing-year history is not written at the year boundary; a later milder
frost can lower persisted injury without a paid prune; skipping thinning is inert because load
starts at target; `chillHours` is unconsumed; fruit lots have no cold-chain seam; there is no
stand-death state; donation and value-added-processing disposal lack the lien guard that forced
sale already has; the status tool omits an explicit `noMonetizationPath` flag.

### Economic result — Not functional inside the audited horizons

A cherry block bears at age 5 (`clock.yearIndex − establishedYearIndex + 1 ≥ 5`), so the first
harvest is year index `establishedYearIndex + 4` (day ≥ 1,461+), outside both 365-day and
730-day runs. Establishment also uses the whole field's acres: 40 ac × 2,000,000¢ = 80,000,000¢
(73,600,000¢ with `spur_pruned`) against 10,000,000¢ cash plus a 5,000,000¢ operating line; the
smallest parcel is 35 ac (70,000,000¢ minimum). The disclosure is honest (no fake harvest, no
caller yield override), but cherry is a multi-year asset, not an in-benchmark-year option. This is
a documented product limitation (`CHANGELOG.md` line 185: perennial bearing horizon is a product
decision "documented rather than implemented"), reported as an economic finding, not a runtime
defect.

## Coverage caveats

- All non-test top-level `lat.md/` Markdown was reviewed (implementation map `tool-catalog.md`,
  `tool-plumbing.md`, `tools.md` read in full; `crops.md`, `design-decisions.md`, `invariants.md`,
  `scoring.md`, `finance-night.md`, `weather.md`, `tool-domains.md`, `web-client.md` and others
  read in full or by targeted section), plus root `README.md` and `CHANGELOG.md`.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded as evidence.
- Seeds 2/3 and 730-day runs were not executed. The only seed-dependent term at bearing is the
  0.97–1.0 noise band in `perennialBlockFactor`; it cannot lift a missed-prune year above the
  0.85 US No. 1 grade threshold nor push a full-care year below it.
- Multi-year bearing, removal and successor-pressure chains are source-derived from current code,
  not executed.
- The prior `prompt_results/consequences/crops/cherry-orchard/` report was read as a historical
  lead only. Its current disposition is recorded in `findings-and-fixes.md` under
  "Resolved since prior audit".
