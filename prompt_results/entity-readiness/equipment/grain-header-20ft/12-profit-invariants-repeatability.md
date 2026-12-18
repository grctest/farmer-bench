# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable.** Source confirms the state seams and once-key/horizon machinery needed for a two-season run, but no fixed-seed dispatcher probe was performed (operator forbade tests/probes), so neither header profitability nor terminal-state success can be claimed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `runTick` checks invariants at tick boundaries | source-verified | `engine/tick.ts#runTick` + `CANONICAL_SYSTEM_ORDER`; season cadence night-only via `facade.ts#endPhase` | pass |
| `assertStateInvariants` runs on post-invoke state | source-verified | `runner/dispatcher.ts#1620` | pass — Resolved since prior audit |
| `buildObservation` publishes header state, alerts, deadlines | source-verified | `observe.ts#buildObservation`; `observe-alerts.ts` machine/lodging/cold blocks | pass |
| `postLedgerEntry` posts once with once-keys | source-verified | `ledger.ts#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; repair/purchase/sale callers | pass |
| `scoreFarmRun` counts remaining-fleet resale + disposal | source-verified | `scoring.ts#780`; `machineBookValueCents` gain/loss | pass |
| Year rollover preserves condition/resale/loss history | source-verified | `withRecomputedResale`, `machineLaidUpForYear` year comparison, `dayOrdinal` 365-day arithmetic | pass |
| 365-day horizon / lead-time window feasibility | source-verified arithmetic | `equipmentLeadTimeDays` 7 (in-season) ≤ 365; winter wheat 730-day harvest horizon flagged (`registry-work-order-harvest.ts#harvestHorizonDaysForCrop`) as a disclosure | pass/no impossibility within one year |
| Fixed-seed 365-day run reaches terminal state profitably | — | no probe executed (operator instruction) | **not verifiable** |
| Second-season wear/resale/storage memory economically durable | — | no probe executed | **not verifiable** |
| Guard paths fail safely in a live run | — | source guards only | **not verifiable at runtime** |

## Complete trace / reconciliation outline (source-only)

Acquisition (new 2,800,000¢ or used 1,470,000¢ or 63,000¢/mo lease) → 7-day queued delivery (`MACHINE_DELIVERED`) → mount on combine with 1 h switch (`HEADER_SWITCH_HOURS`) → capacity from 6.1 m × 8 kph (`planForZoneRequest`) → harvest lot with `combineLossFromSettings`/`headerMismatchOutcome` (18%) and `storageCapacityAvailable`/`UNSAFE_STORAGE` gates → fuel (`machineFuelBurnL`), wear (`applyMachineWear`, header curve), service (`runScheduledMaintenance`) → repair (`repair_machine`, once-keyed) → lay-up (`lay_up_machine`, 8,500¢) and storm/cold damage → resale/auction (`resaleValueAtCondition`, `auctionRealisedGrossCents`) → NAV (`scoreFarmRun`). Guards: grounded/laid-up/delivered checks in `resolveFleetBinding` and `machineCapabilityVerdict` (except the activation header gap GH-03). All state seams persist through `runTick`/`buildObservation`/`postLedgerEntry`/`assertStateInvariants`.

**Economic conclusion: not established.** The only source arithmetic available is the used-unit NAV cliff (609,000¢ vs 1,470,000¢ paid) and the graded-lot price/loss path; neither a scripted reference nor one seed can prove header profitability. Technical support is therefore reported separately from economic viability.

Findings touching this stage: GH-USED-NAV (Medium), GH-03 (High), GH-LOSS-SPEED / GH-SETTINGS / GH-LOSS-INPUT (Medium), GH-HEADER-FUEL-LOAD (Low).
