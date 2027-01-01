# Consequence audit — swine

Static, source-first consequence audit for `prompts/consequences/animals/07-swine.md`.
Re-derived from the current tree on **2026-12-29**; no prior plan prose or historical report was
treated as truth. Every prior report file in this folder was overwritten in place.

## 1. Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3` — source-derived, not executed) |
| Ruleset | `standard` (`realism_v1` only where its extra seams matter) |
| Observability | `full` |
| Livestock detail | `herd` (default; per-head SEIR/individual seams noted where relevant) |
| Opening scenario | default standard opening (starter `MF-START-SWINE` facility + apiary) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | `365` days; `730` days for persistent herd / carcass / disease state |
| Runtime probe | **not executed** (no operator authorization; default is no re-probe) |

Evidence classes used below:

- **source-verified** — read directly from current `src/`/`catalog/`/`lat.md` in this pass.
- **committed-artifact** — a constant/table/schema present in the committed tree.
- **runtime-probed** — none in this pass.
- **historical** — prior reports/prompt text, used only as leads, never as proof.

## 2. Overall verdict

**Fully functional (post-implementation, 2026-12-30).** Every finding raised by the original
source-first audit (F-01..F-09) has been implemented in the engine/tool layer and verified by
targeted regression tests. The original pre-implementation audit verdict is retained below as
historical evidence.

Post-implementation status: the per-pen manure capture → zone spread chain is now reachable through
the public `spread_pen_manure` work-order producer; `get_herd_status` bunk adequacy, swine alias
acceptance, outlet carcass-weight authority, herd-pool manure overflow, explicit sow-role
selection and the pen-cleaning pricing label are all enforced and covered by
`tests/unit/entity-readiness/animals-swine-consequences.test.ts` (17 tests). See the
"Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md).

Historical pre-implementation verdict (source-verified only, 2026-12-29):

- **Technical support: partially functional.** The swine herd is fully reachable through public
  dispatchers (`buy_livestock`, `manage_livestock`, `husbandry_task`, `cull_livestock`,
  `process_livestock`, `send_to_processing`, `sell_product`, `apply_manure`, `quarantine_herd`,
  `manage_herd_work`, `get_herd_status`) and the main failure chains are stateful, progressive,
  observable, recoverable and settled once. Three consequence seams are incomplete (unreachable
  pen-manure zone spread; outlet weight-authority mismatch for an unweighed pen; no manure storage
  capacity/overflow event) and two readout/alias seams are inconsistent. See
  [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result: not re-probed.** No fixed-seed dispatcher run was executed; no cash/NAV
  figures in this report are observed runtime results. All economics are source-derived.

## 3. Catalogue identity (verified)

- Catalog id `swine` in `src/farmbench/catalog/data/animals/animals.json` (`units` "0-100 (0-8
  sows)", `housing` confinement, feeds `cattle-grain`/`soy-meal`/`fodder-roots`/`mineral-mix`,
  products `pork`/`piglet`/`manure`, `daily_feed_kg_per_head` 2.5, `daily_water_l_per_head` 8,
  `daily_manure_kg_per_head` 1.5, `purchase_age_days` 180, `purchase_price_cents_per_head` 30000).
- Manure facilities `facility_swine_finisher_small` (design 1000 head, 0.4 AU),
  `facility_swine_finisher_commercial` (2400, 0.4), `facility_swine_nursery_standard` (3500, 0.1),
  all `is_cfo: true`.
- `ANIMAL_IDS` / `ClosedAnimalIdSchema` (`src/farmbench/catalog/schemas.ts`) contain `swine` only;
  `pig`, `hog`, `swine_finish` are **engine aliases** in
  `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES`, not catalog ids. See F-03.
- Caps: `HERD_HOUSING_CAPS.swine = 100`, `HERD_CAPACITY_CAPS.swine = 100`, `MAX_SOW_HEAD = 8`.
  `swine` maps to calibrated role `swine_finish` (120 d, FCR 3, 0.0003/day, 1.5 kg manure,
  entry 25 kg, market 140 kg, cull `pork`); `swine_nursery` and `swine_sow` baselines exist but the
  role derivation helper has no live caller (see F-07).

## 4. Coverage summary

| Gate | Result |
|---|---|
| 1 Triggerable and reachable | Partially — all upkeep/failure paths reachable except `penManureZoneSpread` (F-01) |
| 2 Immediate and stateful | Pass — first effects mutate persisted `HerdState`/care/ration/manure/debt/disease |
| 3 Progressive and bounded | Pass — clamps and bounds on density, ration, disease, mortality debt |
| 4 Propagating | Partial — shared-water bounded to `paddockId`; confinement pen-to-pen spread only via premises proximity (F-06) |
| 5 Persistent | Pass — health, care ages, ration stamps, disease, quarantine, withdrawal, manure, debt, grade history persist across day/year |
| 6 Observable and actionable | Partial — `get_herd_status` bunk readout disagrees with tick (F-02); alias schema seam (F-03) |
| 7 Recoverable at real cost | Pass — thinning/feed/water/ration/vet/cleanup/cull with once-per-day/phase guards |
| 8 Valued and refused correctly | Partial — grade held at all outlets; `process_livestock` weight authority differs (F-04) |
| 9 Settled and durable | Pass — ledger posts once; mortality/processing/sale book value reconciles |
| 10 Repeatable and economical | Pass (source) — second herd cycle reachable; no harness fault in source; runtime not re-probed |

Post-implementation (2026-12-30): gates 1, 4, 6 and 8 are now fully enforced. F-01 adds the
public `spread_pen_manure` producer for the `manure_soil` work-order branch; F-06 documents the
`paddockId`/`housingId` shared-water authority and confinement limitation; F-02/F-03/F-04 close
the bunk readout, alias schema and carcass weight-authority seams; F-05 passes a regression test
for the capture-share accrual; F-07 makes `sowHead` an explicit sow-role selection; F-08 bounds the
herd manure pool with a `MANURE_OVERFLOW` event; F-09 restates the per-head cleaning price.

## 5. Coverage caveats

Audit-time caveats (2026-12-29), each now addressed by the implementation status in
[findings-and-fixes.md](findings-and-fixes.md):

- Source-only: every claim is **source-verified** unless marked otherwise; no runtime probe, no
  tests/lint/typecheck/`lat check`/providers were run.
- `advanceReproduction` (`livestock-growth.ts`) is confirmed advisory — no non-test caller; the
  live breeding authority is `advanceHerdGestation` on the Night tick.
- `penManureZoneSpread` → `applyPenManureZoneSpread` exists only behind a `manure_soil` work-order
  effect that no public tool produces; the live swine manure-to-field path is `apply_manure`.
- `livestockRoleForHerd` / `resolveLivestockRoleForHerd` / `housingCapForLivestockRole` have no
  non-test callers; the current tick uses `HERD_HOUSING_CAPS[herd.speciesId] = 100` and
  `calibratedFeedConversionRatio('swine') = 3`.
- No manure storage capacity or overflow event exists: accrual is unbounded kg until removed, and
  the audit does not infer a spill from accrual alone (F-08).
- Dynamic herd ids are whatever `HerdState.id` values persist; no new ids or species were invented.

## 6. Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
