# Stage 9 — Observation and auditability of the margin — flower budget

Verdict: **Not supported**. `buildObservation` still has no flower revenue/cost/cull/headroom/margin view; the helper `flowerEnterpriseObservation` has no caller. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `buildObservation` flower match only `floweringHotDays` | source-verified | `observe.ts:850-852` | reproduces FBE-03 |
| Margin helper unwired | source-verified | grep of `flowerEnterpriseObservation` callers | reproduces FBE-03 |
| `get_field_budget` is caller-authored plan | source-verified | field-plan tools | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | no flower margin observation |
| Exact schema | n/a |
| Registration / availability | none |
| Handler | none |
| Engine mutation | none |
| Scheduler/Night caller | none |
| Persisted state / invariants | ledger only |
| Observation / alert | missing margin view |
| Ledger / NAV settlement | read-only gap |
| Exact source symbols | `buildObservation`, `flowerEnterpriseObservation` |
| Evidence class | source-verified |

## Findings raised here
FBE-03 (High, source-verified, open): wire a `flowerEnterprise` observation view from the budget helper plus florist capacity and cull share, with enabling tool hints.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate. Post-remediation context: FBE-05 — cooler counted once in `scoring.ts#computeNav`; floods via `infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`. Current authoritative symbols: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
