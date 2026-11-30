# Gate 09 — Settled and durable

Repairs, cleanup, energy, sales, receivables, liabilities, insurance and NAV post once and survive replay and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Ledger once | Single-post ledger entries | src/farmbench/engine/ledger.ts#postLedgerEntry |
| NAV | Written-down NAV math | src/farmbench/engine/scoring.ts#computeNav |
| Score | Terminal scoring | src/farmbench/engine/scoring.ts#scoreFarmRun |
| Invariants | Replay assertions | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Leak math | Once-only settlement shape | src/farmbench/engine/fuel-pricing.ts#fuelTankLeakSettlement |
| Fire idem | Per-fire cleanup invariant | src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup |
| Energy settle | Metered energy settlement | src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts |
| Power export | Export settlement | src/farmbench/engine/power-system.ts#settlePowerExport |
| Storm idem | Per-event damage stamps | src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS |
| MISSING — leak ledger caller | Containment/cleanup cents lack traced ledger post | MISSING — ledger caller of settlement |

Verdict: Partially functional — core settlement is once-only; leak cost posting is untraced (F-12-12).

Evidence class: source-verified
