# Greenhouse — individual-entity readiness audit (re-run vs current source)

Entity: the `greenhouse` protected-cultivation seam carried on `field.greenhouseClimate` (not a structure asset), plus separate protected-cultivation structures. Re-audited 2026-11-28 against current `src/` and `lat.md/`; every claimed gap re-derived, none inherited on trust.

## Verdicts
- **Overall: Partially functional.** Climate enable/setpoints, night advance, weather-blended and settlement disease factors, scouting, beneficial release, fault/service, disposal seam, storm/flood exposure and condition-driven structure resale are live. Four gaps remain: a prerequisite gate on enable, two non-identical disease factors, a filter-alias repair export, and a single-tool action enum covering setpoint/scout/beneficials.
- **Technical support: Partial** — `enableGreenhouseClimate`/`disableGreenhouseClimate`, `advanceGreenhouseNight` (live Night caller `labor-system.ts:698`), disease settlement (`agronomy.ts:1156`), `manage_greenhouse` actions, `applyStructureWeatherDamage`/`protectAssetsFromFlood`, repair and resale are source-verified. Residual: G2-01 … G2-04.
- **Economic viability: Not verifiable from source-only.** No fixed-seed public-dispatcher probe was authorized and no per-entity greenhouse margin is published.

## Re-run finding status (do not inherit stale list)
| ID | Severity | Status | Current-source basis |
|---|---|---|---|
| G2-01 | Medium | **OPEN** | `greenhouse-climate.ts#enableGreenhouseClimate:90-118` returns `PREREQUISITE` when `field.protectedStructure === undefined`; prerequisite not published in tool description/observation. |
| G2-02 | Medium | **OPEN** | `greenhouseDiseaseFactorForDay:215` (status, `registry/greenhouse.ts:206`) differs from `greenhouseSettlementDiseaseFactor:246` (authority, `agronomy.ts:1156`) by degree-hour/outside-temperature terms. |
| G2-03 | Low | **OPEN** | `machinery-repair.ts#repairStructureToolEntries:572` is a filter alias of `repairToolEntries`. |
| G2-04 | Low | **OPEN** | `registry/greenhouse.ts#greenhouseToolEntries:38-241` registers one `manage_greenhouse` tool with an internal action enum; no separate setpoint/scout/beneficial tool names. |

Previously resolved (do not re-report): dormant disease/IPM seam (`advanceGreenhouseNight` live at `labor-system.ts:698`), disposal seam (`disableGreenhouseClimate:128` → `clearProtectedStructureSeams`), status upgraded to weather-blended factor.

**Open count: 4 (Medium 2, Low 2, High 0, Critical 0).**

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. Reference seeds are committed artifacts only. |
| Ruleset | `standard` (default). |
| Opening scenario | `standard`. |
| Horizon | 365 days / 4 phases / 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Field seam distinct from structures; prerequisite gate (G2-01); single tool (G2-04). |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | Setpoints/beneficial compatibility enforced; seam not a structure. |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Night advance and disease live; two factors (G2-02). |
| 4 Settings and calibration | `stage-4-settings-calibration.md` | Setpoints drive night/disease from state; not caller labels. |
| 5 Operation and capacity | `stage-5-operation-capacity.md` | Scout/beneficial actions reachable; work orders and energy real. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Fault path removes control; status reports fault code. |
| 7 Repair and parts | `stage-7-repair-parts.md` | Protected-structure repair reachable; slice alias (G2-03). |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Cold nights raise load; storm/flood reach structures. |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | Scout/beneficial change crop pest pressure; grade effect at harvest. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Structures resale at condition truth; seam cleared via disable. |
| 11 Failure, recovery | `stage-11-failure-recovery.md` | Duplicate enable, bad setpoint, fault, flood, double sale guarded. |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked open findings with fixes and regressions, plus resolved-claim diff.
- `verification.md` — evidence matrix, evidence classes, non-probes, now-fixed items.

## Scope guardrails observed
No source, test, catalog, config, `lat.md/`, prompt or reference artifact was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after current-source findings were formed.
