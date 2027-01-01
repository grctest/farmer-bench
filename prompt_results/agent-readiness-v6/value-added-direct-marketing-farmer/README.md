# The value-added processing + direct-marketing farmer

Audit of FarmBench agentic readiness for one narrow strategy: a value-added / direct-market
farmer who grows or buys raw lots, runs wash/pack/cooling/grading and processing lines, manages
shelf life, and sells finished goods through direct/CSA/food-hub and specialty channels.

Re-derived from current source on 2026-12-28. Target prompt:
`prompts/scenario-prompts/10-value-added-direct-marketing-farmer.md`.

## Implementation status (2026-12-31)

**Overall verdict: Fully functional.**

All nine findings (VA-01..VA-09) have been implemented and verified against current
source with targeted tests (see [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md)). No fixed-seed 365-day dispatcher probe was
executed; runtime behaviour is source-verified and unit-tested, not a full-season
runtime probe.

- **Technical support: Fully functional.** Post-harvest and processing line
  decommission/rebuild, shelf-life/night expiry, finished-good sale gates, cold
  holding, deadlines, specialty routing, limit orders, and post-harvest expiry
  alerts are all reachable from the public tool surface and covered by
  regression tests.
- **Economic calibration: positive contribution and <365-day payback.** After
  recalibrating `PROCESSING_LINES` and the `processed_goods` catalog row, every
  milk, produce and meat line clears its catalog raw input plus labour/energy and
  recovers its capital inside 365 days at full daily capacity (source-derived
  arithmetic; cheese register price 11,000 c/kg, butter 13,500 c/kg). A
  fixed-seed 365-day run remains a follow-up operator probe, not an open finding.

### Fixed configuration (for any follow-up probe)

| Setting | Value |
|---|---|
| Seed | `value-added-direct-audit` |
| Ruleset | `standard` |
| Opening scenario | `paired-standard` (standard opening farm) |
| Horizon | 365 days / 1,460 ticks |
| Evidence classes used | `source-verified`, `source-derived arithmetic`, `historical` |

| Finding | Severity | Status (2026-12-31) |
|---|---|---|
| VA-01 | Critical | Implemented and verified — persisted `lineHighWater`, structure-id floor, invariant, tests |
| VA-02 | High | Implemented and verified — cheese 11,000 c/kg in constant + catalog; payback test |
| VA-03 | Medium | Implemented and verified — `record_isolation` returns `UNKNOWN_FIELD` / `UNKNOWN_LOT` (verified in current source and tests) |
| VA-04 | Medium | Implemented and verified — `manage_storage action=hold_finished_good` + status exposure |
| VA-05 | Medium | Implemented and verified — stale deadline mirrors pruned; enabling tools mapped |
| VA-06 | Medium | Implemented and verified — processed lots redirect to `sell_direct` / `sell_product` after sale-gate checks |
| VA-07 | Low | Implemented and verified — expiry-day alerts/status name disposal; disposal precondition aligned |
| VA-08 | Low | Implemented and verified — processed limit orders rejected with redirect |
| VA-09 | Low | Implemented and verified — post-harvest alert uses `gradedLotExpired` and disposal hint |

## Pre-remediation snapshot (2026-12-28 audit)

The tables and evidence below are the original 2026-12-28 audit snapshot, preserved
for history. They do not describe current state; see Implementation status above.

### Pre-remediation overall verdict (2026-12-28)

**Partially functional.**

- **Technical support: Partially functional.** The core value-added loop is exposed, reachable,
  executed, effective, observable, and top-up balanced end-to-end in source: line build →
  processing → shelf-life Night pass → sale gates → ledger/NAV → chain audit → observations.
  One Critical latent harness crash remains (post-harvest line id reuse after decommission), plus
  Medium gaps in finished-good storage conditions, stale shelf-life deadlines, silent
  `record_isolation` no-ops, and specialty settlement that cannot price a finished good.
- **Economic result: unproven and partly negative by source arithmetic.** The `butter` line loses
  money at every published channel (register and highest direct premium); `cheese` clears only
  ~2.5% at the register price (payback far beyond the 365-day horizon). `canning`, `freezing`
  and `curing` show healthy contribution margins. A fixed-seed 365-day run was not executed, so
  no persona profitability claim is made.

## Pre-remediation stage verdicts (2026-12-28)

| Stage | Verdict | Headline |
|---|---|---|
| 1 Orientation | Fully functional | `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers` all disclose state and levers. |
| 2 Raw supply | Partially functional | Harvested crop lots and `manage_livestock collect unit=kg` mint real raw lots; storage routes do not accept finished goods (see Stage 5). |
| 3 Capital | Partially functional | `build_processing_line` is sound; `build_postharvest_line` reuses a retained structure id after decommission (Critical). |
| 4 Processing | Fully functional | Consumes source lot, bounded capacity, yield ratio, labour/energy, lineage, chain audit, rollback-safe. |
| 5 Shelf life | Partially functional | Dated shelf life, one-time haircut, write-down, disposal and gate work; storage-temperature multiplier is unreachable and expiry deadlines go stale. |
| 6 Marketing | Partially functional | `sell_direct`/`sell_product` enforce gates and ignore caller price; specialty settlement cannot price `processed_*` lots; `record_isolation` silently no-ops on unknown ids. |
| 7 Profit | Partially functional | Ledger and NAV are coherent; butter is structurally loss-making and cheese is payback-infeasible in one year at register price. |

## Pre-remediation findings (2026-12-28)

| ID | Severity | Finding |
|---|---|---|
| VA-01 | Critical | `buildPostharvestLine` reuses a retained structure id after decommission in the same year → duplicate structure id → next-tick invariant throw. |
| VA-02 | High | `PROCESSING_LINES.butter` is loss-making at every published channel; cheese register margin is ~2.5%. |
| VA-03 | Medium | `record_isolation` returns `OK` + `isolationMet` for a nonexistent lot/field (silent no-op, false compliance assurance). |
| VA-04 | Medium | Finished-good storage-condition shelf-life multiplier is unreachable (no public tool assigns a `processed_*` lot to a temperature-controlled structure). |
| VA-05 | Medium | Night expiry ripple adds `state.scheduled` rows that are never removed after sale/disposal and carry no enabling tool. |
| VA-06 | Medium | `settle_specialty_contract` cannot price `processed_*` lots (`marketPrice` is 0) → `INVALID_SALE`; the finished-good gate there is effectively dead. |
| VA-07 | Low | Expiry-day reporting tells the agent to sell a lot the gate already blocks; `dispose_expired_finished_good` refuses until the Night pass stamps `spoiled`. |
| VA-08 | Low | `place_limit_order` accepts an unnamed `processed_*` product order that the Night close can never price or fill. |
| VA-09 | Low | `postharvestAlerts` expiry check is off-by-one (`ageDays > shelfLife` vs the gate's `>=`), and post-harvest alert enabling tool names `sell_direct` for already-expired lots. |

Full detail, exact fixes, and positive/negative regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-raw-supply.md](stage-2-raw-supply.md)
- [stage-3-capital.md](stage-3-capital.md)
- [stage-4-processing.md](stage-4-processing.md)
- [stage-5-shelf-life.md](stage-5-shelf-life.md)
- [stage-6-marketing.md](stage-6-marketing.md)
- [stage-7-profit.md](stage-7-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Scope guardrails

In scope: post-harvest and processing lines, raw lot supply, shelf life, direct/CSA/food-hub
and specialty sales, ledger/NAV, invariants, observability. Out of scope: greenhouse climate,
imagery, precision trials, land auctions, household/wellbeing, post-death succession.
Employee management is referenced only as a processing labour cost input.

