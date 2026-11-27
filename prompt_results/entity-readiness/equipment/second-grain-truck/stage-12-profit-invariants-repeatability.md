# Stage 12 — Profit, invariants and repeatability

This stage reconciles a fixed-seed 365-day year with and without the second truck, checks repeat-season persistence, guard-path safety, and whether invariants/scoring include both assets.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| `assertStateInvariants` validates unique machine ids, unique bound machines, machine money bounds | source-verified | `engine/state/invariants.ts:788-823`, `:842`, `:896-903` | Settled | Pass |
| `scoreFarmRun` sums every machine's resale value into machinery NAV; forced-liquidation haircut 0.75 | source-verified | `engine/scoring.ts:461-462`, `:549`, `:658`, `:686`, `:869`, `:1177` | Settled | Pass |
| Hours, kilometres (realism only), condition, 100-hour service clock persist independently per machine across ticks/year boundary | source-verified | `machinery.ts:45-55`, `:156-163`, `:1375-1390`; `machinery-system.ts:973-988` | Settled | Partial (km not in standard, not read anywhere) |
| Guard paths fail safely (mud, dry tank, breakdown, cold) | source-verified | `machinery-system.ts:219-290`; `scheduler/index.ts:723-729` | Executed | Pass |
| A 365-day run can reach terminal state without harness faults from the truck loop | source-verified | `core/calendar.ts:12`, `:30`; `dispatcher.ts:1390-1407` | Repeatable | **Fail (F-SGT-01)** — double settlement can fault the tick |
| Adding the second truck raises truck slots 1→2 and doubles potential haul work | source-verified | `capacity.ts:94-105`; `scheduler/index.ts:684-738` | Executed | Pass |
| Extra bushels can actually be delivered before the harvest window closes | source-verified | `logistics.ts:86`, `:112-124`, `:444`, `:888`, `:1067` | Effective | **Fail (F-SGT-03)** — shared 5,000 bu/day cap |
| Fixed-seed profitability of the second truck | Not established | No dispatcher probe; published reference is seed 3 profitable overall, not entity-isolated (committed-artifact `README.md:3-5`, `docs/reference/scripted-year-baseline.json`) | Economic | **Not verifiable** (source-only) |

## Full trace

**Public tool / action and exact schema.** No dedicated profit tool. Inputs through `buy_machine`/`lease_machine`, `refuel`, `haul_load`, `schedule_delivery`, `settle_elevator`, `repair_machine`, `lay_up_machine`, `sell_machine`/auction tools, `get_machinery_status`, `get_observation`. Scoring is read through `scoreFarmRun` and reports (`cli/commands/report.ts`).

**Registration / availability predicate.** Single registrations (verified by `grep name:`).

**Handler.** Handlers are pure state transforms; every cash movement is a balanced ledger posting (stage 5/7/10). The dispatcher (`runner/dispatcher.ts#invokeTool`, `#invokeToolCore`) validates args (`runner/tool-validation.ts#validateToolArgs`), normalizes aliases (`registry-types.ts#normalizeToolArgKeys`), enforces idempotency/budgets, and commits only the returned state (`:1439-1511`).

**Engine mutation.** With two trucks, the scheduler can run two concurrent haul orders (`boundTruckSlots < truckSlots`); `applyHaulWorkOrder` moves each lot to elevator storage; `settle_elevator` converts one received lot to cash. The double-settlement defect (F-SGT-01) is inside the scheduler's completion loop, not inside a tool handler, so a tool-time rejection guard does not protect it.

**Scheduler / Night caller.** `engine/tick.ts#runTick` runs canonical systems in order (`lat.md/simulation.md:13-17`); `machinery` night pass (stage 6/8); finance Night order (`lat.md/finance-night.md`) settles leases/obligations; `scoreFarmRun` on terminal.

**Persisted state + invariants.** Machine seams persist through snapshots; `assertStateInvariants` runs on each validated tick and persisted read (`lat.md/invariants.md:5`). The duplicate received-lot id from F-SGT-01 violates `assertUnique` on inventory lots (`invariants.ts:806-809`) and would fail the next tick.

**Observation / alert.** `buildObservation` exposes machines, work orders, receivables, opportunities and NAV (`engine/observe.ts`, `lat.md/tools.md:19-24`). No entity-isolated profit readout exists for the second truck; the agent must compare NAV across paired runs (not available as a public tool).

**Ledger / NAV settlement.** Purchase/lease, freight, handling, fuel, maintenance, repair, lay-up, sale/auction all post through `postLedgerEntry`/`applyEffects`; `scoreFarmRun` reads ledger and machine resale. `terminalSettlementPosting` (`season/attempt.ts`) settles only on forced-liquidation basis.

## Gate assessment

- **Exposed / Reachable / Executed — pass.** No runtime probe performed; all conclusions source-derived.
- **Effective — fail.** The economic parallelisation claim is blocked by the shared receiving queue (F-SGT-03) and distorted fuel accounting (F-SGT-02).
- **Observable and recoverable — partial.** No entity-isolated profit signal; guard alerts exist.
- **Settled and durable — partial.** Invariants and scoring include both assets; double settlement threatens durability.
- **Repeatable and economical — fail / not verifiable.** A second season reuses persisted per-machine state, but the 500 km clock is dead, the haul double-settlement risk is unhandled, and no fixed-seed entity profitability was measured (and dispatcher probes are not authorized).

Evidence class: **source-verified** + **committed-artifact**; runtime **not re-probed**.
