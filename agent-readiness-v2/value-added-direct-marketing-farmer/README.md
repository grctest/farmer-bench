# Value-added / direct-marketing farmer — agentic readiness audit (v2)

This is a fresh re-analysis of the narrow value-added/direct-marketing strategy under FarmBench's **current** code. It supersedes the stale v1 audit in `agent-readiness/value-added-direct-marketing-farmer/`: most of v1's critical findings were fixed by the Tier-0 / Wave A–C passes documented in `agent-readiness/implementation-status.md`. Every claim below was re-derived from the checked-out source and verified with fixed-seed (`seed: '1'`) dispatcher probes.

## Scope

Audited end-to-end: orientation; raw supply (including a raw-milk/cheese supplier and cull/meat lots); post-harvest wash/pack/cooling/grading lines; value-added processing lines (cheese, butter, canning, freezing, curing); shelf life and spoilage; direct/CSA/food-hub and specialty/forward marketing; and profit settlement over a 365-day season.

Out of scope: broad-acre grain elevator operations, full livestock herds except as raw-input suppliers, land expansion, greenhouse climate, imagery, precision trials, land auctions, household life and succession. Hired labour is considered only as a processing-cost input.

## Method

1. Read the non-test `lat.md/*.md` design docs plus the root `README.md`; design anchors: [crop-operations](../../lat.md/crop-operations.md), [marketing-channels](../../lat.md/marketing-channels.md), [enterprise-economics](../../lat.md/enterprise-economics.md), [events-markets](../../lat.md/events-markets.md), [compliance-trade](../../lat.md/compliance-trade.md), [finance](../../lat.md/finance.md), [tool-catalog](../../lat.md/tool-catalog.md), plus architecture/scoring/season/design-decision docs. Excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.
2. Read `agent-readiness/implementation-status.md`, `CHANGELOG.md`, and the v1 folder for reference only.
3. Verified every v1 finding against current source with `src/<path>:<line>` citations (v1 line numbers were not trusted).
4. Ran fixed-seed `1` probes through `createRun` → `createSession` → `invokeTool` (Bun 1.4.4, no live model provider). Key probes: orientation reads; line builds and NAV deltas; `process_harvest_lot`; `manage_livestock collect unit:'kg'`; `process_livestock`; `process_value_added_batch`; `sell_direct`/`sell_product` of `processed_*` lots; spoilage night pass; specialty premium-to-cash; and a full 365-day clock advance.
5. Cross-checked the dispatcher-level regression suite `tests/unit/tools/wave-a-value-added.test.ts`, which drives the same public tools.

## Bottom line (fresh, current code)

**The narrow value-added loop is now largely functional end-to-end through the public tool surface** — a material change from v1. Specifically:

- **Works (verified):** orientation reads; both line builders; post-harvest grade upgrade within daily capacity; raw kg milk lots from `manage_livestock collect unit:'kg'`; value-added batch minting with engine-controlled finished-good valuation; **finished goods sell for real cash** via `sell_direct` and `sell_product` with caller prices ignored and spoilage gated; **shelf-life decay fires on owner-only farms** and expired lots are refused at sale; grade/IP/settled-lot premiums reach cash; value-added state and levers appear in observation.
- **Still broken / open:** (1) three of five value-added lines (canning, freezing, curing) have **no public raw kg lot producer** — only the milk-fed cheese/butter lines are reachable; (2) line capital is **immediately written down ~50% in holding NAV**; (3) `processHarvestLot` **zeroes the input lot** when the whole lot fits daily capacity, stranding value on an unsellable quantity-0 lot; (4) specialty **cleanout/off-type/refuge gates remain caller-supplied and cosmetic** even though the premium now pays; (5) **fixed-cost/yield calibration** leaves a seed-1 season ~-$54k in the hole; (6) food-safety/chain-audit has no processing chain; (7) `place_limit_order` still returns `OK` for a non-simulated fill; (8) specialty `send_to_processing` naming still misleads an agent looking for finished-good processing.

Verdict: **agent-ready for the cheese/butter finished-good loop; not yet a proven-profitable, fully covered value-added tech tree.**

## Findings at a glance

| ID | Severity | Status (current) | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED | `sell_direct`/`sell_product` price and settle `processed_*` lots, post cash, ignore caller prices, gate spoilage. |
| F-02 | High | FIXED (milk path) / NEW residual N-1 | `collect unit:'kg'` mints gate-valid `milk` lots; `produce`/`meat` kg lots still have no public producer. |
| F-03 | High | FIXED | `advanceProcessingNight` now runs on owner-only nights; expired lots haircut and refused at sale. |
| F-04 | High | FIXED | Finished lots valued from the engine sale register (`salePriceCentsPerKg`), not raw value per kg. |
| F-05 | High | PARTLY FIXED | IP/settled premium now reaches cash; cleanout/off-type/refuge gates still caller-driven and non-gating. |
| F-06 | Medium | PARTLY FIXED | Limit-order description/`fillSimulated:false` added; still returns `OK` with zero cash effect. |
| F-07 | Medium | FIXED | `valueAdded` observation, spoilage alert, deadlines and finished-good profit levers now exposed. |
| F-08 | Medium | STILL OPEN | Both line builders book structures at ~50% of capital; holding NAV loses half the spend instantly. |
| F-09 | Low | FIXED | `get_value_added_status` has a fallback schema entry. |
| F-10 | Medium | STILL OPEN | No `value_added` lifecycle chain; residue tests/traceability do not cover processed goods. |
| F-11 | Medium | PARTLY FIXED | Per-day capacity now shared across batches; a lot larger than daily capacity is still rejected, not partially processed. |
| F-12 | Low | STILL OPEN | `send_to_processing` remains a livestock-only tool with a misleading name. |
| N-1 | High | NEW / open | Canning, freezing and curing lines are unreachable through public tools (no `produce`/`meat` kg lots). |
| N-2 | High | NEW / open | `processHarvestLot` zeroes the source lot (quantity → 0, value retained) when the whole lot fits capacity. |
| N-3 | High | NEW / open | Fixed-cost/yield calibration: seed-1 no-strategy year ends ~-$54k; no profitability floor. |

## Document map

| Stage | Document | One-line current status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | All status/lever/obligation reads work; value-added state and levers now visible. |
| 2. Raw supply | [stage-2-raw-supply.md](stage-2-raw-supply.md) | kg milk lots and cull/meat inventory now reachable; `produce`/`meat` inputs are not. |
| 3. Capital | [stage-3-capital.md](stage-3-capital.md) | Both builders mutate state; capital is still halved in NAV on install. |
| 4. Processing | [stage-4-processing.md](stage-4-processing.md) | Batch minting and finished-good valuation work; post-harvest lot-zeroing remains. |
| 5. Shelf life | [stage-5-shelf-life.md](stage-5-shelf-life.md) | Decay fires on owner-only farms and gates sale; shelf life fits the horizon. |
| 6. Marketing | [stage-6-marketing.md](stage-6-marketing.md) | Finished goods sell for cash through direct and product channels; specialty gates partial. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Finished-good sale posts cash, but a seed-1 year is still unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked v1 statuses + new findings, with exact symbol-level fixes. |

## Severity legend

- **Critical** — blocks the strategy or makes a documented core action unusable.
- **High** — silently destroys value, leaves a whole sub-tree unreachable, or misleads a competent agent about the dominant path.
- **Medium** — partial wiring, dead code, unpriced constraints, or an agent-hostile mechanic with a workaround.
- **Low** — cosmetic, naming, or schema-completeness issue.
