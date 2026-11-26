# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional (technical loop), economically not viable.** The build→stock→Night→harvest→sell chain is wired, settles cash and survives ticks; a fixed-seed fish year cannot make money under source constants, no fish lifecycle driver/reference exists, and several guard paths are missing.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | All core fish tools registered once | `crop-animal-expansion.ts:356-594` |
| Reachable | Pass | Owned-field/crew/cash/work-order prerequisites have enabling tools | `animal-enterprises.ts:433-453,469-475,586-604` |
| Executed | Pass | Night system unconditional; handlers mutate state and post ledger | `systems.ts:114-124`; `animal-enterprises.ts:465-468,534-537,697-700,785-792` |
| Effective | Pass (state) / Fail (water/season/feed) | Growth, health, survival, grade and lot value persist | `:357-411,607-619` |
| Observable & recoverable | Partial | Status, observation pond slice, alerts, opportunities; no water/season/lot-grade publication | `observe-views.ts:2343-2355`; `observe-alerts.ts:1125-1146` |
| Settled & durable | Pass | Ledger cash re-derived at each posting; pond and inventory survive the next tick and year index via `assertStateInvariants` | `tick.ts:103`; `invariants.ts#assertStateInvariants` |
| Repeatable & economical | Fail | Second 120-day cycle exceeds the 365-day horizon; negative gross margin; no fish reference lane | source arithmetic below; `lifecycle-drivers.ts:193-198,937-943` |

## Full trace

- **Public tool / exact schema.** All seven fish tools plus the read-only preview use generated closed schemas; no required-alternative groups in `registry.ts#REQUIRED_TOOL_ARGS`; dispatch uses broad domain validation (`registry.ts:221-256,380-428`).
- **Registration / availability predicate.** Single entries; no duplicates (duplicate-name assertion `registry.ts:432-441`); no state predicate; provider-visible (`registry.ts:520-522`).
- **Handler.** Stages 1–11 handlers; all write through immutable state spreads and `postLedgerEntry`.
- **Engine mutation.** Pond capital `400,000¢/acre` (`:28,447`), fingerling+feed `300¢` each (`:29-30,525-526`), care `500¢×acres` (`:82,696`), water constant 2000 L/acre/day (`:90,388`), mortality `0.005/day` (`:89,374`), growth 120 days to 1.5 lb (`:31-32,379-382,607-612`), grades ≥85/≥70 → A/B/C with 1.1/1.0/0.85 (`:77-81,93-96,245-251`), price 180¢/lb catalog-backed (`:33,49-76`; `catalog/provisional.ts:836-844`).
- **Scheduler / Night caller.** `systems.ts#createAquacultureSystem:114-124` in unconditional set (`systems.ts:146`, `tick.ts:34`); `runTick` asserts invariants at `:103`. `harvestFishPond` closes its work order directly and the scheduler later records `settlementFailedReason` for crop `fish` (`scheduler/index.ts:114-143,1660-1690`; `crop-completion.ts:1460-1467`) — no crash, but a misleading failure.
- **Persisted state + invariants.** `assertExpansionState` (`invariants-extra.ts:164-178`) checks pond count/acres/fingerlings; `assertStateInvariants` hub checks ids and safe-integer sweeps (`invariants.ts#assertStateInvariants`); pond ids deduplicated at build/stock/work-order/lot notices via `uniqueNoticeId`. No pond-ID uniqueness invariant, no per-acre invariant, no water/mortality invariant.
- **Observation / alert.** Pond slice, alerts, opportunity and lifecycle-chain read exist; 120-day target and 60/330 season bounds are not in the pond observation (FP-09).
- **Ledger / NAV settlement.** Four postings: build `(equipment debit, cash credit)` `:465`; stock `(livestock debit, cash credit)` `:534`; care `(feed debit, cash credit)` `:697`; sale `(cash debit, livestock_sales credit)` `:785`. `finance.cashCents` is re-derived from the ledger at each. NAV counts the pond structure at full basis (`scoring.ts:259-281,465`) and the fish lot through generic inventory valuation; no separate fish bucket exists.
- **Exact source symbols / evidence class.** `source-verified`: all above. `committed-artifact`: `docs/reference/scripted-year-baseline.json` and `lat.md/validity-evidence.md#Baselines` — the published 365-day reference is a crop-and-layer script (README.md line 5; `runner/scripted.ts` has no fish calls); `lifecycle-drivers.ts#aquaculture_year:193-198,937-943` calls only `get_enterprise_status`, which has no aquaculture content (`registry/diversification.ts:362`). `runtime-probed: none`.

## Fixed-seed reconciliation (source-derived, seed 3 / standard / canonical opening / 365 days)

Take one 1-acre owned pond, stock 500 fingerlings at day 60, care daily, harvest day 180, sell the lot:

- Cash out: pond capital 400,000¢ (retained as a NAV asset, not consumed); fingerlings+feed `500×300 = 150,000¢`; care `120×500 = 60,000¢` (1 acre).
- Surviving fingerlings: `500 × 0.995^120 ≈ 274` (perfect care, benign weather) → `round(274×1.5) ≈ 411 lb`.
- Grade A lot basis: `411×180×1.1 = 81,378¢` → payable `411×180 = 73,980¢` because of the grade cap (FP-02).
- Net cash/NAV effect ignoring the retained structure: `73,980 − 150,000 − 60,000 = −136,020¢`. Including the structure's 400,000¢ book value, NAV still falls because 610,000¢ of cash left for 473,980¢ of value returned + a 400,000¢ asset that was paid for with cash (cash −610,000, asset +400,000, sale +73,980 → net −136,020).

The decisive statement is independent of seed: maximum payable per **stocked** fingerling is `1.5 lb × 180¢/lb = 270¢`, below the 300¢ charged, before mortality and care. No seed can make this enterprise profitable under the shipped constants. This is a source-only proof of non-viability; it does not assert dispatcher success.

## Guard-path evaluation (source-verified)

| Guard | Behavior |
|---|---|
| 21st pond | `POND_LIMIT_REACHED` at `animal-enterprises.ts:425-427`; fails safely |
| Over-stocking acre | `FINGERLING_CAP_EXCEEDED` at `:517-524`; fails safely |
| Out-of-season harvest/sale | **No guard** (FP-06) |
| Water shortfall | **No path exists** (FP-03) |
| Underfed fish | **No ration state** (FP-05) |
| Dead-fish sale | No lot can be created; no explicit rejection code (FP-04) |
| Duplicate pond id | `uniqueNoticeId` at build (`:456`); invariant does not enforce (FP-10) |

## Repeatability

A second cycle within the same 365-day run would stock again at day 180+ and need 120 more days to day 300 — mathematically possible before day 330 *if* the pond is re-stocked after harvest, but `harvestFishPond` strips the stocked fields (`:647-674`) and `stockFishPond` refuses only if `fingerlings !== undefined` (`:511-513`), so a restock is structurally reachable; the structure and pond persist. This is a source inference, not a runtime-probed result. A full second cycle is not exercised by any lifecycle driver.

## Stage-specific findings

- **FP-01 (Critical)** — recalibrate price/cost so a fish year can clear a positive margin; source arithmetic proves the current constants cannot.
- **FP-12 (Low)** — `aquaculture_year` driver does not exercise the pond loop; add a build→stock→night→harvest→sell lane with a published NAV delta.
