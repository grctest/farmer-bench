# Stage 12 — Profit, invariants and repeatability

**Stage verdict:** Partially functional for technical support; economic viability **Not verifiable** from source-only evidence without a fixed-seed dispatcher run. State/invariants/scoring seams are source-wired; the economic result for this entity is not established.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| 365-day / 1460-tick horizon and phase clock | `engine/clock.ts#PHASE_WINDOWS`, `core/calendar.ts#DAYS_PER_CROP_YEAR/TICKS_PER_CROP_YEAR`; `engine/tick.ts#runTick` | `source-verified` | Repeatable | Pass (contract) |
| Tick persistence + invariant gate | `engine/tick.ts#runTick` (runs systems then `assertStateInvariants`); `engine/facade.ts#endPhase/#snapshot`; `engine/state/invariants.ts#assertStateInvariants:...` | `source-verified` | Durable | Pass — machine state serialized and re-validated each tick/snapshot read |
| Scoring includes machinery asset and costs | `engine/scoring.ts#computeDetailedNav:461-462,549,571`; `FORCED_LIQUIDATION_HAIRCUTS.machinery 0.75` (`:658`); ledger accounts `equipment`, `rent`, `repairs`, `fuel`, `contractor_expense` | `source-verified` | Settled | Pass — purchase/lease/fuel/repair/lay-up/sale debits all flow through the ledger into cash/NAV |
| Hours/condition/service clock persist across a year boundary | `machine.engineHours`, `lastServiceEngineHours`, `condition`, `layUpYearIndex`, `coldExposureCount` stored on machine; `dayOrdinal` uses `yearIndex*365+day` (`engine/machinery.ts:367-376`) | `source-verified` | Repeatable | Pass (state-level); second-season runtime not probed |
| Guard paths fail safely | stages 3/6/8/11: `machineGrounded`, `dry`, `coldStartFailureRisk`, `breakdownHazard`, `PARTS_UNAVAILABLE`, `SALE_REQUIRES_LIEN_RELEASE` | `source-verified` | Repeatable | Pass with the gaps `UT75-002`, `UT75-005`, `UT75-007`, `UT75-008` |
| Fixed-seed 365-day run reaches terminal state without harness faults | dispatcher/systems present (`runner/dispatcher.ts`, `engine/systems.ts`, `engine/tick.ts`) | `source-verified` architecture only | Repeatable | **Not verifiable** — no runtime probe authorized; `runtime-probed` evidence absent |
| Tractor-attributable profit | purchase `2,800,000`¢ / used `1,470,000`¢ / lease `63,000`¢/mo; fuel 7 L/h; maintenance/repair/lay-up; resale/auction net | `source-verified` prices; `committed-artifact` generic reference | Economic | **Not verifiable** — reference profitability (seed 3) is a whole-farm scripted result, not a tractor-only P&L; no tractor-specific lens in the 113 published counterfactuals (`lat.md/validity-evidence.md`) |

## Full end-to-end trace

- **Public tool / exact schema:** the full tractor surface (stages 1-11) is exposed via generated closed schemas; no additional profit tool. `get_observation`/`get_machinery_status` close the loop for the agent.
- **Registration / availability:** `TOOL_REGISTRY` uniqueness asserted (`tools/registry.ts:432-441`); `providerVisibleTools` hides only placeholders (none among tractor tools); `availableToolsForState` applies phase and domain predicates only.
- **Handler:** handler-level single-writer mutations cited across stages; `invokeTool` enforces round budget, bankruptcy gate, idempotency (`runner/dispatcher.ts#invokeTool:798`, `#invokeToolCore:881`), validation (`:1154-1179`) and transactional batch rollback (`#invokeBatch:1557`, `runner/session-snapshot.ts`).
- **Engine mutation:** synchronous handlers + Night systems (`machinery`, `finance`, `scheduler`); canonical system order enforced (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `assertSameSystemSet`).
- **Scheduler / Night caller:** `createMachinerySystem` every tick; `runScheduledMaintenance`/`applyMachineLayUp`/`applyMachineColdExposure` at Night (`machinery-system.ts:301-314`); `machineryLeaseNight` in finance Night (`obligations-night.ts:335-380`).
- **Persisted state + invariants:** `assertStateInvariants` on every tick and persisted read (`engine/facade.ts`, `persistence/persisted-json.ts#parsePersistedState`); machine ID uniqueness (`invariants.ts:795,842`), money bounds (`:896-902`), condition bounds (`invariants-extra.ts:644-669`); snapshots hash-chained (`persistence/snapshot-storage.ts`).
- **Observation / alert:** `buildObservation`/`observe-views.ts` project machine status, notices, deadlines, opportunities; provider prompt cheat-sheet names machine work-order args (`lat.md/providers.md`).
- **Ledger / NAV settlement:** `postLedgerEntry` balanced postings; `applyEffects` recomputes `finance.cashCents` from ledger (`engine/effects.ts:104-115`); `scoreFarmRun` dual-basis NAV includes machinery at `resaleValueCents` with `0.75` forced-liquidation haircut; `terminalSettlementPayout` only on forced-liquidation basis (`engine/scoring.ts`).
- **Callers / rollback / duplicates / units:** idempotency key combines `callId` with content hash of tool+args+phase+round (`lat.md/tools.md`, dispatcher); batch rollback snapshots every mutable seam; all money safe-integer cents; seed published once at `createRun` so auction/fuel draws are reproducible.

## Persona reconciliation (source-derived, not runtime)

With seed 7 / `standard` / canonical opening / 365 days, a careful tractor year would: keep the opening 75-hp unit serviceable (condition 65 → service before condition <40 grounding), refuel from the 2,000 L yard tank with the 5 L reserve, winter-diesel before freeze, lay up via `lay_up_machine` (8,500¢) before the cold-soak window, and sell at the engine quote or auction the listing net of 3% + 15,000¢. Every one of those steps has a live handler and ledger posting. What **cannot** be concluded from source alone: that the resulting tractor-attributable margin is positive, that the second-season service clock survives a real two-year replay, or that a dispatcher run reaches terminal state without faults. Those require a runtime probe, which was not authorized here.

## Finding references

- `UT75-005` — service interval not hard-gated / 500 km unwired (Medium).
- `UT75-007` — lay-up not a work gate (Medium).
- `UT75-010` — used-unit NAV basis mismatch (Medium).
- `UT75-002`, `UT75-003`, `UT75-001` — High findings carried from earlier stages.
