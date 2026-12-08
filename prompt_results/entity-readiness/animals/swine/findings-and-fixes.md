# Findings and fixes - swine

No runtime probe was run; all findings are source-verified.

| ID | Severity | One line |
|---|---|---|
| SW-F02 | Medium | Farrowing resets the herd age clock to 0 |
| SW-F04 | Medium | Facility capacities (1,000/2,400/3,500) dwarf the 100-head species cap, so capacity never distinguishes them |
| SW-F05 | Medium | Herd-level head/age abstraction mixes sows, finishers and piglets; no swine invariant |
| SW-F03 | Low | Stale `createLivestockSystem` citation |
| SW-F06 | Low | Disposal work path (rendering/burial/composting) not traced this session |

## SW-F02 (Medium, corrected) - Age clock

- Where: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (`daysSinceBirth: 0`).
- Fix: separate dam age from newborn age.
- Positive regression: a 950-day sow still reports aged-sow status after farrowing.
- Negative regression: colostrum window unchanged.
- Re-verified: `src/farmbench/engine/livestock-breeding.ts:328-343` resets `daysSinceBirth` to 0 on every completed gestation (all species), while `lastFarrowing*` is stamped for swine at `:336-341` (source-verified).
- Correction / added impact: the reset is not only a cull-class problem. The breed handler enforces the 160-day farrowing interval from `lastFarrowing*` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:295-319`) but then requires `BREEDING_WINDOWS.sow.minAgeDays = 240` from `daysSinceBirth` (`:320-371`, `livestock-breeding.ts:46`), so a sow cannot actually be rebred until 240 days after farrowing - the published 160-day interval is unreachable. If `avgWeightKg` is absent the growth read also restarts at birth weight (`livestock-tick.ts:549-553`).
- Improved fix: split the fields (`damAgeDays` kept, `newbornAgeDays` on the cohort/detail seam) or make both the rebreeding and readiness gates prefer days-since-parturition for dams; keep the 240-day floor for never-bred animals.

## SW-F04 - Facility capacity

- Where: `src/farmbench/catalog/data/animals/animals.json` swine facilities vs `HERD_CAPACITY_CAPS.swine`.
- Fix: align facility capacities with the species cap or scale the cap per facility.
- Positive regression: nursery vs finisher capacities differ meaningfully for a 100-head pen.
- Negative regression: over-cap purchase still rejected.
- Re-verified: `animals.json:169-205` design capacities 1,000 / 2,400 / 3,500; `HERD_CAPACITY_CAPS.swine = 100` (`registry-livestock-sales.ts:1500-1509`) and `HERD_HOUSING_CAPS.swine = 100` (`livestock-constants.ts:56-65`) (source-verified). The species cap is checked before the structure branch (`registry-livestock-sales.ts:1735-1781`), so the facility capacity never binds.

## SW-F05 - Herd abstractions

- Where: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`.
- Fix: cohort-level ages; invariant that cohort head sums to herd head.
- Positive regression: mixed herd reports per-cohort classes.
- Negative regression: single-cohort herd unchanged.
- Re-verified: `src/farmbench/engine/livestock-cohorts.ts:1553-1595` reads herd-level age, condition, health and breeding status. Generic cohort validation exists (`src/farmbench/engine/state/invariants-advanced-systems.ts:332-349`) but nothing reconciles cohort head with `herd.head`. Added detail: `sowHead` is written at purchase (`registry-livestock-sales.ts:1804-1805`, `:2027-2032`, `:2060-2062`) and bounded by the invariant (`invariants-livestock.ts:336-342`), but no engine consumer reads it - the sow/finisher distinction never reaches breeding or culling (source-verified).

## SW-F03 (Low, corrected) - Stale citation

- Where: prompt section 1.
- Fix: point to `registry-livestock-sales.ts#buyLivestock`.
- Correction (source-verified): `createLivestockSystem` is not stale or missing - it exists at `src/farmbench/engine/livestock.ts:368` and is registered as the daily tick system at `src/farmbench/engine/systems.ts:194`. The prompt cites it for herd creation, which is the wrong owner; `buyLivestock` creates the herd. The fix target is right, the premise is not.

## [INVALIDATED] SW-F06 - Disposal path

- Where: mortality path (not fully traced).
- Fix: verify and, if absent, add a disposal action with cost; keep the deadstock sale rejection.
- Positive regression: dead animal cannot be sold but can be disposed at a cost.
- Negative regression: live animal is unaffected.
- Invalidated (source-verified): the disposal work path exists. `animal_care` exposes a `dispose` task (`src/farmbench/tools/registry/animal-care.ts:683-711`, listed at `:1710`), and mortality records a `dispose` care task (`registry-livestock.ts:2958`). Missed disposal compounds nightly with a geometric charge, neighbour-standing loss and an enteric outbreak risk (`src/farmbench/engine/livestock-husbandry.ts:1524-1638`, notice at `:1788`). The deadstock sale rejection remains in place (`livestock-sale-gate.ts:609-619`).

## New findings (enhancement pass)

None. SW-F02's added rebreeding consequence and SW-F05's `sowHead` detail were folded into the existing findings rather than padded into new IDs.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| SW-F02 | Corrected (Medium) - rebreeding interval consequence added |
| SW-F04 | Confirmed (Medium) |
| SW-F05 | Confirmed (Medium) - `sowHead` unread detail added |
| SW-F03 | Corrected (Low) - the cited symbol exists; wrong owner |
| SW-F06 | Invalidated - disposal task and compounding exist |

Counts: confirmed 2, corrected 2, invalidated 1, new 0.

Fix collision check: SW-F02's dam-age/newborn-age split is the same helper change as sheep NEW-01 (`advanceHerdGestation` is shared) and must be implemented once. SW-F05's cohort-head invariant is the same proposal as sheep SH-F02.
