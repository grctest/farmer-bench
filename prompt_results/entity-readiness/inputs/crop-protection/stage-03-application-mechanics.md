# Stage — Application mechanics (crop protection SKUs)

The live handler is `applySprayWorkOrder` (crop-operations.ts:970), not the prompt's `applySpray`. `resistanceFactorAfterSpray` lives in application-constraints.ts:1527. Label/PHI/REI/plant-back/buffer are state-derived hard gates; the pass mutates resistance and efficacy and debits inventory.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Handler | crop-operations.ts#applySprayWorkOrder (970) | source-verified | present |
| Resistance | application-constraints.ts#resistanceFactorAfterSpray (1527); agronomy.ts:393; pests.ts:841 | source-verified | present |
| Label gates | tools/work-order-label-checks.ts#applySprayLabelChecks (91) | source-verified | present |
| Zone efficacy | spatial-nutrients-spray-health.ts#applySprayToZones (812) | source-verified | present |

## End-to-end trace

- **Public tool/action:** `spray_field` work order (registry/field-work.ts).
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Binding requires sprayer_applicator+wps_handler certs and spray_hand specialty; otherwise queued.
- **Engine mutation:** Work order completion debits chemical inventory, writes resistance/efficacy.
- **Scheduler/Night:** Bind/queue with `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Scouting threshold and resistance disclosed.
- **Ledger/NAV:** Application cost posted once.

## Related findings

- F-01 (stale symbol).

## Resolved / now-fixed since prior audit

**Confirmed hardened:** per-mode spray resistance is published once from agronomy and consumed by `sprayThresholdBlock` and scouting advice; spray residues survive work-order settlement. These prior findings are closed in current source.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
