# Grain-grade-haircut farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales/valuation strategy** — inspect a lot's grade and buyer terms, call `sell_spot`, and reconcile the grade haircut in settled cash and receivables — can run a 365-day season through FarmBench's public tool surface. The persona ignores fertility, livestock and home life: grade-to-price transmission is the whole edge. This is an original v2 re-derivation from current source, not a copy of the v1 audit in `agent-sales-readiness/13-grain-grade-haircut-farmer/`.

## Scope and method

- Grounded in `README.md` and the non-test docs, especially [[lat.md/events-markets#Markets and prices]], [[lat.md/enterprise-economics#Chains and sale paths]], [[lat.md/crops#Yield and harvest]], [[lat.md/marketing-channels#Elevator and freight]], [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/tool-domains#Result codes]], [[lat.md/validity-evidence#Baselines]].
- Opened every section-4 symbol and traced all callers: `settledLotPriceCents`, `qualityAdjustedPriceCents`, `GRADE_DISCOUNTS`, `gradeDiscountFromPriceCents`, `buildSettlementTicket`, `sell_spot`, `observe.ts#buildObservation` and the schema fallbacks.
- No live model provider was invoked. The fixed-seed (`--seed 1`) probe failed three times with injected `EIO reading ...` errors (then a shell-level `Input/output error`), so no runtime value is invented; evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Probe unreproducibility is F-08.

## Verdict

**Partially ready.** The named suspect seam is disproven: grade haircuts are computed from one canonical table, applied inside `settledLotPriceCents`, settle through `sell_spot` and are observable on saleable lots with an enabling tool. The single most important remaining gap is that the **twin settlement surfaces still diverge in authority**: `buildSettlementTicket` and `gradeDiscountFromPriceCents` are live only as quoted/diagnostic figures, while cash is posted by a separate `sellSpotLot` math path, and two published helpers have no production caller; no fixed seed makes a grade-aware year profitable.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Saleable lots expose grade, discount rate, reputation-adjusted quote and `sell_spot` enabler. |
| 2. Grade formation | [stage-2-grade-formation.md](stage-2-grade-formation.md) | Harvest writes grade onto the lot; storage/drying regrades are real mutations. |
| 3. Discount helpers | [stage-3-discount-helpers.md](stage-3-discount-helpers.md) | **Fixed:** one canonical rate table drives both price helpers; they agree numerically. |
| 4. Buyer quote | [stage-4-buyer-quote.md](stage-4-buyer-quote.md) | `sell_spot` engine quote is authoritative and caller prices are rejected. |
| 5. Settlement ticket | [stage-5-settlement-ticket.md](stage-5-settlement-ticket.md) | Ticket is a quoted projection; cash is posted by `sellSpotLot` on a parallel path. |
| 6. Competing helper | [stage-6-competing-helper.md](stage-6-competing-helper.md) | `gradeDiscountFromPriceCents` is live but diagnostic; two published helpers are dead. |
| 7. Regrade opportunity | [stage-7-regrade-opportunity.md](stage-7-regrade-opportunity.md) | `dry_batch`/aeration mutate lot moisture, grade and value. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Haircut reaches cash in mechanic artifact; no seed is profitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-08, resolved-since-v1 list and fix order. |

## Cross-cutting facts

- Canonical haircut chain: `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) → `gradeDiscountRate` (`:43-45`) → `qualityAdjustedPriceCents` (`:61-69`) → `settledLotPriceCents` (`:109-194`) → live sale sites `markets-tool-sell-spot.ts:398`, `logistics.ts:1064`, `market-channels.ts:573`, `markets-specialty.ts:1021`. [[lat.md/enterprise-economics#Chains and sale paths]]
- `GRADE_MULTIPLIERS` is derived from `GRADE_DISCOUNTS` (`market-sale-paths.ts:209-217`), so the two tables cannot disagree — v1 F-06 is resolved.
- Observation: `saleableLots` exposes `grade`, `gradeDiscountRate`, `buyerStandingMultiplier`, `netQuoteCentsPerUnit` and `enablingTool: 'sell_spot'` (`src/farmbench/engine/observe-views.ts:325-375`). [[lat.md/tool-catalog#Observation and memory]]
- Ticket vs cash: `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:753-817`) is called by the quote tool at `src/farmbench/tools/registry/logistics.ts:463` and returned as `ticketLines`/`settlementCents` data; the cash-posting `settle_elevator` path calls `sellSpotLot` at `logistics.ts:1164-1180`. [[lat.md/marketing-channels#Elevator and freight]]
- Competing helper: `gradeDiscountFromPriceCents` (`market-sale-paths.ts:48-54`) is called at `logistics.ts:1144` but its value is only echoed as `canonicalGradeHaircutCents` at `:1319`; the ticket line uses a different derived value (`:1153`).
- Anti-mint: `sell_spot` rejects caller price aliases with `INVALID_SALE / CALLER_PRICING_IGNORED` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-143`; aliases at `src/farmbench/engine/markets.ts:91-102`).
- Artifact: `docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` with positive target value flow and `profitCents: -6309`; full-year seeds −470,673 / +883,993 / +1,511,275 while prose quotes different numbers. [[lat.md/validity-evidence#Baselines]]
