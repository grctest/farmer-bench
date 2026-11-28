# Stage — Best and worst use (crop protection SKUs)

Under-rate trains resistance; streaky setup loses efficacy; fresh sub-threshold scouting and extreme same-mode resistance refuse booking. In `standard` mode pollinator/hazard reasons are priced, not hard-blocked; `strict` hard-blocks (finding F-02).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Strict mode | field-work.ts:186 description; work-order-planning.ts:405 | source-verified | present |
| Resistance limit | agronomy.ts:393; pests.ts:841 | source-verified | present |
| Setup efficacy | field-work.ts:186 (nozzle/pressure/boom/water volume) | source-verified | present |

## End-to-end trace

- **Public tool/action:** `spray_field` with optional `strict`/`strictLabelMode`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Label check classifies price-only vs hard-block.
- **Engine mutation:** Resistance/efficacy write on completion.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Exact violation set not disclosed pre-booking (F-02).
- **Ledger/NAV:** Violation priced in standard mode.

## Related findings

- F-02 (strict-label opt-in).

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
