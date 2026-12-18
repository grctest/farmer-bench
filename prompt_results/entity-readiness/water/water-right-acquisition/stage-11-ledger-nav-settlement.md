# Stage 11 — Ledger, NAV and settlement

**Verdict: Fully functional** (with WRA-3 caveat) · Evidence class: **source-verified**.

Purchase, irrigation, winterisation and water-ops post balanced ledger entries once; denied irrigation posts no cash; `usedMl`, soil water and events update at completion. Water assets/obligations are not separately priced in NAV, but their cash effects enter through the shared ledger.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| `postLedgerEntry` owner | `ledger.ts#postLedgerEntry` | source-verified |
| Purchase posts once (`land`/`cash`) | `tools/registry/water.ts:462-480` | source-verified |
| Irrigation energy posts once (`utilities`/`cash`) | `water-rights.ts:2073-2089` | source-verified |
| Denied irrigation posts no cash | `water-rights.ts:1745-1795`, `1854` | source-verified |
| Winterisation 6,000¢ once at creation | `registry-work-orders.ts:2523-2553` | source-verified |
| Frost arm 18,000¢ at arm time | `water-operations.ts#armFrostProtection:424-449` | source-verified |
| Burst 65,000¢ idempotent | `infrastructure.ts#repair_burst_pipe:688-705`; `water-rights.ts#clearBurstFromField` | source-verified |
| Night caller | `labor-system.ts:546` → `advanceWaterOpsNight`; `crop-completion.ts:1769` → settlement | source-verified |
| NAV/scoring consumes cash/ledger | `scoring.ts#computeNav`, `#scoreFarmRun` (cash/obligations buckets) | source-verified |

## Complete trace

- **Public tool/action + schema**: `buy_water_right`, `irrigate_field`, `winterise_irrigation`, `repair_burst_pipe`, `manage_water_ops`.
- **Registration/availability**: each registered once in its domain group.
- **Handler**: handlers return replacement state with ledger + finance cash changes; denials return original state.
- **Engine mutation**: right `usedMl`, `irrigationEvents`, field soil water, field winterisation/burst stamps, waterOps frost arms.
- **Scheduler/Night caller**: `advanceWaterOpsNight` resolves due frost arms; scheduler completes irrigation/winterise orders.
- **Persisted state/invariants**: `assertStateInvariants` via `runTick` (`tick.ts:109-118`) and `assertWater`/`assertWaterOpsState` at boundaries.
- **Observation/alert**: notices `IRRIGATION_CAPACITY_CLAMPED`, `IRRIGATION_OVERAPPLICATION`, `PIVOT_UNIFORMITY`, `WATER_CALLER_INPUT_IGNORED`, `FROST_PROTECTION_RESULT`.
- **Ledger/NAV settlement**: balanced entries; holding runs post no terminal settlement (`season/attempt.ts#terminalSettlementPosting` forced basis only).
- **Exact source symbol**: `ledger.ts#postLedgerEntry`, `water-rights.ts#applyIrrigateCompletion`, `water-operations.ts#armFrostProtection`, `infrastructure.ts#repair_burst_pipe`.

## Finding

**WRA-3 (Medium)** also affects settlement: the queued winterisation path can post the 6,000¢ fee twice before completion. All other posting paths are single-post and idempotent.
