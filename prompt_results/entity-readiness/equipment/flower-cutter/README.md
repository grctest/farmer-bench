# Flower cutter — individual-entity readiness audit (re-run vs current source)

Entity: `flower_cutter` ("Flower cutting bar and bunching wagon"), crew-operable cut implement with exact `crop_scope` `[cut_flowers, sunflower_flowers]`. Re-audited 2026-11-28 against current `src/` and `lat.md/`; every claimed gap re-derived, none inherited on trust.

## Verdicts
- **Overall: Partially functional.** The catalog entry, crop scope, no-combine fallback, acquisition/lease/lead, trafficability/weather gates, wear/service/repair, lay-up/cold start, cut booking and resale are live. Core gaps remain: `cut_flowers` is not a schedulable work-order operation or specialty, and the crew/per-cut labour model differs from the prompt's worker-skill model.
- **Technical support: Partial** — single `flower_cutter` catalog entry (`equipment.json:741-766`), exact scope, header gate (`machine-capability.ts:652-695`), per-cut crew cost (`scheduler/capacity.ts:101-114`), flower enterprise lifecycle are source-verified. Residual: FC-01…FC-06.
- **Economic viability: Not verifiable from source-only.** No fixed-seed public-dispatcher probe was authorized and no per-cutter margin is published.

## Important scope correction (prompt premise stale)
The prompt asserts "the current source has no `flower_cutter` entry" and asks for Critical/High absence findings. **Current source has exactly one entry** (`equipment.json:741-766`, capabilities `["harvest","cut_flowers"]`, scope `["cut_flowers","sunflower_flowers"]`, 2.5 ac/h, 7-day lead, 850000/450000/19000¢). No Critical absence finding is warranted (FC-02).

## Re-run finding status (do not inherit stale list)
| ID | Severity | Status | Current-source basis |
|---|---|---|---|
| FC-01 | High | **OPEN** | `cut_flowers` absent from `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:17-46`) and `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:235-255`); advertised op not directly schedulable. |
| FC-02 | Medium | **OPEN** | Prompt premise stale: catalog entry exists; display name, capability list and rate differ from prompt (no `cut_stems`/`stemCutRate`). |
| FC-03 | Medium | **OPEN** | Crew/per-cut labour is custom crew (`scheduler/capacity.ts:101-114`, `HAND_HARVEST_LABOUR`) not worker-skill wage hours. |
| FC-04 | Medium | **OPEN** | `applyCalibrationConsequences:1118` fires cut-quality only for `mow_forage`; no flower-specific calibration with a state-derived grade consequence. |
| FC-05 | Low | **OPEN** | No on-board fuel tank: catalog fuel fields null (`equipment.json:751,765`); fuel charged to tractor (`machinery-system.ts#fuelCapacityFor`, `workOrderFuelBurnL`). |
| FC-06 | Medium | **OPEN** | `README.md:3-5`; no seed-1 cutter driver or published premium/grade margin. |

Previously resolved (do not re-report): catalog-entry absence (entry present), no-combine fallback (`machine-capability.ts:652-695` refuses combine headers and requires a flower-scoped cutter), flower enterprise lifecycle (two repeat-cut crops, bunch inventory, grading, cold-holding decay, florist/cull/oil channels).

**Open count: 6 (High 1, Medium 4, Low 1). Newly resolved this re-run: 0 (all three resolved items were already recorded in the stale pack and remain fixed).**

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. |
| Ruleset | `standard` (default). |
| Opening scenario | `standard`. |
| Horizon | 365 days / 4 phases / 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
`stage-1-identity-catalog.md` · `stage-2-acquisition.md` · `stage-3-crop-scope-no-combine-fallback.md` · `stage-4-crew-and-per-cut-labour.md` · `stage-5-field-conditions.md` · `stage-6-settings-calibration.md` · `stage-7-operation-capacity-refuel.md` · `stage-8-wear-service-breakdown.md` · `stage-9-repair-parts.md` · `stage-10-layup-cold-start.md` · `stage-11-crop-enterprise-interaction.md` · `stage-12-resale-auction-nav.md` · `stage-13-failure-recovery.md` · `stage-14-profit-invariants-repeatability.md`

## Supporting documents
- `findings-and-fixes.md` — ranked open findings, exact fixes, regressions, resolved-item diff.
- `verification.md` — evidence matrix, evidence classes, non-probes, now-fixed items.

## Scope guardrails observed
No source, test, catalog, config, `lat.md/`, prompt or reference artifact was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe. Prior reports consulted only after current-source findings were formed.
