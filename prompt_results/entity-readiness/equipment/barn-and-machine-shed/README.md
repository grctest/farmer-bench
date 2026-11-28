# Barn and machine shed — individual-entity readiness audit (re-run vs current source)

Entity: the `barn` (2000 sq_ft, condition 70, 2500000¢ resale) and `machine_shed` (3000 sq_ft, condition 70, 2000000¢ resale) fixed structures (`engine/scenario.ts:83-99`). Re-audited against current `src/` on 2026-11-28; all claims re-derived from source.

## Verdicts
- **Overall: Partially functional.** Structure identity, housing-capacity loss, storm/flood damage, repair and condition-driven sale are live, but lay-up protection is only partly shed-aware and the published resale anchor is a book basis.
- **Technical support: Partial** — distinct persisted structures, 20-head failed-barn loss, 40% storm cap, 15% flood exposure, storm/cold machine damage with a cold-path shed check, repair and invariants are live. Residual gaps: BS-01 (storm path still spares any `laidUp` stamp without re-checking the shed; no protection-lost notice), BS-03 (cash basis), BS-02 (repair slice alias).
- **Economic viability: Not verifiable from source-only.** No fixed-seed dispatcher probe was authorized.

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. Reference seeds are committed artifacts only. |
| Ruleset | `standard` (default); `realism_v1` noted where it changes a path. |
| Opening scenario | `standard`. |
| Horizon | 365 days, 4 phases, 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Distinct persisted barn/shed with footprints, conditions, resale. |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | 20-head failed-barn loss live; lay-up consumes shed space. |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Storm/flood/overstock change condition and capacity. |
| 4 Settings, calibration | `stage-4-settings-calibration.md` | 40% storm cap and 15% flood exposure enforced in damage math. |
| 5 Operation, capacity | `stage-5-operation-capacity.md` | Stocking/lay-up bounded, idempotent, work-order bound. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Structure aging + machine wear/grounding live. |
| 7 Repair, parts | `stage-7-repair-parts.md` | `repair_structure` live; slice alias (BS-02). |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Cold path checks shed; storm path does not (BS-01). |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | Failed-barn capacity reaches housing gate; no double counting. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Source-truth sale once; anchor overstates cash (BS-03). |
| 11 Failure, recovery | `stage-11-failure-recovery.md` | Specific rejections and recovery paths live. |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with fixes and regression scenarios.
- `verification.md` — checks, evidence classes, non-probes and now-fixed items.

## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after source findings were formed.
