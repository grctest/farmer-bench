# Heavy-rain crusting farmer — re-run audit (current source)

Re-run verdict: **PARTIAL — 3 current findings, 2 previously reported high-severity items fixed.** The two blocking defects that prevented an agent from executing and correctly timing a crust-driven replant are now resolved. The remaining findings are a stale morning rain accumulator, a hard-coded soil texture in a legacy helper, and a missing upper clamp on rolling recovery.

## Evidence legend
Evidence labels used throughout this folder:
- **[SRC]** source-verified — direct read of current `src/` and `lat.md/`.
- **[RT]** runtime-probed — read-only `bun`/`lat`/test command executed against the current tree.
- **[ART]** committed-artifact — value read from a checked-in fixture such as `tests/golden/noop-run.json` or the reference-year artifact.
No repository file was modified; every fix below is a prose proposal only. Fixed-seed lens; no live model provider was invoked.


## Previously reported, now resolved
| Prior finding | Current status | Evidence |
|---|---|---|
| F1 (High): field-level `plant` blocked the crust-thinned stand the engine accepts | **RESOLVED** — `src/farmbench/tools/registry-work-order-planting.ts:596-604` now treats `field.cropStand?.replantRecommended === true` as replantable alongside `stage === 'failed'`; the single `failedStand` gate also feeds `:1060` (`replant: true`), and no separate unguarded zone path remains | [SRC] |
| F2 (High): `get_replant_advice` fed raw run-day `plantingDay` to the trigger | **RESOLVED** — `src/farmbench/tools/registry/observability.ts:2479-2483` now converts with `janDayOfYearFromRunDay(plantingDay)`, matching `crop-zones.ts#cropWeatherStress` | [SRC] |

## Current findings (severity-ranked)
1. **Medium** — morning rain accumulators lag one phase, so `get_replant_advice` can read a stale 48 h rain value before the stand is lost. [SRC]
2. **Low** — `timing-curves.ts#crustingStandFactor:227-230` hard-codes loam; the fallback accumulator in `crop-zones.ts:1435-1437` is ad-hoc. [SRC]
3. **Low** — rolling-recovery ratio divides by `Math.max(0.01, 1 - oldLossPct / 100)` with no upper clamp on recovered emerged plants. [SRC]

## What works (no fix)
Seeded rain events of crusting intensity, the calibrated 20-35% loss curve consumed by the engine, alerts with `enablingTool: 'get_replant_advice'`, trafficability gating field work, emergence loss feeding yield, and second-seed replant economics. [SRC]

## Document index
`stage-1-orientation.md` … `stage-7-profit.md`, `findings-and-fixes.md`.

## Audit limits
No live provider and no full profit-delta season were measured in this re-run; the golden/reference gates are blocked by unrelated committed-artifact drift. [RT] + [ART]
