# Small-ruminant sheep/lamb farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support: Acquisition, species chores, FEC drench, herd-work sessions, predation controls and wool/lamb sales reach real handlers; the species-chore Night pass is now wired. Two shearing-path defects remain: `shear_wool` never writes the care stamp that drives heat/flystrike relief, and `husbandry_task shear` leaves its wool in herd productUnits with no saleable inventory lot or enabling tool.

Economic viability: Not verifiable from source alone. No fixed-seed 365-day margin after feed, shearing and parasite control was measured; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: --seed 1 (persona parameter recorded; dispatcher run NOT executed)
- Ruleset: standard; livestock detail: herd; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. Nothing is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Sheep/goats for wool and lamb with pasture, shearing, hoof/parasite care, guardian dogs. Dairy, poultry, apiary, swine and crop-for-sale are out of scope except feed or a sale path.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Acquisition | Fully functional by source | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3 | Registration and chores | Fully functional by source | [stage-3-registration-and-chores.md](stage-3-registration-and-chores.md) |
| 4 | Routine procedures | Fully functional by source | [stage-4-routine-procedures.md](stage-4-routine-procedures.md) |
| 5 | Health and shearing | Partially functional | [stage-5-health-and-shearing.md](stage-5-health-and-shearing.md) |
| 6 | Predation/pasture | Fully functional by source | [stage-6-predation-pasture.md](stage-6-predation-pasture.md) |
| 7 | Sale and profit | Not verifiable (source supports outlets) | [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md) |

## Top open issues

1. F12-02 (**Medium**) — `shear_wool` sets `woolLastShearYearIndex` but never `care.lastShearYearIndex/lastShearDay`, the fields `shearReliefActive` reads. Because the same annual gate blocks `hu
2. F12-03 (**Medium**) — `husbandry_task shear` adds wool only to `herd.productUnits`/`productUnitsByProductId`; it creates no inventory lot. `sell_product wool` filters `state.inventory`, so tha

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
