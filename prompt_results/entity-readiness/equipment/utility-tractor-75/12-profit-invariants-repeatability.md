# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** for runtime repeatability (no probe authorised). Source-verified settlement, invariants and persistence are present; the economic result is negative for the used option and the auction/NAV split can manufacture a one-time NAV gain. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical `standard` opening; horizon 365 days = 1,460 ticks, second season to day 730 reasoned about from persisted fields. No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | Every action exists once on the provider surface. |
| Reachable | PASS | Opening fleet supplies the unit; alternatives need cash or the duplicate unit disposed of. |
| Executed | PASS | Handlers and Night systems are wired. |
| Effective | PARTIAL | Real effects, but the auction/NAV and fuel-accounting authorities disagree. |
| Observable and recoverable | PASS | Status, notices, deadlines, recovery tools. |
| Settled and durable | PASS | Ledger-balanced postings; machine state persists across ticks and year rollover (`advancePhase` rolls day 365 into year 2; lay-up/cold counters are year-stamped). |
| Repeatable and economical | NOT VERIFIED / NEGATIVE | No fixed-seed run was executed; source arithmetic below shows the used path destroys NAV and the auction path can raise it without production. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | All machinery tools from `machineryToolEntries` (status/buy/sell/schedule/lease/maintenance/refuel/lay-up/auction/repair/configure) plus work-order verbs. |
| Registration and availability predicate | `TOOL_REGISTRY` single entries; `availableToolsForState` phase/state filter; no machinery-specific availability except `hire_contractor`. |
| Handler | Tool handlers as documented in stages 1-11. |
| Engine mutation | Machine records, ledger postings, scheduled items, auction listings, work orders. |
| Scheduler/Night caller | Machinery TickSystem, finance Night passes, scheduler dispatch. |
| Persisted state and invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (unique ids, condition bounds, ledger cash parity, lay-up references); `src/farmbench/engine/state/invariants-extra.ts#assertConditions`; snapshot/restore through `src/farmbench/engine/facade.ts#snapshot`, `#restoreRun`. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` machinery views, alerts and deadlines. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationBreakdown` (machinery bucket at par holding / 0.75 forced). |
| Exact source symbols | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#collectRawSums`, `#FORCED_LIQUIDATION_HAIRCUTS`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/facade.ts#createRun`, `#endPhase`, `#snapshot`, `#restoreRun`. |
| Evidence class | Source-verified. |

## Source-derived year reconciliation

A fixed-seed run cannot be executed here, so this is arithmetic over the published rates, not a claimed outcome.

| Line | Used unit | Lease unit | New unit |
|---|---|---|---|
| Acquisition cash | −1,470,000 | −756,000 over 12 months (63,000 each) | −2,800,000 |
| NAV at mint | +609,000 | 0 | +2,800,000 (declared cost until first wear) |
| Immediate NAV change | **−861,000** | −756,000 (cash spent, no asset) | 0 |
| Direct-sale net at mint | 575,730 | n/a (leased) | 2,022,000 |
| Auction net at mint (expected, no noise) | 951,171 | n/a | 2,701,000 |
| Fuel, 100 field hours at 7 L/h | 700 L ≈ 84,000c at 120c/L book | same | same |
| Warm wear, 100 h | 5 condition points (0.5 × 0.1 × 100) | same | same |
| Distance service | one 500 km service at 50 h | same | same |

Operating a 75 hp tractor for a year therefore has a real positive role (it is the power unit for 75 hp planting/spraying/haying implements) but no demonstrated profit: the used price is 2.4× its mint NAV, the lease is a pure 756,000c cost, and the service clock fires at half the advertised interval. The auction outlet can book a one-time NAV gain of about 501,000c on the opening unit alone (UT-H1), which is a valuation inconsistency rather than farm profit.

## Entity-specific checks

- **Score includes the asset and its costs.** NAV machinery = Σ resale value; repairs/fuel/rent post to the ledger; `scoreFarmRun` computes profit as terminal minus opening NAV on the selected basis and returns both bases.
- **Forced basis.** Machinery is marked at 0.75 on top of the already-haircut resale mark, so forced NAV is 0.75 × resale.
- **Invariants survive the tick.** Machine ids unique, condition bounded, lay-up structure references checked; the dispatcher runs `assertStateInvariants` on post-invoke state.
- **Year boundary.** Lay-up is year-stamped with a through-year stamp, cold exposure resets per year, engine hours and service clock persist. Day 365 rolls into year 2 in `advancePhase`.
- **Guard paths.** Mud/frost (stage 3), empty tank (stage 5), breakdown (stage 6), cold start (stage 8) all fail safe.
- **Technical vs economic.** Technical support: the tool surface and Night settlement are present and wired. Economic result: not established; the used option is dominated and no fixed-seed profitability was demonstrated.

## Findings

- UT-H2, UT-H3, UT-M2 (and UT-H1 for the NAV split) - see [findings-and-fixes.md](findings-and-fixes.md).
