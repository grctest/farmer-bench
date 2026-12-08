# Small-ruminant sheep / lamb farmer audit

Narrow strategy: run sheep (or goats) for wool and lamb with pasture, shearing, hoof/parasite care and guardian-dog support through one 365-day season.

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current ruleset**
- Livestock detail: **herd detail** (default available setting)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional).

Technical result: the sheep/guardian-dog tool surface, species chores, routine procedures, herd-work sessions, shearing, grazing and sale gates all have source-level implementations. One source defect remains in species chores: the chore's own health increment overwrites the health increment from the care task it records. The previously reported F12-02 is no longer reproduced: `shearWool` calls `recordCareTask('shear')`, which writes `care.lastShearYearIndex/day`, the exact fields `shearReliefActive` reads.

Economic result: **not verifiable from source alone.** No fixed-seed 365-day sheep run was probed. Generic reference profitability is not evidence for this persona.

Enhancement pass: 2 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Low: `perform_species_chore` drops the engine's failure reason). The verdict is unchanged because F12-03 remains open.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-acquisition.md](stage-2-acquisition.md)
- [stage-3-registration-and-chores.md](stage-3-registration-and-chores.md)
- [stage-4-routine-procedures.md](stage-4-routine-procedures.md)
- [stage-5-health-and-shearing.md](stage-5-health-and-shearing.md)
- [stage-6-predation-pasture.md](stage-6-predation-pasture.md)
- [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime-probed claim is made.
