# Gate 09 — Settled and durable

Repairs, cleanup, refuel, energy, product sales, liabilities, insurance and NAV post
once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Dispatch derives an idempotency key per call so replays cannot double-post | `src/farmbench/runner/dispatcher.ts#invokeTool` (per `lat.md/navigation.md`) — committed-artifact |
| Registration/availability predicate | Per-event and per-construct stamps block duplicate condition/maintenance/energy effects | `src/farmbench/engine/infrastructure-assets.ts#lastStormDamageEventId`, `src/farmbench/engine/infrastructure-assets.ts#lastConstructWorkOrderId`, `src/farmbench/engine/automation-assets.ts#lastMaintenanceYearIndex` |
| Handler | Incident response settles bounded liability with containment rate; insurance playbook link exists | `src/farmbench/engine/emergency-response.ts#respondToIncident`, `src/farmbench/engine/emergency-response.ts#incidentContainmentRate`, `src/farmbench/engine/non-crop-insurance.ts#INCIDENT_PLAYBOOKS` |
| Engine mutation | Energy contracts settle at day 365 on metered season output; biogas revenue flat annual | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_SETTLEMENT_DAYS`, `src/farmbench/engine/diversified-enterprises.ts#BIOGAS_REVENUE_IS_FLAT` |
| Scheduler/Night caller | Night settlement passes post ledger entries once per night close | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Ledger, receivables, liabilities and year-indexed stamps persist across rollover | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Observation/alert | Duplicate completion cannot re-emit settled effects (stamps checked first) | `src/farmbench/engine/infrastructure-assets.ts#lastFloodDamageEventId` |
| Recovery action | Second repair/protect claim on already-restored state is a priced no-op, not a second credit | `src/farmbench/engine/infrastructure-assets.ts#SANDBAGGING_COST_CENTS` |
| Buyer/disposal gate | Auction settlement is a pure function of realised gross (deterministic under replay) | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Opening and terminal NAV scored on both holding and forced-liquidation bases; invariants asserted on Night close | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional
Evidence class: source-verified (dispatcher idempotency: committed-artifact via design doc)
