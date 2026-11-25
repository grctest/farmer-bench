# Crops-only farmer — agentic readiness audit (v5)

## Verdict

**Not fully functional.** The standard-ruleset crop core can plant, tend, harvest, dry and direct-sell a crop, but the advertised haul → elevator → settlement loop crashes. A limit order can also bypass drying, grade, freight and delivery constraints, while the shipped crops-only and full-cost standard probes remain unprofitable. `realism_v1` adds a blind scouting/status path and double-counts purchased seed.

Severity totals: **3 Critical, 5 High, 8 Medium, 1 Low** open findings.

## Scope and method

- Scope: `prompts/03-crops-only-farmer.md` §3 stages 1–7 only. No livestock, bee, orchard, greenhouse, processing or employee-management audit except where crop capacity depends on machinery or hired labor.
- Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/`, plus root `README.md`.
- Formed current-source findings before consulting `agent-readiness-v4/crops-only-farmer/`; v3/v2 were then used only to re-status historical findings.
- Fixed seed: `1`. Public surface: `createRun` → `createSession` → `invokeTool`, with `end_phase`, `end_day` or `advance_one_day`.
- No live model provider was called. No source, test, catalog, configuration or `lat.md/` file was modified.
- Runtime probes executed an exact temporary source copy under `/tmp/opencode`. The primary engine run used Node 26 with small Bun-API polyfills because Bun was not installed on PATH; the scripted seed-1 final hash exactly matched the committed reference hash, supporting runtime parity. Existing tests ran under Bun 1.4.5.

## Evidence labels

- **Runtime-probed** — executed in this audit against the copied current source through the dispatcher/tool surface.
- **Source-verified** — traced in current source but not independently executed.
- **Historical** — reported by v2/v3/v4 and re-statusing against current evidence.

## Key runtime results

| Probe | Result | Interpretation |
|---|---|---|
| Shipped `crops_only`, seed 1, 365 days | 1,460 ticks; opening 21,086,000¢; terminal 16,179,536¢; **−4,906,464¢** | No positive standard crops-only margin. |
| Shipped `scripted_farm_year`, seed 1 | 1,460 ticks; **−470,673¢**; crop sales 733,704¢; final hash `da2eef6f…` | Matches committed reference, but final `elevator` is null and only plant/harvest orders exist: no haul occurred. |
| Full-cost standard crop probe | Plant, fertilize, spray, irrigate attempts, harvest, dry and direct sale; **−4,265,125¢** | Includes seed, fertilizer, chemical, fuel, repairs, drying, marketing friction, water right and rent; excludes freight because the haul path crashes. |
| Full-cost `realism_v1` crop probe | Raw **+1,216,158¢** | Not valid profitability evidence: purchased seed remains in inventory after planting, zone status/scouting are blind, and no freight occurred. |
| Haul completion | `haul_load` → `activate_work_order` → phase advance throws `TypeError: invalid work order transition: complete -> failed` | Critical end-to-end logistics blocker. |
| Limit order | Returns `NOT_SIMULATED`, then sells a 2,622 bu, 32.6%-moisture lot at Night for 1,208,742¢ with no drying/freight posting | Critical settlement bypass and false tool contract. |
| Drying | `rateCentsPerBu:0` dries 2,622 bu to 2,079 bu at 15% for **0¢** | Caller-controlled drying economics. |
| Standard hash parity | Implicit standard and explicit canonical standard hash equal | Prior comparability finding is fixed. |
| Existing tests | **132 pass, 0 fail** across 14 relevant files | Current suite misses the haul double-settlement and Night limit-fill defects. |

## Stage documents

| Document | Stage | Bottom line |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | Standard reads work; crop guide and `corn_early` moisture forecast are incomplete; realism stands are not observable. |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition | Catalog-backed ordering and delivery work; standard catalog-wide supply shocks do not advance. |
| [stage-3-work-orders.md](stage-3-work-orders.md) | Work orders | Crop orders complete, but auto-binding can choose an unsuitable machine and haul settlement is duplicated. |
| [stage-4-tending.md](stage-4-tending.md) | Tending | Standard scouting/spray/water/tillage work; realism scouting returns `NO_CROP`. |
| [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md) | Harvest and storage | Standard harvest/drying works; drying is caller-priced; zoned seed and lot provenance are wrong. |
| [stage-6-marketing.md](stage-6-marketing.md) | Marketing | Direct spot sale works; elevator logistics crash; limit/contract paths bypass constraints. |
| [stage-7-profit.md](stage-7-profit.md) | Profit | No positive standard crop-only result; freight-inclusive profitability cannot be verified until haul is fixed. |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | Exact source/symbol fixes, regression tests and full prior-finding status table. |

## Highest-priority open issues

1. **V5-01 Critical:** haul completion is applied twice and crashes the run.
2. **V5-02 Critical:** limit orders fill at Night through raw `sellSpotLot`, bypassing drying, grade, delivery and freight while returning `NOT_SIMULATED`.
3. **V5-03 Critical:** no positive standard crops-only 365-day margin is demonstrated; the required freight-inclusive path is blocked.
4. **V5-04 High:** fresh standard spot sales opt out of delivery, so the scripted driver's `scheduleHaul:true` does not haul.
5. **V5-05 High:** caller-controlled drying permits zero-cost drying.

## Verification limits

The unmodified haul path throws before elevator settlement, so a complete freight-inclusive season could not be executed. `settle_elevator` and contract settlement were therefore source-verified, not runtime-probed end-to-end. A temporary `tsc --noEmit` attempt was blocked by `/tmp` exhaustion while installing type definitions; this is an environment limitation, not a reported source type error. The 132 relevant existing tests passed.
