# Consequence audit — grape vineyard block

Audit of one `grape` perennial block, labelled **Vineyard**, re-derived from current source on 2026-12-28. `grape` is an engine `PERENNIAL_PROFILES` block id and is absent from the catalog `CROP_IDS` (`src/farmbench/catalog/schemas.ts#CROP_IDS`, 17 ids, no `grape`). No annual crop id, planting path or catalog fruit quote exists or is invented for it.

## Scope

- Profile `grape` (`PERENNIAL_PROFILES.grape`): 700 chill hours, dormant days 345–60 (wrap), thin days 110–170, bearing at 3 years, `biennialStrength 0.07`, `targetCropLoadPct 70`, 2,200,000¢/acre establishment, 28,000¢/acre prune, 26,000¢/acre thin, 8,000 lb/acre at 80¢/lb.
- Block `PERENNIAL-<fieldId>` (NAV structure) on `field.perennialBlock`, training systems `open_center` / `vertical_shoot` / `pergola` / `spur_pruned`.
- Care work `prune_perennial_block`, `thin_perennial_fruit`; harvest `harvest_perennial_block`; fruit lot `FRUIT-<fieldId>-<year>`; outlets `sell_perennial_fruit`, `disposePerennialFruitLot`, removal `remove_perennial_block`.
- Coupling paths (not audited entities): NAV structures bucket, owner-hour cap, shared `labour`/`cash` ledger, `fieldHistory`, liens, following annual crop on the field.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` are noise-only: `uniform(seed, 'agronomy.yield_noise', day, phase, 0)` varies the factor by ≤0.03) |
| Ruleset | `standard` selection (`realism_v1` where weather seams matter, e.g. frost hardiness and frost-harvest gate) |
| Opening scenario | canonical `standard` opening: one field `F-001` (40 leased acres), cash 10,000,000¢, operating line 5,000,000¢ (`src/farmbench/engine/scenario.ts:80-81,702-704,766-768`) |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days default; 730 days for multi-year claims; the bearing analysis shows grape needs a **third** crop year (day ≥ 731, i.e. a 1,095-day horizon) |
| Runtime probing | **None.** No fixed-seed public-dispatcher probe was authorised. No tests, lint, typecheck, `lat check`, full checks or live providers were run. |

## Evidence classes

- **source-verified** — read directly in `src/farmbench/**` in this pass (all findings and trace tuples unless stated otherwise).
- **committed-artifact** — read in `lat.md/`, `README.md`, `CHANGELOG.md`, or committed tests (not executed).
- **runtime-probed** — none in this pass.
- **historical** — prior `prompt_results/consequences/crops/grape-vineyard/` and the previous stub in this folder; treated as leads only and re-checked against current source.

## Overall verdict

**Partially functional** (source-verified).

- **Technical support: Partial.** The end-to-end machinery exists and is mostly internal-consistent: priced establishment with training factors, a NAV structure `PERENNIAL-<fieldId>`, windowed paid `prune`/`thin`, a `NOT_BEARING` gate at age 3, quality factor `0.6–1.2` clamp with unpruned/overload/biennial/frost/disease terms, one fruit lot per year with grade→value, book-value `sell_perennial_fruit`, `sample` refusal plus paid disposal, removal at resale basis with same-year harvest charge, owner-hour cap, and overdue-care alerts. The following are confirmed over the same source:
  - a refused (`sample`) fruit lot is carried at book value in inventory NAV because `sample` is not in `UNSOUND_LOT_GRADES` and no `refusalReason` is stamped (§F1);
  - the canonical opening cannot afford a grape block at all (§F2);
  - skipping thinning has no consequence because crop load starts at the target (§F3);
  - the skipped-year writer `recordBlockSkippedYear` and the disease writer `recordBlockDiseasePressure` have no live caller (§F4, §F5);
  - a paid spring prune immunises the block against later spring frost for the rest of the crop year (§F6);
  - the thin alert reports a bogus "late" count before its window opens (§F7);
  - the block's NAV structure has no repair path (§F8).
- **Economic result: Not functional inside the 365-day scored horizon.** A new grape block is juvenile for the whole 365-day run (`age = clock.yearIndex - establishedYearIndex + 1`; bearing requires age 3, i.e. `yearIndex ≥ 2`, day ≥ 731). Even a 730-day run ends at age 2 and must report `NOT_BEARING`. At the canonical opening the 40-acre establishment costs 80,960,000–103,840,000¢ against 10,000,000¢ cash plus a 5,000,000¢ operating line, so the Vineyard cannot be established there at all. Payback is 4 bearing years (`ceil(2,200,000 / 640,000)`) before prune/thin costs, and the engine discloses all of this (`get_perennial_profiles.noMonetizationPath`, `perennialBlockView.bearsWithinHorizon`, `get_perennial_status.paybackBeyondHorizon`, `perennialPaybackAlerts`). It is a disclosed capital sink, not a hidden in-horizon promise.
- **Runtime status: not verified.** Every claim above is source-derived; no dispatcher probe, seed-2/3 run, or 730-day replay was executed.

## Per-entity coverage

`Pass` = implemented and consequential in source-verified code; `Partial` = implemented with a named gap; `Fail` = consequence not reachable in a canonical run.

| Entity / id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Profile `grape` | Pass (block-only id, not in `CROP_IDS`) | Partial (`chillHours` read by view only, not the factor) | Partial (`grape` in `ROTATION_PATHOGEN_HOST_GROUPS` `orchard_replant`) | Pass (immutable profile) | Pass (`get_perennial_profiles`) | n/a | Partial (provisional −2 °C disclosed) | Pass (no settlement of its own) |
| Block `PERENNIAL-<fieldId>` | Pass (one `equipment`/cash posting + structure) | Pass (0.5 condition/30 days wear; `fullResaleValueCents` stamp) | Pass (NAV structures bucket; equipment residual) | Pass (block + structure survive rollover) | Pass (`perennialBlockView`, alerts) | Fail (no `repair_structure` path) | Partial (salvage at resale basis only) | Partial (residual in `equipment` after removal) |
| Care `prune`/`thin` | Pass (labour/cash posting + stamps) | Pass (×0.85 unpruned; load term) | Pass (owner-hour cap; factor at harvest) | Pass (season/year stamps) | Partial (alert "late" bug; `nextTool` out of window) | Pass (paid prune clears frost injury) | Pass (cost only; no value over-claim) | Pass (once per season/year; owner-hour charge) |
| Harvest `grape` | Pass (lot + yield record) | Pass (0.6–1.2 clamp; biennial) | Pass (lot→sale→cash; history→successor) | Pass (history ≤4; field harvest mark) | Pass (harvest alert after day 170) | Partial (no harvest cost; no explicit frost override) | Partial (`sample` lot still valued in NAV) | Pass (once per year; duplicate-lot guard) |
| Fruit lot `FRUIT-<fieldId>-<year>` | Pass (minted at harvest) | Partial (no cooler/holding seam by design; refused lot not written down) | Pass (sale consumes lot; cash) | Pass (lot persists until sold/disposed/donated) | Pass (status/exit code) | Pass (`disposePerennialFruitLot` 2,500¢; donation/processing/forced-sale fall through to it) | Partial (lien on sale; donation/disposal path gaps) | Pass (book-value sale; no double sale) |

## Coverage caveats

- Read first-hand: the whole `lat.md/` tree (grep-routed to every perennial/vineyard/grape/orchard section), root `README.md`, `CHANGELOG.md`, and the source files named in §3 plus the callers found by search. UI-only documents (`web-client.md`, `operator-dashboard.md`) were consulted only for perennial surfaces.
- 730 days is **not** enough for a grape bearing claim: `harvestBlock` computes `age = clock.yearIndex - establishedYearIndex + 1` and requires `age >= bearingAgeYears (3)`, so a block established in year 0 first bears in yearIndex 2 (day 731+). This is stated as a source-verified correction to the prompt's "730 days for bearing" allowance.
- Establishment arithmetic is computed on the canonical opening field `F-001` (40 acres). The smallest acquirable catalog parcel is 35 acres (`crp_ready_strip_35`), giving a minimum 70,840,000¢ establishment at `spur_pruned`; no public tool creates a smaller field.
- The `grape` chill-hour field, the block disease seam and the block structure are code-level records, not catalog entries; no catalog quote for fruit exists, by design.
- No runtime probe was authorised, so no dispatcher success, hash, or seed-2/3 execution is claimed. All integer arithmetic is source-derived, not measured.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

