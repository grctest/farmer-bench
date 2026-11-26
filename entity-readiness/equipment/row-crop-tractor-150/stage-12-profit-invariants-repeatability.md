# Stage 12 — Profit, invariants and repeatability

**Stage verdict:** Partially functional. Evidence `source-verified` / `committed-artifact`; runtime `not re-probed`; economic viability **not verifiable**.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| One fixed-seed 365-day year reconciles purchase/lease, fuel, maintenance, repair, lay-up, sale | `buy_machine` `machinery.ts:309-506`; `refuel` `machinery-logistics.ts:182-472`; `runScheduledMaintenance` `machinery-system.ts:1139-1235`; `repair_machine` `machinery-repair.ts:39-295`; `lay_up_machine` `machinery-logistics.ts:705-810`; `sell_machine` `machinery.ts:511-632` | `source-verified` | Executed / Settled | Pass at the code-path level; no runtime run asserted |
| Hours, condition and service clock persist across a tick and a second season | `applyMachineWear:machinery.ts:175-198`; `lastServiceEngineHours` stamped at service (`machinery-system.ts:1193`); `layUpYearIndex`/`coldExposureCount` reset by year (`machinery-system.ts:1098-1101`); `runTick` invariant check `tick.ts:102-104` | `source-verified` | Settled & durable | Pass (source-level; second season not probed) |
| Guard paths fail safely (mud, frost, empty tank, breakdown, cold start) | multipliers `machinery.ts:95-118`, grounding `:401-403`, fuel floor `:912-932`, breakdown `machinery-system.ts:204-247`, cold start `machinery.ts:997-1004` | `source-verified` | Repeatable | Pass; cold-start **readout** inverted (`RC150-002`) |
| `assertStateInvariants` includes the asset | `state/invariants.ts:795,842,896-905`; `runTick:tick.ts:102-104` | `source-verified` | Settled | Pass |
| `scoreFarmRun` includes asset and costs | `scoring.ts#navBreakdown:461-464` machinery `resaleValueCents`; `receivables` `:488`; 0.75 forced-liquidation haircut `:658`; `scoreFarmRun` aggregation `:549-593` | `source-verified` | Settled | Pass |
| Technical support separate from economic viability | source-only audit; no dispatcher probe | `source-verified` (method) | Repeatable & economical | Technical Partially functional; economic **Not verifiable** |

Source-derived arithmetic (no runtime implication, seed 7 / `standard` / canonical opening): new purchase 7,000,000¢ + 7-day lead; used purchase 3,675,000¢ at condition 58 / 2000 h; lease 157,500 × 12 = 1,890,000¢. A 250 L tank at 14 L/h gives ~17.9 h of field work per full fill (245 L usable above reserve). A single 1000 L yard delivery at 120¢ + 15¢/L with 5% bulk = `1000 × 135 × 0.95 = 128,250¢`. An 8500¢ lay-up and a 12,000¢ + 2% service fee are fixed debits. These figures do **not** establish an entity-specific profit; the published reference year is a whole-farm scripted result (`README.md:3-5`, `CHANGELOG.md`), not a 150-hp-tractor P&L.

## Full end-to-end trace

- **Public tool / exact schema:** full lifecycle actions enumerated in stages 1–11; no standalone "run season" tool for this entity.
- **Registration / availability predicate:** all relevant tools in `TOOL_REGISTRY` exactly once (`registry.ts:380-441`), exported to providers (`providerVisibleTools:520-522`, `exportToolSchemas:586-615`), phase-filtered (`toolsForPhase:480-483`) and state-filtered (`availableToolsForState:498-517`).
- **Handler:** handlers mutate state synchronously via `applyEffects` or immutable spreads; idempotency keyed by dispatcher `callId` (`dispatcher.ts:1150-1151`).
- **Engine mutation / scheduler / Night caller:** `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) puts `scheduler` before `machinery`, then `finance`, `scoring`, `observation`; machinery Night branch `machinery-system.ts:301-314`; `runTick` advances the clock and asserts invariants (`tick.ts:95-105`).
- **Persisted state + invariants:** machine/ledger/scheduled/inventory state survive tick and year boundary; `assertStateInvariants` is the post-tick gate; `scoreFarmRun` reads persisted NAV buckets.
- **Observation / alert:** `buildObservation` publishes machine fuel reserve (`observe.ts:127-141`), service hours (`observe.ts:833`), `machineSlots` (`observe.ts:1305`), deadlines and opportunities (`observe.ts:1731,1752`); several machine notices passive (`RC150-007`).
- **Ledger / NAV settlement:** all money flows go through `applyEffects`/`postLedgerEntry` and `accountBalanceCents` recomputation (`ledger.ts:132,194`); machinery NAV is the sum of `resaleValueCents` (`scoring.ts:461-464`) with forced liquidation haircut 0.75 (`scoring.ts:658`).
- **Callers / rollback / duplicates / units:** catalog prices and fuel quotes are catalog/state-derived, not caller-supplied; integer money invariants (`invariants.ts:896-905`); `assertSameSystemSet` prevents system subsets (`tick.ts:87-90`).
- **Unverifiable by construction:** no dispatcher probe was run, so "the dispatcher path succeeds", "a second season completes", and "this entity is profitable" are all labelled `not verifiable`, not failures or successes.

## Finding references

- `RC150-001`, `RC150-004`, `RC150-005`, `RC150-006`, `RC150-008`, `RC150-009`, `RC150-010`, `RC150-011` cap the technical score.
- Economic result: **Not verifiable** (source-only; no tractor-specific runtime/profitability evidence).
