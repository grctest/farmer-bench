# Stage — Seed expense and the enterprise budget (flower_seed_and_plugs)

`seedCostCentsPerAcre`, `cropEconomicIndicators`, `provenanceGaps` and `grossRevenueCentsPerAcre` derive expense/revenue from source; flowers use a bunch basis, not an oilseed bushel basis; posting is once per order/delivery.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Seed expense | catalog/economics.ts#seedCostCentsPerAcre | source-verified | present |
| Bunch basis | #grossRevenueCentsPerAcre / flower cutting plan | source-verified | present |
| Indicators | #cropEconomicIndicators, #provenanceGaps | source-verified | present |
| Posting | postLedgerEntry once per order/delivery | source-verified | present |

## End-to-end trace

- **Public tool/action:** `get_seed_population`, lot tools.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Engine-derived economics.
- **Engine mutation:** Lot value persists.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Basis disclosed.
- **Ledger/NAV:** Seed expense once; `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
