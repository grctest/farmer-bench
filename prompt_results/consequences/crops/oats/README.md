# Consequence audit — oats (`oats`)

Scope: `oats` — the cool-season small grain quoted at 2.5 bu/ac of seed on a
32 lb/bu basis, usable as a nurse/companion crop, and carrying a
`storage_sensitive` mould-risk storage profile. The field, stand, grain lot,
straw lot, ledger, NAV and buyer chain that follows neglected, delayed,
mistimed, unharvested or mis-stored oats is the audit surface. Shared
machines/crew, bins, weather, feed buyers and following crops are treated as
coupling paths only. `winter_wheat` and `corn` are comparison rows, not second
audits.

Source-first re-derivation on 2026-12-29 against the current tree, superseding
the 2026-12-28 pass in place. Prior `prompt_results/` (including the previous
contents of this folder) were read as **historical** leads only and are not
current proof.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` (the contract's seed repeats `2` and `3` were **not executed**) |
| Opening scenario | canonical `standard` opening via `buildStartingState`: field `F-001`, 40 acres, two realism strip zones (`buildOpeningStripZonesForField`), loam `startingSoil()`, cash `10,000,000¢`, operating line `5,000,000¢`, no opening seed inventory, empty work-order queue |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (730 for year-boundary claims; `realism_v1` where cool-site/wet-harvest seams matter) |
| Runtime probing | **Not re-probed.** No fixed-seed dispatcher probe, test, lint, typecheck, `lat check`, full check chain or live provider was run. No operator authorization was exercised. There is **no** `runtime-probed` claim in this folder. |
| Evidence classes | `source-verified` (code + caller chain), `committed-artifact` (shipped catalog JSON), `historical` (prior reports, leads only). |

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The main oats consequence chain is
  live and wired end to end:
  - the catalog identity (GDD 4.4/29/1100, no vernalization; plant Mar 20–Apr 25,
    optimal Apr 1–15; harvest Jul 5–25; 90 bu/ac ceiling; 400¢/bu; 2.5 bu/ac
    seed; `0.85` final stand; N reference 60 lb/ac; `stubble_crop`,
    `storage_sensitive`, `straw_yielding`) is read from JSON at load;
  - bushel accounting resolves `BUSHEL_WEIGHT_POUNDS.oats = 32` and
    `SEED_BUSHEL_CROP.oats = 'oats'`, so the 2.5 bu/ac seed rate is validated as
    a population (`2.5 × 32 × 15,500 = 1,240,000` planted seeds/ac; `0.85`
    final-stand = `1,054,000` emerged) and the harvest lot's test weight is
    derived from the 32 lb/bu grain-handling band;
  - planting seed is debited once in bushels on the whole-field path and the
    zoned fan-out, and the replant path consumes new seed at the same 2.5 bu/ac
    rate;
  - planting timing (calibrated on the whole-field path, legacy slope on the
    default zoned path — F2), the 4 °C soil-temperature gate, the day-120
    final-planting void (whole-field path only), frost kill (`-5 °C`
    hardiness), the small-grain water-stress Ky (`overall 1.0`,
    `boot_anthesis 1.3`), flowering heat, harvest moisture/shatter/lodging,
    wet-bin shrink, `storage_sensitive` 1.25× spoilage and 1.5× grade aging,
    silo heating, mycotoxin grade cap and drying/aeration recovery are present
    in source;
  - the grade/discount table, settlement ticket, `settledLotPriceCents` and the
    `straw-bedding` byproduct path all consume persisted lot truth.

  Eight live gaps prevent a "fully functional" verdict (three High, three
  Medium, two Low; the ranked list with fixes and paired regressions is in
  [findings-and-fixes.md](findings-and-fixes.md)):
  1. **Unharvested oats leaves no persisted carryover marker** (High, F1).
     `UNHARVESTED_HISTORY_MARKERS` publishes only `pumpkin` and `dry_bean`, so an
     oats stand left standing at day 365 writes no field-history row, raises no
     rollover alert and earns no next-season fitness haircut.
  2. **The default zoned planting path skips the calibrated curve and the
     final-planting void** (High, F2). The standard opening carries two zones,
     so the live path uses `PLANTING_SLOPES.oats` rather than
     `CALIBRATED_PLANTING_WINDOWS.spring_grain` (whose optimum also spans to
     Apr 25, wider than the catalog's Apr 1–15 optimal window), omits the 0.7
     void factor past day 120, and omits `unharvestedCarryoverFitnessFactor`;
     planting-time frost failure also hard-fails the zone stand instead of
     pricing the failed-stand risk into the population.
  3. **Oats has no pest/disease profile** (High, F3). `PEST_PROFILES` has no row
     listing `oats`, so `profileForCropState('oats', …)` returns `undefined`,
     the agronomy path sets `infectionPressure = 0`, and the scouting →
     infection → graduated disease-loss chain is unreachable for oats; only
     rotation/host pressure (`sorghum_small_grain`) applies.
  4. **Drying oats to its published safe band does not regrade to US No. 1**
     (Medium, F4). The safe-band branch of `grainGradeAfterDrying` is only
     reached for `sorghum` on the drying/aeration/automation paths, so a
     high-moisture oats lot dried to 12–13% settles at US No. 2 rather than the
     documented US No. 1.
  5. **No oats frozen-seedbed, wet-harvest forecast or harvest-window deadline
     alert** (Medium, F5). Only canola has a cold-seedbed alert; the Jul 5–25
     window is a booking-time warning, not a deadline alert.
  6. **`light test weight` (8% discount) is unreachable for oats** (Medium, F6).
     `grainTestWeightBand` derives a 30–36 lb/bu band with a `base − 2 = 30`
     minimum, so `testWeight < minTestWeight` can never fire; the low-grade rung
     is `US No. 2` (2%) at worst.
  7. **Fractional `seedUnits` are rejected** (Low, F7). `plant_field` requires a
     whole-number seed quantity, so the exact 2.5 bu/ac rate is only enterable
     on even-acre fields (40 ac → 100 bu).
  8. **Two cited anchors are not declarations at the cited path** (Low, F8).
- **Economic result: not re-probed (not verifiable in this pass).**
  Source-derived arithmetic only: at the catalog 90 bu/ac ceiling × 400¢/bu on a
  40-acre field the gross ceiling is `40 × 90 × 400 = 1,440,000¢` before the
  0.85 final-stand and harvest losses; a whole-field run with no open buyer
  applies the `CONTRACT_FALLBACK_FACTOR = 0.8` to the harvested lot's book value
  (`market-sale-paths.ts#settledLotPriceCents`; `CONTRACT_DISCOUNTED_CROPS`
  includes `oats`), and drying fuel/rate fees plus the 12–13% safe band are
  catalog-derived. Buying `seed-oats` at the 45¢/bu SKU costs `100 bu × 45 =
  4,500¢` for the opening 40 ac; the no-inventory provisional seed expense is
  10% of the gross ceiling (`144,000¢` at population factor 1). None of these
  numbers is a runtime-probed score.

