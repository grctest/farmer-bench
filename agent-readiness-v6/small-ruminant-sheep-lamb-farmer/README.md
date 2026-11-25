# Small-ruminant sheep/lamb farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial: acquisition, species chores, FEC drench, herd-work sessions, shearing, predation controls, and product sales reach real handlers, but the species-chore Night pass has no live caller and the `shear_wool` path never writes the care stamp that drives advertised heat/flystrike relief. Economic viability is not verifiable from source alone; no fixed-seed 365-day run was executed.

## Scope

Sheep/goats for wool and lamb with pasture, shearing, hoof/parasite care, and guardian-dog support. Dairy, poultry, apiary, swine, and crop-for-sale enterprises are out of scope except as feed or a sale path.

## Method and evidence

- Source-only audit of the current tree, grounded by non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and the full prompt; registry → validation → dispatch → handler → engine → Night → observation → ledger/NAV → invariants.
- No `bun test`, full check chain, CLI commands, scripts, runtime probes, or live providers were run.
- Evidence labels: **source-verified** and **committed-artifact** only; nothing is labeled **runtime-probed**.
- Parallel A1–A16 remediation may have changed source after this snapshot.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully supported by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Acquisition | Fully supported by source | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3 | Registration and chores | Partially functional | [stage-3-registration-and-chores.md](stage-3-registration-and-chores.md) |
| 4 | Routine procedures | Fully supported by source | [stage-4-routine-procedures.md](stage-4-routine-procedures.md) |
| 5 | Health and shearing | Partially functional | [stage-5-health-and-shearing.md](stage-5-health-and-shearing.md) |
| 6 | Predation/pasture | Fully supported by source | [stage-6-predation-pasture.md](stage-6-predation-pasture.md) |
| 7 | Sale and profit | Not verifiable | [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md) |

## Top open issues

1. **F12-01 (High)** — `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` has no live Night caller; missed-chore notices, litter decay, and brooder expiry never run.
2. **F12-02 (Medium)** — `src/farmbench/engine/animal-enterprises.ts#shearWool` sets `woolLastShearYearIndex` but not `herd.care.lastShearYearIndex`/`lastShearDay`, so `shearReliefActive` stays false and the other shear path is blocked by the shared annual gate.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
