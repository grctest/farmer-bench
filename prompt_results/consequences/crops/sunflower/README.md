# Consequence audit — sunflower

Re-verified against the current checkout on the audit date. Static, source-first audit of the `sunflower` crop chain for
`prompts/consequences/crops/07-sunflower.md`. Re-derived from the current
checkout on `prompts/consequences/crops/07-sunflower.md` + current source.
No runtime probe was executed (see verification.md).

## Run identity

Default audit identity for every evidence item:

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `standard` |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 days for year-boundary claims; `realism_v1` for pollination/head-rot weather seams) |

Repetition at seeds `2` and `3` and the 730-day / `realism_v1` runs are
**source-derived only** in this pass; no fixed-seed dispatcher was run, so no
seed-specific outcome is claimed.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| **source-verified** | Read directly in current `src/` (and catalog JSON) with a live caller chain. |
| **committed-artifact** | Published in a committed catalog/doc artifact (e.g. `sunflower.json`, `grain-handling.json`, `lat.md`) and consumed by source. |
| **runtime-probed** | A fixed-seed public-dispatcher probe was executed. **None in this pass** — the prompt requires explicit operator authorization, which was not supplied. |
| **historical** | Prior audit/prompt text only; not treated as current proof. |

All material claims below are **source-verified** unless marked otherwise.
Source-derived arithmetic can prove a unit or window gap; it cannot prove a
dispatcher path succeeds at runtime.

## Overall verdict

**Partially functional** (technical support), with the economic result
**unverified at runtime** (source-derived only).

- **Technical support: Partially functional.** The headline mechanisms are
  implemented and have live callers: pound-denominated harvest, oilseed
  storage/spoilage, self-heating gate, `fs25_boosted` pollination sensitivity,
  Sclerotinia settlement and timing grade, bird-exposure and shatter loss,
  scheduling/observation alerts, storage/drying, oil-crush and IP-oil buyer
  paths. Gaps are concentrated in the **state-honesty and coverage seams**:
  harvest pollination is recomputed from harvest-day apiary/weather rather than
  the persisted flowering-period record; pollination is applied twice (yield
  growth + harvest price); sunflower has no unharvested carry-over marker, no
  population replant trigger, no hard harvest-window gate, and the shared
  Sclerotinia host group does not feed the in-season `infectionPressure`
  inoculum; `assertLotSaleable`'s severe-moisture gate is bushel-only.
- **Economic result: source-derived only.** The 2,200 lb/ac × 25¢/lb ceiling
  (`$550/ac`) is settled in pounds with a 30 lb/bu equivalent only used for
  capacity/drying/dockage conversions, so no bushel mispricing was found in
  the source paths. No realised NAV, loss or settlement value was re-probed.

## Gate summary

| Gate | Verdict | Headline evidence |
|---|---|---|
| 1 Triggerable and reachable | Partially functional | Plant/harvest/spray/store/hive/Night paths reach every omission; sunflower is missing a replant trigger. |
| 2 Immediate and stateful | Fully functional | Stand/GDD, quality, infection pressure, lot grade/moisture, bin state all persisted. |
| 3 Progressive and bounded | Fully functional | Frost, heat, bird (≤30%), shatter, moisture shrink, storage ageing, silo heating are clamped and monotone. |
| 4 Propagating | Partially functional | Sclerotinia host group reaches rotation/management quality but not in-season inoculum; hives farm-wide; bins/shared. |
| 5 Persistent | Partially functional | Stand, seedbank, pressure, lot condition survive year end; sunflower lacks an unharvested carry-over marker. |
| 6 Observable and actionable | Partially functional | Frost, head-rot, bird, pollination, silo-heating alerts exist with enabling tools; no sunflower harvest-deadline alert; late planting only warns at call time / finance deadline list. |
| 7 Recoverable at real cost | Partially functional | Replant (failed stand), spray, dry/aerate, dispose exist and are charged once; no population replant recommendation for sunflower. |
| 8 Valued and refused correctly | Partially functional | Pound truth consistent through spot/direct/crush/IP; direct/other `assertLotSaleable` callers skip the lb severe-moisture gate; harvest pollination can be retrofitted. |
| 9 Settled and durable | Fully functional | Lot value, ledger post, NAV, invariants, harvest-summary idempotency, stand-clear replay guard. |
| 10 Repeatable and economical | Partially functional | Second season rotation uses shared host group; missing unharvested marker; no harness fault found in source. |

## Cross-cutting unit and pollination verification

- **Pounds (not bushels).** `src/farmbench/catalog/data/crops/sunflower.json`
  declares `yield_ceiling: 2200 lb/ac` and `base_price: 25 cents/lb`.
  `stand.yieldUnit` is derived from `yield_ceiling.unit.split('/')[0]`
  (`src/farmbench/engine/crop-completion.ts:1153`), so harvest minting
  `harvestToInventory` writes a `unit: 'lb'` lot. `marketPriceUnit` publishes
  `sunflower: 'lb'` (`src/farmbench/engine/markets.ts:319`), and
  `settledLotPriceCents` prices `quantity` × cents/lb. Bushels appear only as a
  derived capacity/drying/dockage equivalent through
  `oilseedLbPerBushel('sunflower') = 30` (midpoint of the 28–32 lb/bu catalog
  band, `src/farmbench/engine/crop-quality.ts:2793`).