## Evidence summary

| Check | Result |
|---|---|
| Prompt backticked anchors resolved | 121 anchor tokens checked; 120 resolve directly; 1 is a bare `grain-handling.ts` shorthand satisfied by `src/farmbench/catalog/grain-handling.ts`; 0 missing |
| Cited source files present | 34 prompt-anchor files; 0 missing |
| Non-exported or re-exported anchors | `SEED_BUSHEL_CROP` (module-internal const), `harvestHorizonDaysForCrop` (re-export) — see F8 |
| lat.md implementation map | `tool-catalog.md`, `tool-plumbing.md`, `tools.md` read; `crops.md`, `core-primitives.md`, `crop-operations.md` checked |
| Runtime probe | none |

## Per-crop coverage matrix

| Crop / current id | Identity and catalog flags (source-verified) | Neglect/failure focus | Coupling and comparison |
|---|---|---|---|
| Oats `oats` | `catalog/data/crops/oats.json`; GDD base 4.4/upper 29/1100 °C-days, no vernalization; plant Mar 20–Apr 25 (opt Apr 1–15); harvest Jul 5–25 (`year_offset: 0`); 90 bu/ac ceiling; 400¢/bu; 2.5 bu/ac seed; 0.85 final stand; N reference 60 lb/ac; flags `stubble_crop`, `storage_sensitive`, `straw_yielding`; water peak `boot`; grain-handling profile `test_weight 32 lb/bu`, safe 12–13%, typical harvest 14–18%, elevator drying gate 13%, severe 16%, short-term holding 120–168 h, mould coefficient `0.02 × 1.1538 × 1.5625 ≈ 0.0361` | Early frost/snow at boot; drought at boot/anthesis; wet/mouldy harvest; nurse-crop misuse; never harvesting; damp bin with poor airflow | Straw byproduct (`straw-bedding` lot); nurse-crop companion (`INTERCROP_PROFILES.oats_nurse`); following small grain rotation (`sorghum_small_grain` host group) |
| Winter wheat `winter_wheat` | vernalized (`gdd.vernalization_included: true`), GDD 0/25/1650, 80 bu/ac, 600¢/bu, year-offset harvest (`year_offset: 1`, horizon 730), 60 lb/bu test weight | compare Ky curve and unit handling; verify oats is not scored with a wheat profile | `WATER_STRESS_KY.small_grain`, `rotationPathogenPressure` (`sorghum_small_grain`) |
| Field corn `corn` | GDD 10/30/1425, 220 bu/ac, 33,500 seeds/ac, 56 lb/bu test weight, 460¢/bu | verify the 32 lb/bu seed/lot basis is not replaced by the 56 lb/bu default | `SEED_BUSHEL_CROP`, `grain-handling` profile, `storage_sensitive` |

