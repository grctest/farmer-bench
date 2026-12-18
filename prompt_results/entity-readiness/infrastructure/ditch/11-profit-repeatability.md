# Stage 11: Profit, invariants and repeatability

**Stage verdict: Not verifiable (source-only).** Static invariants and wiring are source-verified; a fixed-seed 365-day reconciliation and a second-year replay were **not** executed. No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1` (not executed), ruleset `standard`, opening `standard`, horizon 365 days per crop year; two crop years considered for persistence of condition, due day and failure history.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | Scoring and status tools expose the relevant buckets. |
| Reachable | PASS | Cost and benefit seams are reachable from public tools/Night. |
| Executed | PASS (static) | `assertStateInvariants` runs on the Night close and snapshot reads; `runTick` checks per tick. |
| Effective | PASS (static) | Asset state, notices and NAV are written to persisted seams. |
| Observable and recoverable | PASS | Status/observation disclose state; repair/inspect recover. |
| Settled and durable | PASS (static) | `assertInfrastructureState` bounds assets; scoring buckets serialize in both bases. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run or second-year replay executed; profitability not established. |

## Complete trace

- **Public tool / action + schema.** `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status` (tools/registry/infrastructure.ts); `get_nav_breakdown` (observability.ts).
- **Registration / availability predicate.** All reachable in `standard` opening; registration requires cash and inventory headroom.
- **Handler / engine mutation.** Costs: registration 100,000c (`infrastructureRegistrationCostCents`, infrastructure-service.ts:69/77), repair 15,000c (15% of basis, registry/infrastructure.ts:227), inspection free, construct work orders post fuel/wear via `postWorkOrderCosts` (scheduler/index.ts:2127). Benefits: field access restored on repair (Stage 4), drainage derate removed (Stage 6), NAV write-down removed (Stage 9).
- **Scheduler / Night caller.** `runTick` (`engine/tick.ts`) advances the clock, runs the canonical systems (including `events` and `automation`) in order, then checks invariants; `facade.endPhase` resolves Night-only validation by default (`lat.md/simulation.md#Tick ordering`).
- **Persisted state and invariants.** `assertInfrastructureState` (infrastructure-assets.ts:3021) is called by `assertStateInvariants` (state/invariants.ts:233); canonical hashing and snapshot reads re-check invariants (`lat.md/state-model.md#Canonical envelopes`). Cross-year due-day arithmetic via `infrastructureOverdueDays` (infrastructure-service.ts:87); `registeredYearIndex`/`lastInspectedYearIndex`/`failedYearIndex` persist failure history.
- **Observation / alert.** Status and observation disclose state; notices carry enabling tools.
- **Ledger / NAV settlement.** `postLedgerEntry` balances cash with `structures`/`repairs`; `scoreFarmRun`/`computeDetailedNav` fold infrastructure into NAV once (`scoring.ts:788–796`); `terminalSettlementPosting` only on the forced basis (`lat.md/scoring.md`).
- **Evidence class.** source-verified for wiring and arithmetic; economics and 2-year replay not re-probed.

## Entity-specific checks (ditch)

- A source-derived cost/benefit reconciliation exists in principle (registration 100,000c + repair 15,000c vs avoided field-work loss, drainage derate 0.45 floor, and one NAV write-down) but **no fixed-seed run proves it profitable**. Generic reference profitability and the published lens seed `3` are not entity-level evidence and were not used.
- Repeatability: condition, due day and failure history are persisted fields; the invariant gate validates them on the Night close and snapshot reads. A second-year replay would confirm they survive a year boundary, but none was executed; the due-day clock arithmetic is cross-year by construction.
- `assertStateInvariants` holds structurally for the ditch seam (bounds, uniqueness, paired dates); no runtime invariant sweep was run in this audit.
- Technical support and economic viability are reported separately: technical support is source-wired; economic viability is **not verifiable** from source alone.

## Resolved since prior audit

- No new remediation item. The prior caveat "no fixed-seed entity-level economics evidence exists" is re-confirmed; runtime success is not claimed.

## Findings

- No code defect specific to this stage. Economics verdict: **Not verifiable**. See `findings-and-fixes.md` "Not findings (evidence limits)".

Back to the [pack index](README.md).
