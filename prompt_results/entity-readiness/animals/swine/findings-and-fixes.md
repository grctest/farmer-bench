# Findings and fixes - swine

No runtime probe was run; all findings are source-verified.

| ID | Severity | One line |
|---|---|---|
| SW-F02 | Medium | Farrowing resets the herd age clock to 0 |
| SW-F04 | Medium | Facility capacities (1,000/2,400/3,500) dwarf the 100-head species cap, so capacity never distinguishes them |
| SW-F05 | Medium | Herd-level head/age abstraction mixes sows, finishers and piglets; no swine invariant |
| SW-F03 | Low | Stale `createLivestockSystem` citation |
| SW-F06 | Low | Disposal work path (rendering/burial/composting) not traced this session |

## SW-F02 - Age clock

- Where: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (`daysSinceBirth: 0`).
- Fix: separate dam age from newborn age.
- Positive regression: a 950-day sow still reports aged-sow status after farrowing.
- Negative regression: colostrum window unchanged.

## SW-F04 - Facility capacity

- Where: `src/farmbench/catalog/data/animals/animals.json` swine facilities vs `HERD_CAPACITY_CAPS.swine`.
- Fix: align facility capacities with the species cap or scale the cap per facility.
- Positive regression: nursery vs finisher capacities differ meaningfully for a 100-head pen.
- Negative regression: over-cap purchase still rejected.

## SW-F05 - Herd abstractions

- Where: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`.
- Fix: cohort-level ages; invariant that cohort head sums to herd head.
- Positive regression: mixed herd reports per-cohort classes.
- Negative regression: single-cohort herd unchanged.

## SW-F03 - Stale citation

- Where: prompt section 1.
- Fix: point to `registry-livestock-sales.ts#buyLivestock`.

## SW-F06 - Disposal path

- Where: mortality path (not fully traced).
- Fix: verify and, if absent, add a disposal action with cost; keep the deadstock sale rejection.
- Positive regression: dead animal cannot be sold but can be disposed at a cost.
- Negative regression: live animal is unaffected.
