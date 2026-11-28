# Stage — Interaction with the enterprise (compost (Finished compost, 4,200¢/acre))

The published effect reaches yield/quality/water/N: uptake and water factors are read in Night agronomy and N is integrated through `applyNutrientFlux`. Dependent reads consume persisted field records.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Yield path | agronomy.ts uses amendmentUptakeFactor (:1271) | source-verified | present |
| Water path | agronomy.ts uses amendmentWaterFactor (:1506) | source-verified | present |
| N path | crop-nutrients.ts#amendmentNitrogenCreditPerTick → applyNutrientFlux | source-verified | present |
| Caller truth | factors read from `field.amendments`, not caller labels | source-verified | present |

## End-to-end trace

- **Public tool/action:** No direct tool; effect via persisted records consumed at settlement.
- **Registration/availability:** Night agronomy system registered in `postLedgerEntry` (src/farmbench/engine/ledger.ts:141) posts balanced debit/credit entries once and `accountBalanceCents` (:203) derives cash from the ledger; `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:106) runs at commit boundaries; `runTick` (src/farmbench/engine/tick.ts:80) advances four phases/day and Night systems (src/farmbench/engine/finance/lending-night.ts, src/farmbench/engine/scheduler/index.ts) run settlement; `scoreFarmRun` (scoring.ts:968), `computeNav` (:757) and `computeDetailedNav` (:1484) consume persisted state.
- **Handler:** `applyCropNutrientUptake` (crop-nutrients.ts:187) consumes soil N pool adjusted by amendment credit.
- **Engine mutation:** Soil nutrient flux and crop quality persist each tick.
- **Scheduler/Night:** `runNightDomainPasses`/agronomy in `postLedgerEntry` (src/farmbench/engine/ledger.ts:141) posts balanced debit/credit entries once and `accountBalanceCents` (:203) derives cash from the ledger; `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:106) runs at commit boundaries; `runTick` (src/farmbench/engine/tick.ts:80) advances four phases/day and Night systems (src/farmbench/engine/finance/lending-night.ts, src/farmbench/engine/scheduler/index.ts) run settlement; `scoreFarmRun` (scoring.ts:968), `computeNav` (:757) and `computeDetailedNav` (:1484) consume persisted state.
- **Persisted state/invariants:** `postLedgerEntry` (src/farmbench/engine/ledger.ts:141) posts balanced debit/credit entries once and `accountBalanceCents` (:203) derives cash from the ledger; `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:106) runs at commit boundaries; `runTick` (src/farmbench/engine/tick.ts:80) advances four phases/day and Night systems (src/farmbench/engine/finance/lending-night.ts, src/farmbench/engine/scheduler/index.ts) run settlement; `scoreFarmRun` (scoring.ts:968), `computeNav` (:757) and `computeDetailedNav` (:1484) consume persisted state.
- **Observation:** `get_amendment_status` and `get_field_status` disclose the factor state.
- **Ledger/NAV:** Effect reaches yield/quality at harvest; no separate sale outlet for the amendment.

## Related findings

- F namort (latent N window); F dupn (two N helpers can disagree).

## Resolved / now-fixed since prior audit

**Confirmed already fixed (source-verified pass):** the long-duration expiry work is present — `durationDays`, `untilYearIndex`, `amendmentDurationDays` and `amendmentEndOrdinal` (soil-amendments.ts:94-130) keep a 730-day record from shrinking to the 730-capped `untilDay` stamp. No stale finding was newly resolved in this re-run; the findings indexed in `findings-and-fixes.md` remain open in current source.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, full check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
