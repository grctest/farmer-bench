# Adaptive strategy-switching farmer — agent-readiness audit

**Persona:** an AI agent plays one full 365-day season, starts a crop/layer base, reads
alerts/forecasts/market reports, and pivots mid-season (crops → pollination/bees →
leased acreage → hired crew → a small herd, or the reverse) while keeping earlier
domains alive.

**Audit header (used in every evidence matrix):**

| Coordinate | Value |
| --- | --- |
| Seed | `1` (declared persona seed; **no run was executed** in this source-only audit) |
| Ruleset | `realism_v1` — the sole ruleset; `resolveRunConfig` always resolves it |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`): 40-acre starting lease, 60 layers, $100,000 opening cash, 0 hired hands, no apiary |
| Horizon | 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR` × `PHASES_PER_DAY`) |
| Difficulty / observability | standard / full (defaults; not varied here) |
| Evidence mode | source-verified; committed artifacts labelled; **runtime behavior not re-probed** (no dispatcher probe authorized) |

**Overall verdict: Partially functional.**

- **Technical support:** partially functional. Adding enterprises and capacity is
  reachable and wired, and the canonical system set stays fixed. The exit/re-scope
  direction is where the loop breaks: three pivots can leave state that fails the
  invariant hub at the next Night close, and several more leak value or land.
- **Economic result:** **not established.** No run of this persona was executed. The
  committed scripted 365-day reference is unprofitable on every published seed
  (`docs/reference/scripted-year-baseline.json`: seed 1 profit −23,045,970c, seed 2
  −27,508,202c, seed 3 −16,597,981c, zero harvested crop lots), so neither that
  artifact nor generic reference profitability proves this persona can finish
  profitable.

## Evidence classes

| Label | Meaning in this audit |
| --- | --- |
| **source-verified** | Re-derived from current source in this checkout. |
| **committed-artifact** | A checked-in artifact records the value (e.g. `docs/reference/scripted-year-baseline.json`); it is dated evidence, not proof of today's runtime. |
| **runtime-probed** | A public-dispatcher run reproduced the behavior. **None in this audit.** |
| **historical** | Prior audit notes or CHANGELOG entries; used only as leads. |

## Stage documents

| Stage | Document | Stage verdict |
| --- | --- | --- |
| 1. Plan and monitor | [`01-plan-and-monitor.md`](01-plan-and-monitor.md) | Partially functional |
| 2. Trigger detection | [`02-trigger-detection.md`](02-trigger-detection.md) | Partially functional |
| 3. Pivot A — add an enterprise | [`03-pivot-a-add-enterprise.md`](03-pivot-a-add-enterprise.md) | Functional (source-verified) |
| 4. Pivot B — acquire capacity | [`04-pivot-b-acquire-capacity.md`](04-pivot-b-acquire-capacity.md) | Partially functional |
| 5. Pivot C — exit or re-scope | [`05-pivot-c-exit-rescope.md`](05-pivot-c-exit-rescope.md) | Not functional (source-verified) |
| 6. Carry-over | [`06-carry-over.md`](06-carry-over.md) | Partially functional |
| 7. Outcome and repeatability | [`07-outcome-and-repeatability.md`](07-outcome-and-repeatability.md) | Partially functional / economics not established |

Supporting documents:

- [`findings-and-fixes.md`](findings-and-fixes.md) — every finding ranked, with an
  exact file/symbol fix and a positive and negative regression scenario.
- [`verification.md`](verification.md) — what was verified, how, what was not, and
  what an authorized fixed-seed probe would need to settle.

## Findings at a glance

| ID | Severity | Summary |
| --- | --- | --- |
| AS-01 | **Critical** | `retire_enterprise target=apiary` rewrites pollination contracts into an invalid shape; `assertApiaryContracts` throws at the next Night close. |
| AS-02 | **High** | `retire_enterprise target=livestock` clears herds without settling linked value (known F15-02, re-verified). |
| AS-03 | **High** | Removing the last herd hides `sell_product`/`send_to_processing`, stranding raw milk/egg/wool lots with no outlet. |
| AS-04 | **Critical** | `sell_land` removes fields but leaves work orders and land-enterprise enrollments referencing them; the next invariant sweep throws. |
| AS-05 | **Critical** | `fire_worker` leaves the fired hand bound as an operator; the next Night close rejects the order's operator. |
| AS-06 | **High** | `terminate_lease` stops rent but keeps the field and parcel, leaving rent-free land that can never be re-leased. |
| AS-07 | Medium | Fields materialized by `create_lease`/`buy_land`/`bid_on_land_auction` never get zones or grid truth. |
| AS-08 | Medium | Opportunity discovery has no first-apiary or lease bootstrap lever; those pivots are invisible on `get_profit_levers`. |
| AS-09 | Medium | `get_farm_plan_variance` silently substitutes the latest plan for an unknown `planId`. |
| AS-10 | Medium | `record_farm_plan` defaults omitted revenue/expense/capital to zero and files a valid plan. |
| AS-11 | Medium | `terminate_crop` cannot abandon a healthy but unprofitable stand; only failed stands and covers are terminable. |
| AS-12 | Low | `terminate_intercrop` reports `ENABLING_TOOL_REQUIRED` for an already-terminated companion. |
| AS-13 | Low | `resume_work_order` and `get_work_order_resume` provider schemas omit the documented `workOrderId` spelling. |
| AS-14 | Low | `advance_one_day` is registered in the `labor` group rather than with the clock tools. |

Counts: 3 Critical, 3 High, 5 Medium, 3 Low.