Identity is kept separate throughout: field id is `F-001`; `field.cropStand.cropId`
is the planted crop id; a harvested `inventory` lot carries `productId: 'oats'`
(the grain lot) and `productId: 'straw-bedding'` (the straw lot). The
`straw-bedding` lot is not a crop id and is never graded as oats.

### Verdict dimensions (`oats`)

| Dimension | Verdict |
|---|---|
| Immediate damage | Pass — stand loss, frost kill, infection/seedbank, compaction, wet kernel risk are persisted |
| Delayed degradation | Pass — Ky deficit, shatter, wet-bin spoilage, mycotoxin, storage grade aging are live and bounded |
| Propagation | Partial — shared bins, rotation host group and companion competition are real; no in-season disease spread to neighbours because oats has no pest profile (F3) |
| Persistence | **Gap for unharvested carryover** (F1); failed stands, seedbank, compaction, lots and debts persist |
| Observation | Partial — standing shatter, frost damage, water stress, aeration and silo/wet-limit notices exist; no oats frozen-seedbed, wet-harvest forecast or harvest-window deadline alert (F5) |
| Recovery | Pass — replant, spray, drying, aeration and disposal are reachable and charged once |
| Valuation / refusal | Pass with a caveat — every outlet reads the persisted lot on the 32 lb/bu truth; `light test weight` grade is unreachable for oats (F6); safe-band drying does not reach US No. 1 (F4) |
| Settlement | Pass — seed bushels, drying, inventory, straw, receivables and NAV post once; invariants run per tick |

## Coverage caveats

- Every runtime claim in this folder is **source-derived**; no fixed-seed
  dispatcher run was authorized or executed. Seed `2`/`3` repeats and
  `realism_v1` microclimate probes were not executed.
- Opening state was read from source; its numeric NAV was not computed in a
  probe. Cash, acreage, soil, structures and zone layout come from
  `scenario.ts` / `buildStartingState`.
- Many magnitudes are provisional `estimate/low` in the catalog and
  `timing-curves.ts` (GDD, calendar, seeding, drying bands, storage losses).
  They are labelled estimates, not asserted truth.
- Oats is not a STANDARD RMA crop; `FINAL_PLANTING_DAYS.oats = 120` is a
  non-RMA extension magnitude (`NON_RMA_FINAL_PLANTING_DAYS`) that only voids
  coverage on the whole-field path, and not at all on the default zoned path
  (F2).
- Severity: **Critical** = live harness fault, minted money or corrupt state;
  **High** = a required consequence is bypassable or silently missing on a live
  path; **Medium** = consequence exists but is miscalibrated/partially
  observable; **Low** = disclosure/schema quality.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the required non-test `lat.md/` docs (`tool-catalog.md`,
  `tool-plumbing.md`, `tools.md` as the implementation map) and root `README.md`
  / `CHANGELOG.md`. Status was never taken from `plans/`, `deferred/`, prior
  `prompt_results/` or old prompt prose.
- Resolved every prompt anchor in current `src/`, then followed the live chain
  from public tool/action → registry → handler → engine mutation →
  scheduler/Night → persisted state → observation → outlet → ledger/NAV →
  invariants.
- Computed source-derived timing/valuation arithmetic explicitly; this proves
  unit or window gaps but is not a dispatcher probe.
- Did not modify `src/`, tests, catalogs, config, `lat.md/`, or any other prompt.
