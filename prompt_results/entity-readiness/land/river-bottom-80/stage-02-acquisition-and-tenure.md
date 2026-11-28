# Stage — Acquisition and tenure (river_bottom_80 (River bottom 80))

`buy_land`/`sell_land` use state-derived `parcelClosingCostsCents` (2%, parcel-transfers.ts:13,69), `parcelCostBasisCents`, `parcelCapitalGainCents`, `parcelSaleQuoteCents`, `parcelSaleNetCashCents` and post cash/NAV/mortgage once; owned parcels earn market value in `computeNav`, leased parcels contribute contracted rent.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Closing cost | parcel-transfers.ts#PARCEL_CLOSING_COST_PCT=2 (13) | source-verified | present |
| Sale economics | #parcelCapitalGainCents, #parcelSaleQuoteCents, #parcelSaleNetCashCents | source-verified | present |
| NAV | scoring.ts#computeNav (757), #computeDetailedNav (1484) | source-verified | present |

## End-to-end trace

- **Public tool/action:** `buy_land`, `sell_land` (registry/leases.ts / markets).
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** State-derived quote; tenure flag flips.
- **Engine mutation:** Cash/NAV/mortgage post once.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Tenure disclosed.
- **Ledger/NAV:** Capital gains account (ledger.ts).

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
