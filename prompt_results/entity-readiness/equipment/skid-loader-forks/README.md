# Skid loader pallet forks — individual-entity readiness audit (re-run vs current source)

Entity: `skid_loader_forks` (1.2 m, 165,000¢ new / 82,500¢ used / 4,400¢ per month lease), distinct from base `skid_loader`. Re-audited 2026-11-28; every claimed gap re-derived from current `src/` and `lat.md/`.

## Verdicts
- **Overall: Partially functional.** Catalog identity/prices/lead, acquisition/configure, construct work, wear/service, observation, resale/NAV and guard paths are live. Four gaps remain: configure-before-bind fails closed, economics not evidenced, fuel attribution/rate drift, and the "material-handling" framing implies an operation the catalog does not expose.
- **Technical support: Partial** — `equipment.json:493-518`, `EQUIPMENT_OPERATIONS construct`, used mint 58/2000 h, construct completion (`infrastructure-assets.ts:1190`), per-machine NAV are source-verified. Residual: FRK-02…05.
- **Economic viability: Not verifiable from source-only.** No fixed-seed public-dispatcher probe was authorized and no per-attachment margin is published.

## Re-run finding status (do not inherit stale list)
| ID | Severity | Status | Current-source basis |
|---|---|---|---|
| FRK-01 | High | **RESOLVED** | `start_work_order` schema includes attachment selectors; enforced in `registry-work-orders.ts:320-332` / `machine-capability.ts:347-386`. |
| FRK-02 | Medium | **OPEN** | `machinery-configure.ts:147-165` fails closed without explicit `operation` or live bound order. |
| FRK-03 | Medium | **OPEN** | `README.md:3-5`; no seed-1 forks driver or per-attachment profit figure. |
| FRK-04 | Low | **OPEN** | Loader fuel stamp returns `{}` (`registry/machinery.ts:157`); catalog fields null (`equipment.json:503,517`); 5 L/h fallback (`machinery-system.ts:106`); `pumpRateLPerHour: null` (`registry/machinery.ts:748`). |
| FRK-05 | Low | **OPEN** | `equipment.json:493-518` publishes only `construct`; no material-handling operation or settlement. |
| FRK-DOC | Low | **RESOLVED** | `lat.md/machinery-labor.md:15,61` now names both repair-quote bases. |

**Open count: 4 (Medium 2, Low 2). Now-fixed: 2 (FRK-01, FRK-DOC).**

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. |
| Ruleset | `standard` (default). |
| Opening scenario | `standard`. |
| Horizon | 365 days / 4 phases / 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
`stage-01-identity-catalog.md` · `stage-02-acquisition-distinctness.md` · `stage-03-configuration-mount.md` · `stage-04-construction-work.md` · `stage-05-field-conditions-wear.md` · `stage-06-service-repair-layup.md` · `stage-07-observation-alerts.md` · `stage-08-resale-nav.md` · `stage-09-failure-modes-recovery.md` · `stage-10-profit-invariants-repeatability.md`

## Supporting documents
- `findings-and-fixes.md` — open findings, exact fixes, regressions, now-fixed items.
- `verification.md` — evidence matrix, evidence classes, non-probes, resolved-claim diff.

## Scope guardrails observed
No source, test, catalog, config, `lat.md/`, prompt or reference artifact was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe. Prior reports consulted only after current-source findings were formed.
