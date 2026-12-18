# Gate 10 — Repeatable and economical (oats)

**Gate requirement:** a second season terminates without harness faults; guard
paths fail safely and support cost is separate from viability.

Identity: default audit identity, extended to a second crop year for structure.
Runtime not re-probed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Same tools each year (`plant_field`, `harvest_field`, `manage_storage`, `sell_spot`, `end_day`) |
| Registration and availability predicate | Windows recur by calendar day; no one-shot registry entry `[source-verified]` |
| Handler | Same handlers `[source-verified]` |
| Engine mutation | Same mutations; history bounded to four seasons `[source-verified]` |
| Scheduler/Night caller | Same systems every year `[source-verified]` |
| Persisted state | Year-indexed ledger, history, summaries `[source-verified]` |
| Observation/alert | Same reads `[source-verified]` |
| Recovery action | Replant/dry/sell `[source-verified]` |
| Buyer/disposal gate | Same gates `[source-verified]` |
| Ledger/NAV settlement | Opening vs terminal NAV per attempt `[source-verified: lat.md/scoring.md]` |
| Evidence class | source-verified structure; **runtime repeatability not verified** |

## Repeatability (source structure)

- Calendar rollover is pure `advancePhase`; the catalog planting window
  (Mar 20–Apr 25) and harvest window (Jul 5–25) are evaluated on day-of-year,
  so they recur every year `[source-verified:
  src/farmbench/engine/clock.ts:99-131;
  src/farmbench/catalog/crops.ts#withinPlantingWindow;
  src/farmbench/tools/work-order-planning.ts:266-289]`.
- Oats has `year_offset 0`, so no cross-year harvest horizon is needed; its
  harvest horizon readout is the 365-day fallback
  `[committed-artifact: src/farmbench/catalog/data/crops/oats.json;
  source-verified: src/farmbench/engine/run-config.ts:94-109]`.
- Field history retains four seasons, so a second oats season sees the first
  and prices rotation pressure rather than forgetting it
  `[source-verified: src/farmbench/engine/crop-quality.ts:1722-1749;
  src/farmbench/engine/harvest-summary.ts#HARVEST_SUMMARY_RETENTION_YEARS]`.
- **Not verified:** that a two-season session terminates without a harness
  fault. That is a runtime claim and no probe was authorized.

## Guard paths fail safely

- Tool-boundary refusals are coded results, not throws: `FIELD_OCCUPIED`,
  `FIELD_CROP_WORK_PENDING`, `ELEVATOR_REJECTED`, `BIN_FULL`,
  `INSUFFICIENT_INVENTORY` `[source-verified:
  src/farmbench/tools/registry-work-order-planting.ts:848-853, :932-941;
  src/farmbench/engine/crop-completion-harvest.ts:701-737;
  src/farmbench/engine/elevator.ts#assertLotSaleable]`.
- A settlement fault on a terminal order is recorded as
  `settlementFailedReason` plus one deduplicated `CROP_SETTLEMENT_FAILED`
  notice instead of an illegal `complete → failed` transition
  `[source-verified: lat.md/finance-night.md:55]`.
- The invariant hub fails fast at the phase boundary on corrupt state rather
  than settling a wrong number `[source-verified: lat.md/invariants.md:7]`.

## Economical (separate from support cost)

No profitability conclusion is claimed: no run was executed. A
**source-derived sketch** (estimate, wide uncertainty) for 40 acres:

| Line | Estimate | Basis |
|---|---|---|
| Yield at 85% quality, no stress | 90 × 0.85 = 76.5 bu/ac → 3,060 bu | ceiling × cumulative quality `[source-verified: src/farmbench/engine/yield.ts#biologicalYield]` |
| Price, no contract | 400 × 0.8 = 320 ¢/bu → 979,200 ¢ | contract fallback `[source-verified: src/farmbench/engine/timing-curves.ts:1047-1110]` |
| Price, food-grade contract | (400 + 75) ¢ × 3,060 = 1,453,500 ¢ | programme row `[source-verified: src/farmbench/engine/specialty-contracts.ts:765-789]` |
| Seed | 4,500 ¢ with `seed-oats` inventory, up to 144,000 ¢ provisional | Gate 9 arithmetic |
| Harvest cost | 3,060 × 80 ¢ = 244,800 ¢ | 20% of reference price `[source-verified: src/farmbench/engine/crop-valuation.ts:10-11, :42-67]` |
| N, fuel, drying, storage, labour | not computed | no runtime costs; oats has no elevator drying band |

Even before N and machinery costs the sketch shows the contract premium and the
seed-source choice can dominate the margin, which is why their exactness matters.
Support cost (tool calls, context, compute) is a benchmark cost and is not part
of this farm-viability sketch `[source-verified: lat.md/scoring.md:45-63]`.

## Verdict

**Not verifiable for the runtime half; source structure is consistent.**
Repeatability, termination and the economic result are declared by source
structure and arithmetic only. A second season was not executed.
