# Value-added processing + direct-marketing farmer — scenario-readiness audit (v3)

## Scope

This audit asks one question: can an AI agent run the narrow value-added / direct-market tech tree end-to-end through FarmBench's public tool surface over a 365-day season and turn a profit? The loop audited is: orientation; raw-lot acquisition (milk, meat by-products, produce); post-harvest wash/pack/cooling/grading; capital processing lines (cheese, butter, canning, freezing, curing); shelf life; direct/CSA/food-hub and specialty marketing; and final cash settlement.

Out of scope by the prompt's guardrails: household life and succession, greenhouse climate, imagery, precision trials, land auctions, and broad-acre elevator or herd businesses except where they supply a raw lot. Hired labour is considered only as a processing-cost input.

## Method

1. Read the non-test `lat.md/*.md` docs plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Design anchors: [crop-operations](../../lat.md/crop-operations.md), [marketing-channels](../../lat.md/marketing-channels.md), [enterprise-economics](../../lat.md/enterprise-economics.md), [events-markets](../../lat.md/events-markets.md), [compliance-trade](../../lat.md/compliance-trade.md), [finance](../../lat.md/finance.md), [tool-catalog](../../lat.md/tool-catalog.md), plus architecture, simulation, invariants, scoring, and agent-readiness docs.
2. Read the v1 (`agent-readiness/value-added-direct-marketing-farmer/`) and v2 (`agent-readiness-v2/value-added-direct-marketing-farmer/`) folders for reference only. No v1/v2 line numbers were trusted.
3. Re-derived every claim from the checked-out source with `src/<path>:<line>` and `src/<path>#<symbol>` citations.
4. Ran fixed-seed `1` dispatcher probes (`createRun({seed:'1'})` → `createSession` → `invokeTool`, Bun 1.4.4, no live model provider). Probes covered: all four orientation reads; both line builders and NAV deltas; `process_harvest_lot`; `process_livestock` raw-meat lot minting; `manage_livestock collect unit:'kg'`; raw-meat bucket collect; `process_value_added_batch`; `sell_product`; `place_limit_order`; specialty contract/document/settlement; and a full 365-day clock advance.
5. Cross-checked tool registration (`listTools()` reports 401 tools), fallback schemas, and the value-added regression suite.

## Bottom line (fresh, current code)

**The value-added loop is wired at the code level but is NOT agent-playable right now.** A newly discovered critical defect makes it crash the dispatcher: `processValueAddedBatch` mints finished lots with fractional kilogram quantities (e.g. `28.74` kg), while `assertStateInvariants` requires every inventory quantity to be a non-negative safe integer. In a seed-1 probe, buying broilers, minting an 88 lb `meat-chicken` lot via `process_livestock`, building a curing line, and calling `process_value_added_batch` returned a finished lot of `28.74` kg — and the next phase close (automatic at the dispatcher round limit, or explicit `end_phase`) threw `TypeError: state contains a negative or unsafe quantity: inventory.VAL-LOT-...quantity=28.74`. Since finished-good yields are fractional for essentially every realistic raw lot, **the whole processing tech tree is effectively unusable through the public dispatcher**, which also blocks the documented `sell_direct`/`sell_product` finished-good settlement that is otherwise correctly wired.

What works now (verified in current code and probes):

- All orientation reads return real data; `get_value_added_status` publishes finished-lot prices and expected revenue.
- Both line builders mutate state. `build_processing_line` now books structures at **full** capital in NAV (post-v2 fix). `processHarvestLot` now mints a separate **positive-quantity** `-GRADED` lot (post-v2 fix); probe `L-002` (2000 kg) → `L-002-GRADED` 1940 kg, grade A, valued 86,990c.
- Per-day value-added capacity is shared and partially processes oversized lots (post-v2 fix).
- Shelf-life decay runs on owner-only nights and expired lots are refused at sale.
- Finished-good sale via `sell_product`/`sell_direct`, engine-controlled pricing, grade/IP settlement to cash, and observation/levers are all implemented.
- Specialty IP gates are now derived from persisted state (cleanout from equipment/bins, isolation, off-type from seed purity, refuge, stewardship audit) and caller compliance marks are ignored; a failed spec pays the failed-lot price.

What is broken or open now:

- **NEW critical:** fractional finished-good (and post-harvest `keptKg`, and partial-batch consumed) quantities violate the safe-integer inventory invariant and crash the dispatcher on phase close (F-13).
- Raw-meat `collect` buckets are never populated by any public tool, so the newly added `RAW_MEAT_COLLECT_PRODUCTS` path is dead; curing is only reachable via `process_livestock` lb by-products.
- No public tool mints a `produce` kg lot; canning/freezing depend on harvested `potato`/`pumpkin`/`sugar_beet` lots being accepted through aliases and cwt/lb conversion (code-verified, not probe-verified).
- Post-harvest structures are still booked at 50% of capital (probe: −600,000c NAV on a 1,200,000c wash/pack line).
- `place_limit_order` remains a notice-only no-op advertised as `OK`; `send_to_processing` keeps its misleading name.
- No `value_added` lifecycle chain and no `processed_*` residue-test coverage.
- Seed-1 365-day no-strategy run still loses ~`$54k` NAV (26,586,000c → 21,178,013c; −5,407,987c).

