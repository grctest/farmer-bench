# Grain bin and silo — individual-entity readiness audit (re-run vs current source)

Entity: `grain_bin_hopper` / `grain_bin` / `silo` fixed storage complex. Hopper bin 1000 bu at condition 70 / 800000¢ resale (`engine/scenario.ts:101-107`); infrastructure assets `grain_bin` and `silo` due days 160/210 (`scenario.ts:141-147`). Re-audited against current `src/` on 2026-11-28; all claims re-derived from source.

## Verdicts
- **Overall: Partially functional.** Prep/spoilage/mixing/wet-holding/heating/grade/safety mechanics are live, but the published resale anchor is a book basis and the silo-heating notice uses a fixed warm-grain assumption instead of persisted lot temperature.
- **Technical support: Partial** — capacity, prep freshness (0.6/0.45/1.0), mixing spread, shrink, wet clocks, failed-structure .25 step, aeration/mycotoxin/entry gates, graded sale and invariants are live. Residual gaps: GB-02 (fixed 25 °C notice), GB-03 (cash basis), GB-01 (repair slice alias).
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
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Distinct bin/silo/asset IDs with persisted capacity/condition/resale. |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | Capacity/entry gates live; bin and silo distinct. |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Moisture/prep/mixing/heating change bushels and grade. |
| 4 Settings, calibration | `stage-4-settings-calibration.md` | 180-day prep and 0.6/0.45/1.0 consumed at Night. |
| 5 Operation, capacity | `stage-5-operation-capacity.md` | Fill/draw conserve bushels; clocks and shrink live. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Due-day inspections and .25 failed-step live. |
| 7 Repair, parts | `stage-7-repair-parts.md` | `repair_structure` live; slice is an alias (GB-01). |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Heating/storm/flood live; notice uses fixed 25 °C (GB-02). |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | Grade decay, mycotoxin sample grade and O2/crust/harness/observer gates live. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Source-truth sale once; anchor overstates cash (GB-03). |
| 11 Failure, recovery | `stage-11-failure-recovery.md` | Specific rejections and recovery paths live. |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with fixes and regression scenarios.
- `verification.md` — checks, evidence classes, non-probes and now-fixed items.

## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after source findings were formed.
