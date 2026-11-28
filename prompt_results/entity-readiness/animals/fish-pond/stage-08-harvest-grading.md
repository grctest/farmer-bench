# Stage 8 — Harvest execution and product grading

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Harvest work order binds resources; `harvestFishPond` creates integer `fish` stock | `animal-enterprises.ts:409-449`, harvest handler | source-verified |
| Grade A ≥85% health, B ≥70%, else C; multipliers 1.1/1.0/0.85 | `animal-enterprises.ts:101-107`, `fishGrade` | source-verified |
| Health at harvest is persisted pond truth, not caller label | `animal-enterprises.ts:819-838` | source-verified |
| Rejected/incomplete work order rolls back rather than minting fish | `animal-enterprises.ts` guard checks | source-verified |

## Full trace

- **Public tool/schema:** `create_fish_harvest_work_order`, `harvest_fish_pond`.
- **Registration/availability:** harvest requires active work order + season.
- **Handler:** `createFishHarvestWorkOrder` (`:409`) builds proposed order; `harvestFishPond` creates fish lot with grade from persisted health/growth.
- **Engine mutation:** integer `fish` inventory lot with grade.
- **Scheduler/Night:** Night settlement (`ledger.ts`, `tick.ts:80`).
- **Persisted state/invariants:** fish lot grade/quantity; `state/invariants.ts:104`.
- **Observation/alert:** harvest readiness in `buildObservation`.
- **Ledger/NAV:** lot value at graded price; no double count.
- **Exact symbols:** `createFishHarvestWorkOrder` `animal-enterprises.ts:409`; `FISH_GRADE_MULTIPLIER` `:101`; `fishGrade`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Real fish inventory lot with integer quantity (pass). Grade from persisted health (pass). No mint on rejected work order (pass). Multipliers match brief (pass).