- **`fs25_boosted` pollination.** `POLLINATION_EFFECT_SENSITIVITY.fs25_boosted = 0.5`
  and `CROP_POLLINATION.sunflower = [0.5, 0.5]`
  (`src/farmbench/engine/pollination-crops.ts`). `pollinationFactor` is a real
  formula `1 + 0.15·0.5·(2·coverage·forage − 1)` clamped to `[0.925, 1.075]`
  (`src/farmbench/engine/bees.ts:747`), called by `canonicalPollinationFactor`
  from both the flowering tick (`agronomy.ts:1434`) and harvest completion
  (`crop-completion-harvest.ts:1408`). Both callers are live.
- **Shared Sclerotinia.** `ROTATION_PATHOGEN_HOST_GROUPS` maps `sunflower`,
  `dry_bean`, `canola`, `sunflower_flowers`, `cut_flowers` to `sclerotinia`
  (`crop-quality.ts:1761`), `ROTATION_INTERVAL_YEARS.sunflower = 2`
  (`crop-quality.ts:1783`), and `PEST_PROFILES.dry_bean_sclerotinia.cropIds`
  includes `sunflower` (`pests.ts:493`). See Gate 4 for the in-season gap.
- **Damp oilseed self-heats.** `grain-handling.json` sunflower profile is
  `handling_class: 'oilseed'`, safe storage 8–10%, severe 15%, test weight
  28–32 lb/bu; `siloHeatingRisk` has a lower oilseed gate (15% / 15 °C / 12 h)
  and the Night pass prices `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002`.

## Coverage caveats

- No fixed-seed dispatcher, test, lint, typecheck, `lat check` or provider was
  run; this is a static audit.
- Prior `prompt_results/` were treated as historical only. `findings-and-fixes.md`
  carries a "Resolved since prior audit" subsection.
- Thresholds in the catalog and `grain-handling.json` are provenance-marked
  `estimate`/`low` confidence (or `fs25_reference`); magnitudes are provisional
  and labelled as estimates where quoted.
- `prior/` and `probes/` were not present in this folder and were not touched.

## Per-crop coverage matrix

Catalog ids are crop ids. Field id, `field.cropStand.cropId` and lot
`productId`/`cropId` are recorded separately: the field is `field.id`; the
stand is `field.cropStand.cropId`; an inventory lot is
`lot.productId` (the sale path's `lot.cropId` is not a persisted field). For
sunflower all three carry `sunflower` end to end.

| Crop / current id | Identity and catalog flags (source-verified) | Neglect / failure focus | Coupling and comparison | Verdict columns covered |
|---|---|---|---|---|
| Sunflower `sunflower` | GDD 6.7/38/1200, no vernalization; plant May 1–Jun 15 (opt May 10–30), harvest Oct 1–Nov 10; 2,200 lb/ac ceiling, 25¢/lb; 22,000 seeds/ac, 0.9 stand; N reference 50 lb/ac; flags `row_crop`, `stubble_crop`, `pollination_dependent` (`fs25_boosted`), `storage_sensitive`; water peak seed fill; rotation interval 2 | out-of-window planting then frost; no harvest; head rot/bird damage/shatter; no hives; damp self-heating bin | shared Sclerotinia with `dry_bean`; hired hive; crude oil buyer (`oil_crush`); IP `sunflower_oil`; header scope | immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement — each traced in Gates 1–10 |
| Dry bean `dry_bean` | `grain` handling, 60 lb/bu, no Sclerotinia host flag of its own but in `sclerotinia` group; `nitrogen_credit_lb_ac`; shares `dry_bean_sclerotinia` | preceding dry bean raises Sclerotinia pressure on sunflower (rotation group only in-season — F6) | `#sclerotiniaDiseasePressure`, `#rotationPathogenPressure` | same host group at rotation; in-season gap reported |
| Field corn `corn` | `grain`, 56 lb/bu test weight; `corn_early` aliases to `corn` | header/unit comparison: sunflower settled in lb, never 56 lb/bu | `#headerMismatchOutcome`, `#grainHandlingCropIdFor`, `#oilseedLbPerBushel` | sunflower lot unit `lb`; corn lot unit `bu`; no shared conversion |

No matrix row is marked complete without an explicit verdict in all eight
categories. The verdicts below are source-verified; `✓` = fully functional,
`~` = partially functional, and the referenced finding names the gap.

| Crop row | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| `sunflower` | ✓ (stand GDD/quality, lot grade/moisture in lb) | ✓ (frost, heat, bird, shatter, self-heating clamped) | ~ (shared host group rotation; in-season inoculum gap F6) | ~ (stand/seedbank/lots persist; unharvested marker gap F3) | ~ (alerts resolve; no harvest-deadline alert F5, spray-window pressure F10) | ~ (failed-stand replant/spray/dry/dispose; no population replant trigger F4) | ~ (pound truth everywhere; direct/specialty severe-moisture gate gap F7; harvest pollination retrofit F1) | ✓ (once-only ledger, NAV, invariants) |
| `dry_bean` | ✓ (rotation/fitness + shared pathogen) | ✓ (rotation interval 3, host group) | ~ (management quality only in-season — F6) | ✓ (fieldHistory persists) | ~ (shared pathogen note, head-rot alert) | ✓ (spray/dry/rotate) | ✓ (bushel truth, separate crop) | ✓ |
| `corn` | n/a (comparison row) | n/a | n/a | n/a | n/a | n/a | ✓ (sunflower settled in lb, never corn's 56 lb/bu profile) | ✓ |
