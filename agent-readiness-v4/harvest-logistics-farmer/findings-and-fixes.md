# Findings and fixes — harvest-logistics farmer (v4)

Re-derived against current source. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed)**; v3 NAV figures are historical. Status: `FIXED` = v3 finding closed by an applied post-v3 fix; `still-open` = confirmed present now. No NEW/REGRESSED findings surfaced.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| HL-1 | Critical | still-open | `bookCustomCrew` lacks `startDay <= 365` bound; next-tick crash. |
| HL-2 | Critical | still-open | `assignGrainCart` lacks `cartCapacityBu >= 1` guard; next-tick crash. |
| HL-3/4/5/6 | High | still-open | Cosmetic carts, write-only straw, detached crews, neutral reputation. |
| HL-7 | High | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no logistics band. |
| HL-8/9/10 | Medium | still-open | Duplicate IDs, no cancel, raw vs adjusted quotes. |
| HL-11/12 | Low | still-open | Alert mismatch, loose argument semantics. |
| G-1…G-4 | — | FIXED | Working items re-confirmed by source. |

---

## HL-7 (High) — still-open (partial): profitability

`docs/reference/scripted-year-baseline.json:18-43` seed 1 −478,835c with `profitable: false`, seeds 2/3 +945,707c/+1,469,650c with `profitable: true`; `scripts/check-reference-year.ts:40-55` fails closed when a published flag disagrees with recomputed profit. Residual: seed 1 is unprofitable, no `harvest_logistics_year` driver/band exists, and the v3 "coordination has zero NAV effect / crew strictly worse" result was not re-probed.

## HL-1 (Critical) — still-open: `startDay` unbounded

`src/farmbench/engine/harvest-logistics.ts:110-122` validates only `Number.isFinite(startDay/days)`, `days >= 1` and `startDay >= clock.day`; no `startDay <= 365` check. The invariant requiring a valid booking remains in `src/farmbench/engine/state/invariants-extra.ts`. **Fix:** require integer `startDay` in `[clock.day, 365]` and integer `days >= 1` before persisting; add a dispatcher regression asserting rejection and a clean next `advance_one_day`.

## HL-2 (Critical) — still-open: cart capacity unguarded

`src/farmbench/engine/harvest-logistics.ts:73-104` `assignGrainCart` accepts any `cartCapacityBu` (used only in the starvation-risk formula at `:87`); no `>= 1`/finite guard. **Fix:** validate `cartCapacityBu >= 1` and finite before persisting.

## HL-3/4/5/6 (High) — still-open

- **HL-3:** `cartId` is still a caller string and `cartCapacityBu` caller-supplied; `starvationRisk` (`:85`) feeds only the alert and an invariant bound, never scheduler/yield (source-verified).
- **HL-4:** no `strawFate` consumer exists in `src/farmbench/engine` (grep-verified; writer at `harvest-logistics.ts:188` only).
- **HL-5:** flat `CUSTOM_CREW_COST_CENTS_PER_DAY` still at `harvest-logistics.ts:13`; no pool/quote/reputation/work order (`:110-165`).
- **HL-6:** only reads of `getCounterpartyReputation(state,'contractor')` remain (`src/farmbench/tools/registry/machinery.ts:126,877`); no `adjustReputation(...,'contractor',...)` (grep-verified).

## HL-8/9/10/11/12 (Medium/Low) — still-open

IDs still `CART-${orderId}` (`:90`) and `CREW-${clock.yearIndex}-${crewId}` (`:154`); no `cancel` action in `harvestLogisticsToolEntries`; `get_contractor_market` still uses raw quotes; alert doc/over-broad behaviour and loose `days` semantics unchanged (source-verified). Fixes as per v3: unique ids + uniqueness invariant, a cancel action posting `cancellationPenaltyCents`, adjusted quotes in the market read, crew-overlap alerts gated on harvest orders, and a single normalized integer `days`.

## Verified working (FIXED / no action)

G-1 `manage_harvest` registered and provider-visible with fallback args; G-2 `harvestLogisticsAlerts` reach `buildObservation`; G-3 crew booking/cancellation post balanced ledger entries (`:138`, `machinery.ts` cancellation) and non-overlap (`SLOT_FULL` at `:129`); G-4 scheduler posts fuel/wear (`src/farmbench/engine/scheduler/index.ts`).

## v3 findings closed by applied fixes

None fully closed. HL-7 remains still-open (partial: published flags verified bidirectionally but seed 1 unprofitable, no logistics band). All other HL findings retained as still-open.
