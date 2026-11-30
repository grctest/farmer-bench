# Small-ruminant sheep/lamb farmer — agent readiness v6 (re-run)
**Overall verdict: Partially functional. Species chores have a live Night caller; the shear relief and wool-lot seams remain open. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` (2026-11-28 21:23 UTC). Prior v6 deliverables were written at `b22a8a34`; nine later commits (`2d7e676d`…`b170effb`) were inspected for relevance. Every claimed gap was re-verified by direct reads of current `src/`; previous audit text is retained only as **historical** leads. No source, test, config, catalog, `lat.md/`, prompt, or golden artifact was modified.

## Overall verdict: Partially functional

Acquisition, species chores and their Night pass, FEC-directed drench, herd-work sessions, predation controls and wool/lamb sales reach real handlers and one authoritative sale gate. Two **source-verified Medium** defects remain: `shear_wool` never stamps the care fields that drive heat/flystrike relief (F12-02), and `husbandry_task shear` credits wool only to `productUnits` with no inventory lot or enabling tool (F12-03).

Technical support: partially functional. Economic viability: **Not verifiable from source alone** — no fixed-seed 365-day margin after feed, shearing and disease control was measured and no dispatcher probe was run.

## Persona parameters and evidence policy

- Seed: `audit-045-sheep` (recorded parameter only; dispatcher NOT executed). Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes: **source-verified** for all traces and finding statuses; **committed-artifact** for `lat.md/`, root `README.md`, `CHANGELOG.md`; **historical** for prior audit text. No **runtime-probed** evidence.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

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

1. **F12-02 (Medium)** — `shearWool` (animal-enterprises.ts:232-276) writes only `woolLastShearYearIndex`; `shearReliefActive` (livestock-husbandry.ts:1616) reads `care.lastShearYearIndex/lastShearDay`. The shared annual gate blocks the only care-stamping path (`husbandry_task shear`), so a `shear_wool` flock never gets heat/flystrike relief.
2. **F12-03 (Medium)** — `husbandry_task shear` (animal-care.ts:542-569, :731-738) credits `productUnits`/`productUnitsByProductId` only; `sell_product wool` filters `state.inventory` (registry-livestock-sales.ts:489), and the result names no enabling tool.

## Now-fixed / re-verified fixed items

- **F12-01 — FIXED (re-verified this run).** `labor-system.ts:701` calls `advanceSpeciesChoresNight` (import at :76); missed-chore notices and litter/brooder decay have a live Night caller. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 2 open findings — F12-02/F12-03 Medium. F12-01 resolved; no other sheep finding closed this wave.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
