# Skid loader bucket — individual-entity readiness audit (re-run vs current source)

Entity: `skid_loader_bucket` (1.8 m, 150,000¢ new / 75,000¢ used / 4,000¢ per month lease), distinct from base `skid_loader`. Re-audited 2026-11-28; every claimed gap re-derived from current `src/` and `lat.md/`.

## Verdicts
- **Overall: Partially functional.** Catalog identity/prices/lead, acquisition/configure, construct work completion, wear/service, observation, resale/NAV and guard paths are live. Three gaps remain: configure-before-bind fails closed, per-entity economics are not evidenced, and fuel attribution/rate publication drift.
- **Technical support: Partial** — `equipment.json:439-464`, `EQUIPMENT_OPERATIONS construct` (`equipment.ts:28`), used mint 58/2000 h, switch constants (`machinery.ts:634,639`), construct completion (`infrastructure-assets.ts#applyStructureConstruction:1190`) and per-machine NAV (`scoring.ts`) are source-verified. Residual: SLB-02, SLB-03, SLB-04.
- **Economic viability: Not verifiable from source-only.** No fixed-seed public-dispatcher probe was authorized and no per-attachment margin is published.

## Re-run finding status (do not inherit stale list)
| ID | Severity | Status | Current-source basis |
|---|---|---|---|
| SLB-01 | High | **RESOLVED** | `input-schema-fallbacks.json` `start_work_order` keys include `requiredAttachmentId`/`required_attachment_id`/`attachmentKind`/`attachment_kind`; `registry-work-orders.ts:320-332` reads them, `machine-capability.ts:347-386` enforces. |
| SLB-02 | Medium | **OPEN** | `tools/registry/machinery-configure.ts:147-165` fails closed for a single-capability/loader attachment without an explicit `operation` or live bound order, returning `IMPLEMENT_INCOMPATIBLE` + `enablingTool: start_work_order`. |
| SLB-03 | Medium | **OPEN** | `README.md:3-5` limits the scripted artifact to reproducibility evidence; no seed-1 bucket driver or per-attachment profit figure. |
| SLB-04 | Low | **OPEN** | `loaderFuelStamp` (`registry/machinery.ts:157`) returns `{}` for loader-kind machines; catalog fuel fields null (`equipment.json:449,463`); effective 5 L/h from `machinery-system.ts#FALLBACK_BURN_L_PER_H.loader:106`; status publishes `pumpRateLPerHour: null` (`registry/machinery.ts:748`). |
| SLB-DOC | Low | **RESOLVED** | `lat.md/machinery-labor.md:15,61` now names both the full-condition basis and the resale-basis charged quote matching `machinery.ts#dealerRepairQuoteCents`/`#repairValueGainCents`. |

**Open count: 3 (Medium 2, Low 1). Now-fixed: 2 (SLB-01, SLB-DOC).**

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
