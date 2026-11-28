# Root cellar (ROOT-STORAGE-n / ROOT-STORE-n) — individual-entity readiness audit (re-run vs current source)

Entity: the ventilated root store created by `build_root_storage` / storage tools, identified as `ROOT-STORAGE-n` or `ROOT-STORE-n` (`storage-logistics.ts#nextRootStructureId:138-144`). Re-audited against current `src/` on 2026-11-28; all claims re-derived from source.

## Verdicts
- **Overall: Partially functional.** Root weight accounting, cure/hold timing logic and grade decay are live, but the build tool sits in the `operations` domain, cure is lot-day arithmetic rather than a timed structure action, and failed-structure spoilage is scoped to grain bins/silos rather than root stores.
- **Technical support: Partial** — cwt/t/short_ton conversion, occupancy/overflow, storability and 1–12%/30-day loss, storm/flood/frost, grade and safety gates are live. Residual gaps: RC-01 (build domain), RC-03 (cure as lot arithmetic), RC-04 (failed-spoilage scope), RC-02 (repair slice alias).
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
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Unique `ROOT-STORAGE-n` ID from operations build + storage load; cash/hours debited. |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | cwt conversions integer-safe; roots accepted, grain refused by live gates. |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Cure/hold temp/RH and days change quality and cwt. |
| 4 Settings, calibration | `stage-4-settings-calibration.md` | 13–16 °C cure / 4–10 °C 90–95% RH hold validated from persisted config. |
| 5 Operation, capacity | `stage-5-operation-capacity.md` | Fill/draw conserve cwt; 1–12%/30-day loss removes real weight. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Structure aging live; failed-spoilage step not applied to root lots (RC-04). |
| 7 Repair, parts | `stage-7-repair-parts.md` | `repair_structure` live; slice alias (RC-02). |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Frost/flood/storm live via weather and structure damage. |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | Grade decay and cull-to-feed diversion live; grain cannot enter root store. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Condition-driven sale once; book/cash basis note. |
| 11 Failure, recovery | `stage-11-failure-recovery.md` | Specific rejections and recovery paths live. |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with fixes and regression scenarios.
- `verification.md` — checks, evidence classes, non-probes and now-fixed items.

## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after source findings were formed.