Verdict: **not agent-ready.** Fix F-13 first; then the loop is close to end-to-end functional, with profitability and a few advisory seams still open.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED (code) / runtime blocked by F-13 | `sell_product`/`sell_direct` settle `processed_*` lots at engine prices, ignore caller prices, gate spoilage. |
| F-02 | High | PARTLY FIXED | `collect unit:'kg'` mints milk lots when a herd has product units; raw-meat buckets have no public writer; curing reachable via `process_livestock` lb by-products. |
| F-03 | High | FIXED | `advanceProcessingNight` runs on owner-only nights; expired lots haircut and refused at sale. |
| F-04 | High | FIXED | Finished lots valued from the engine `salePriceCentsPerKg` register. |
| F-05 | High | MOSTLY FIXED | State-derived IP identity gates now pay failed-lot price on failure and ignore caller compliance marks; fallback without a contract remains caller-driven. |
| F-06 | Medium | STILL OPEN | `place_limit_order` returns `OK` with `fillSimulated:false`; `NOT_SIMULATED` code exists but is unused. |
| F-07 | Medium | FIXED | `valueAdded` observation, spoilage alert, deadlines and finished-good levers exposed. |
| F-08 | Medium | PARTLY FIXED | Processing lines now full-capital NAV; post-harvest lines still 50% (probe −600,000c). |
| F-09 | Low | FIXED | `get_value_added_status` and `process_value_added_batch` have fallback arg schemas. |
| F-10 | Medium | STILL OPEN | No `value_added` lifecycle chain; `processed_*` absent from residue-test products; withdrawal check added to processing. |
| F-11 | Medium | FIXED | Per-day capacity now shared and partial lots are processed with proportional consumption. |
| F-12 | Low | STILL OPEN | `send_to_processing` remains a livestock tool with a misleading name. |
| N-1 | High | PARTLY FIXED | Aliases + cwt/lb conversion widen raw inputs; raw-meat `collect` path dead; `produce` has no public producer. |
| N-2 | High | FIXED | `processHarvestLot` mints a separate positive-quantity graded lot; `lat.md` claim is stale. |
| N-3 | High | STILL OPEN | Seed-1 season ends −5,407,987c NAV (−$54k); no profitability floor. |
| F-13 | Critical | NEW / open | Fractional finished-lot quantity violates safe-integer invariant and crashes the dispatcher at phase close. |
| F-14 | Low | NEW / open | `lat.md/crop-operations.md#Value-added processing` still documents the now-fixed zero-quantity post-harvest lot gap and omits the fractional-quantity crash. |

## Document map

| Stage | Document | Current status in one line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | All four status/lever/obligation reads return real data; value-added state is in observation. |
| 2. Raw supply | [stage-2-raw-supply.md](stage-2-raw-supply.md) | Milk kg collect and `process_livestock` by-products work; raw-meat buckets and `produce` do not. |
| 3. Capital | [stage-3-capital.md](stage-3-capital.md) | Both builders mutate state; processing NAV now full, post-harvest still halved. |
| 4. Processing | [stage-4-processing.md](stage-4-processing.md) | Batch minting/valuation/capacity fixed, but fractional output crashes the dispatcher (F-13). |
| 5. Shelf life | [stage-5-shelf-life.md](stage-5-shelf-life.md) | Night decay fires on owner-only farms and gates sale; 60/90/180/365-day windows fit the horizon. |
| 6. Marketing | [stage-6-marketing.md](stage-6-marketing.md) | Finished goods sell for cash; IP gates now state-derived; limit orders and naming remain advisory. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Sale posts cash, but F-13 blocks reaching it and a seed-1 year still loses ~$54k. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 status, exact file/symbol fixes, new findings. |

## Severity legend

- **Critical** — blocks the strategy outright or makes a documented core action crash/unusable.
- **High** — silently destroys value, leaves a sub-tree unreachable, or misleads a competent agent about the dominant path.
- **Medium** — partial wiring, unpriced constraints, or an agent-hostile mechanic with a workaround.
- **Low** — cosmetic, naming, schema-completeness, or documentation drift.

Status legend: **FIXED** = verified closed in current code/probe; **PARTLY FIXED** / **MOSTLY FIXED** = core behavior landed with a named residual; **STILL OPEN** = unchanged from v2; **NEW** = surfaced by this v3 audit.
