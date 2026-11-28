# Stage — Application mechanics (compost (Finished compost, 4,200¢/acre))

`applySoilAmendment` persists a bounded dated record and publishes uptake 1.04, water +0.08, N and 365-day duration. Factors are consumed each tick by Night agronomy and soil-N flux, so the effect reaches real crop/soil state rather than a notice.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Handler | applySoilAmendment (soil-amendments.ts:142-240) | source-verified | present |
| Uptake/water factors | amendmentUptakeFactor (:342), amendmentWaterFactor (:358) → agronomy.ts | source-verified | present |
| N credit per tick | crop-nutrients.ts#amendmentNitrogenCreditPerTick (38-54) → applyNutrientFlux | source-verified | present |
| Duration record | durationDays/untilYearIndex (:202-203), amendmentEndOrdinal (:112) | source-verified | present |

## End-to-end trace

- **Public tool/action:** `apply_soil_amendment` with `amendmentId`/`amendment_id` alias (registry/soil-amendments.ts:21-47).
- **Registration/availability:** `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:578) is the single ordered registry; `providerVisibleTools` (:736) and `exportToolSchemas` (:802) expose the provider surface; `availableToolsForState` (:714) applies the state/phase predicate and `findTool` (:674) resolves names. The dispatcher (`invokeTool`, src/farmbench/runner/dispatcher.ts:835; `availableToolsForState` call at :496) validates (`validateToolArgs`) and normalizes (`normalizeToolArgKeys`) arguments before dispatch. Schema is closed via the fallback map.
- **Handler:** Validates field/id/record cap/cash/duplicate stamp, computes cost with stacking penalty (:148-188).
- **Engine mutation:** Adds `AmendmentRecord` to `field.amendments`; posts one cash/fertilizer ledger entry (:206-231).
- **Scheduler/Night:** `amendmentUptakeFactor`/`amendmentWaterFactor` consumed in agronomy; N via `postLedgerEntry` (src/farmbench/engine/ledger.ts:141) posts balanced debit/credit entries once and `accountBalanceCents` (:203) derives cash from the ledger; `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:106) runs at commit boundaries; `runTick` (src/farmbench/engine/tick.ts:80) advances four phases/day and Night systems (src/farmbench/engine/finance/lending-night.ts, src/farmbench/engine/scheduler/index.ts) run settlement; `scoreFarmRun` (scoring.ts:968), `computeNav` (:757) and `computeDetailedNav` (:1484) consume persisted state.
- **Persisted state/invariants:** `untilDay` capped at 730 while `durationDays` holds authored span; `postLedgerEntry` (src/farmbench/engine/ledger.ts:141) posts balanced debit/credit entries once and `accountBalanceCents` (:203) derives cash from the ledger; `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:106) runs at commit boundaries; `runTick` (src/farmbench/engine/tick.ts:80) advances four phases/day and Night systems (src/farmbench/engine/finance/lending-night.ts, src/farmbench/engine/scheduler/index.ts) run settlement; `scoreFarmRun` (scoring.ts:968), `computeNav` (:757) and `computeDetailedNav` (:1484) consume persisted state.
- **Observation:** `get_amendment_status` reports active factor values.
- **Ledger/NAV:** At-most-once posting; cost = max(1, round(acres×price)) + optional penalty.

## Related findings

- F window (no timing gate).

## Resolved / now-fixed since prior audit

**Confirmed already fixed (source-verified pass):** the long-duration expiry work is present — `durationDays`, `untilYearIndex`, `amendmentDurationDays` and `amendmentEndOrdinal` (soil-amendments.ts:94-130) keep a 730-day record from shrinking to the 730-capped `untilDay` stamp. No stale finding was newly resolved in this re-run; the findings indexed in `findings-and-fixes.md` remain open in current source.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, full check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
