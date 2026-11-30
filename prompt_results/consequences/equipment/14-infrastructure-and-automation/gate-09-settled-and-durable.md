# Gate 09 — Settled and durable

Repairs, maintenance, energy, liabilities, receivables and NAV post once and survive replay and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Ledger once | Single-post entries | src/farmbench/engine/ledger.ts#postLedgerEntry |
| NAV | NAV math | src/farmbench/engine/scoring.ts#computeNav |
| Forced NAV | Liquidation NAV | src/farmbench/engine/scoring.ts#forcedLiquidationNav |
| Score | Terminal scoring | src/farmbench/engine/scoring.ts#scoreFarmRun |
| Invariants | Replay assertions | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Energy settle | Metered settlement | src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts |
| Biogas | Biogas revenue | src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue |
| Digestate | Digestate application | src/farmbench/engine/diversified-enterprises.ts#applyDigestate |
| Annual maint | Maintenance posting | src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance |
| Tick | State carried forward | src/farmbench/engine/tick.ts#runTick |

Verdict: Pass — settlement is once-only and replay-durable by source chain.

Evidence class: source-verified
