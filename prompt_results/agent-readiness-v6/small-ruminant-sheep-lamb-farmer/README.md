# Small-ruminant sheep/lamb farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were committed at `265dcc16` (2026-11-27 21:12); every claimed gap below was re-verified by direct reads after commits `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Acquisition, species chores, the species-chore Night pass, FEC-directed drench, herd-work sessions, predation controls and wool/lamb sales reach real handlers and a single authoritative sale gate. Two shearing-path defects remain **source-verified**: `shear_wool` never writes the care stamp that drives heat/flystrike relief (F12-02), and `husbandry_task shear` leaves its wool in herd `productUnits` with no saleable inventory lot or enabling tool (F12-03).

Economic viability: **Not verifiable from source alone.** No fixed-seed 365-day margin after feed, shearing and parasite control was measured; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified** (all traces below), **committed-artifact** (`lat.md/`, root `README.md`, `CHANGELOG.md`). No claim is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Sheep/goats for wool and lamb with pasture, shearing, hoof/parasite care and guardian dogs. Dairy, poultry, apiary, swine and crop-for-sale are out of scope except where they supply feed or a sale path.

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

1. F12-02 (**Medium**) — `shearWool` writes only `woolLastShearYearIndex`; `shearReliefActive` reads `care.lastShearYearIndex/lastShearDay`, and the shared annual gate blocks the only path that stamps care. A `shear_wool` flock gets no heat/flystrike relief.
2. F12-03 (**Medium**) — `husbandry_task shear` credits wool only to `productUnits`/`productUnitsByProductId`; no WOOL inventory lot is minted and the result names no enabling tool, so `sell_product wool` cannot see the clip.

## Now-fixed / re-verified fixed items

- **F12-01 — FIXED (re-verified this run).** `src/farmbench/engine/labor-system.ts:701` still calls `advanceSpeciesChoresNight` (imported at line 76); missed-chore notices and litter/brooder decay have a live Night caller. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
