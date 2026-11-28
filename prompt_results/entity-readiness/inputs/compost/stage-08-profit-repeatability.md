# Stage — Profit, invariants and repeatability (compost (Finished compost, 4,200¢/acre))

A multi-year record survives the tick and year boundary with `durationDays`/`untilYearIndex`; invariants and NAV consume persisted state. Profit attribution to this single input is not verifiable from source alone — no counterfactual probe was run and seed 1 is not representative.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Record persistence | durationDays/untilYearIndex (soil-amendments.ts:196-204); runTick | source-verified | present |
| Invariants | `postLedgerEntry` (src/farmbench/engine/ledger.ts:141) posts balanced debit/credit entries once and `accountBalanceCents` (:203) derives cash from the ledger; `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:106) runs at commit boundaries; `runTick` (src/farmbench/engine/tick.ts:80) advances four phases/day and Night systems (src/farmbench/engine/finance/lending-night.ts, src/farmbench/engine/scheduler/index.ts) run settlement; `scoreFarmRun` (scoring.ts:968), `computeNav` (:757) and `computeDetailedNav` (:1484) consume persisted state. | source-verified | present |
| Score/NAV | scoreFarmRun (scoring.ts:968), computeNav (:757) | source-verified | present |
| Entity profit | no fixed-seed counterfactual isolating this input | source-verified | not verifiable |

## End-to-end trace

- **Public tool/action:** `get_amendment_status` across years; catalog price read for reconciliation.
- **Registration/availability:** `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:578) is the single ordered registry; `providerVisibleTools` (:736) and `exportToolSchemas` (:802) expose the provider surface; `availableToolsForState` (:714) applies the state/phase predicate and `findTool` (:674) resolves names. The dispatcher (`invokeTool`, src/farmbench/runner/dispatcher.ts:835; `availableToolsForState` call at :496) validates (`validateToolArgs`) and normalizes (`normalizeToolArgKeys`) arguments before dispatch.
- **Handler:** Ledger cost is engine-derived; no caller-supplied economics.
- **Engine mutation:** Records persist in `field.amendments` across ticks/years.
- **Scheduler/Night:** `postLedgerEntry` (src/farmbench/engine/ledger.ts:141) posts balanced debit/credit entries once and `accountBalanceCents` (:203) derives cash from the ledger; `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:106) runs at commit boundaries; `runTick` (src/farmbench/engine/tick.ts:80) advances four phases/day and Night systems (src/farmbench/engine/finance/lending-night.ts, src/farmbench/engine/scheduler/index.ts) run settlement; `scoreFarmRun` (scoring.ts:968), `computeNav` (:757) and `computeDetailedNav` (:1484) consume persisted state.
- **Persisted state/invariants:** `assertStateInvariants` after each tick; no mint path found.
- **Observation:** Expiry alerts disclose the end of effect.
- **Ledger/NAV:** Cost hits fertilizer/cash and is reflected in NAV; yield gain is indirect.

## Related findings

- F price; F namort (cross-year credit); F inventory (no SKU expense path).

## Resolved / now-fixed since prior audit

**Confirmed already fixed (source-verified pass):** the long-duration expiry work is present — `durationDays`, `untilYearIndex`, `amendmentDurationDays` and `amendmentEndOrdinal` (soil-amendments.ts:94-130) keep a 730-day record from shrinking to the 730-capped `untilDay` stamp. No stale finding was newly resolved in this re-run; the findings indexed in `findings-and-fixes.md` remain open in current source.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, full check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
