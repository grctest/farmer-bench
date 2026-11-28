# Stage — Interaction with the enterprise (seed-* / variety ids)

Variety traits reach persisted stand sensitivities and GDD target; population reaches yield potential; dependent reads use persisted stand.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Variety sensitivities | crop-completion.ts:971-993 | source-verified | present |
| GDD target | clampVarietyGddTarget → createCropStand (crop-completion.ts:1016) | source-verified | present |
| Dependent reads | agronomy/observe read stored stand | source-verified | present |

## End-to-end trace

- **Public tool/action:** none direct.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Plant completion mutates stand.
- **Engine mutation:** Persisted CropStand.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** `get_field_status` discloses stand.
- **Ledger/NAV:** Yield settled at harvest via `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
