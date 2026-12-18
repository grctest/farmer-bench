# Stage 5: Effect on persisted state

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | No tool exposes the effect; it runs inside the Night pass. |
| Reachable | PASS | Reachable whenever the rule is bound, the asset is serviced and powered, a targeted herd is below 100 health, and tonight is a frost night (`frost` event active or seeded `tMinC <= 0`). |
| Executed | PASS | `applyAutomationEffect(state, 'ventilation_controller', ...)` dispatches to `autoVentilation`. |
| Effective | PASS | Each targeted herd's `healthPct` rises by 0.5, capped at 100; the changed state is returned and the asset wears one point. |
| Observable and recoverable | PASS | The effect is visible in herd health, welfare and NAV; the `AUTOMATION_VENTILATION_DONE` notice records it; a capped herd produces no note and no wear. |
| Settled and durable | PASS | `healthPct` is persisted herd state, bounded 0..100 by `invariants-livestock.ts#assertLivestock`. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12. |

## Trace

| Link | Exact source |
|---|---|
| Effect switch | `automation-effects.ts#applyAutomationEffect`, `case 'ventilation_controller': return autoVentilation(state, clock, linkedId, seed)` (lines 1018-1019) |
| Effect body | `automation-effects.ts#autoVentilation` (lines 547-594) |
| Frost predicate | `automation-effects.ts#heaterFrostTonight` (lines 532-545): `isEventActive(state.events, 'frost', clock.ticks)` OR `weatherForStateRead(...).tMinC <= AUTO_HEATER_FROST_C` where `AUTO_HEATER_FROST_C = 0` (line 524) |
| Target scope | `automation-effects.ts#scopedHerds(state, linkedId, herd => herd.housing !== 'range')` (lines 90-99, 567-571) |
| Mutation | `healthPct = Math.min(100, (herd.healthPct ?? 100) + 0.5)` (line 580) |
| No-op guard | unchanged herd returns the same state and empty notes when capped (line 578); no targets returns `{ state, notes: [] }` (line 572) |
| Wear | `automation.ts#executeAutomationAsset` -> `useAutomationAsset` only when `didWork` |
| Persisted state | `state.livestock[].healthPct` |
| Invariant | `invariants-livestock.ts#assertLivestock` (healthPct 0..100) via the hub |
| Downstream read 1 | `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (health ratio, lines 341-350) -> `scoring.ts#environmentalQualityBreakdown` herd-condition bucket (lines 670-678) -> NAV |
| Downstream read 2 | `src/farmbench/engine/livestock-welfare.ts#welfareHealthScore` = `round(health * 0.2)` (lines 59-61) -> `herdWelfare`/`welfareIndex` |
| Downstream read 3 | `src/farmbench/engine/livestock-tick.ts#adjustedHealthPct` (next tick's thermal/disease/care deductions start from the persisted value) and mastitis risk at line 1074 |
| Evidence class | source-verified |

## Entity-specific checks

- **Real variable, not a message.** The effect writes `healthPct` on `HerdState`; the `AUTOMATION_VENTILATION_DONE` note is in addition to, not instead of, the mutation.
- **Honest no-ops.** Warm Night: `AUTOMATION_VENTILATION_IDLE` with `set_automation` as enabling tool, state unchanged. Frost Night with no eligible herd: unchanged, no note. Capped herd: unchanged, no note, no wear.
- **Bounded.** The cap is 100 and the invariant rejects anything above it; 0.5 per Night is small but persists into the next tick and NAV.
- **Downstream consumption is state-based.** `livestockNavValueCents` reads `herd.healthPct` relative to the opening herd, not a caller label; the welfare score reads the same field; the next livestock tick starts from the persisted value.
- **Not notice-only.** This asset is classified `night_effect` in `AUTOMATION_ASSET_EFFECTS`; unlike `security_camera`/`generator_auto_transfer` its Night effect changes state.

## Notes (not ranked findings)

- The magnitude is one fixed 0.5 per Night regardless of head count, species, housing quality or asset condition. It is a small recovery nudge, not a thermal-stress mitigation (the airflow seam is F-VC-10).
- The effect runs in the scheduler system, before the livestock system in the same Night, so the livestock tick sees the raised value rather than overwriting it.

## Findings

No stage-specific finding. Downstream scoping issues are F-VC-03 (rule scope) and F-VC-11 (range-herd targeting).

Back to the [pack index](README.md).
