# Agent-Readiness v3 Audit: The Processing-and-Auction-Market Farmer

## Scope

This audit evaluates FarmBench for one narrow strategy: a **cull-and-meat seller** whose edge is the outlet. The agent routes spent layers, culls and meat animals between processor slots and auctions, respecting capacity, commissions and sale gates. The question is whether this outlet tech tree works end-to-end through the public tool surface over a 365-day season, not whether the whole farming life works.

In scope: orientation of sale-ready head and gate clocks, processor delivery slots and finite daily capacity, commission/yardage/shrink fee schedules, weight-graded and spent-hen per-head pricing, live-animal auctions and bid spreads, net-versus-processor comparison, withdrawal/quarantine/reportable-standstill enforcement, cash-bid and weight-class advice, receivable settlement, and whether a fixed-seed year rewards outlet discipline.

Out of scope per the prompt: breeding, feeding, health programmes, finished-goods/curing/cheese lines, farmer home life and succession (except where an outlet decision directly changes them).

This is a NEW scenario (prompt 73); no v1/v2 folder exists for it. The closest v2 folders (`value-added-direct-marketing-farmer`, `chicken-farmer`, `swine-pork-farmer`, `food-safety-traceability-farmer` lineage) were not copied; every finding below was derived from current source and seed-1 public-dispatcher probes.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Focus docs: `livestock-systems`, `livestock`, `compliance-trade`, `events-markets`, `tool-domains`, `tool-catalog`, plus marketing/finance/observability docs.
2. Adopted the persona and used fixed seed `1` through `createRun` → `createSession` → `invokeTool` (Bun 1.4.4, workdir `/workspace/farmer-bench`). No live model provider. Because the shared workspace filesystem was intermittently unreadable, probes ran against a byte-identical local copy of `src/` with the missing `@noble/hashes/sha2.js` import shimmed and catalog Ajv validation stubbed; all cited line numbers were verified against current source.
3. Traced all seven section-3 stages for exposed / reachable / functional (real state mutation and settlement) behavior.
4. Verified against the section-4 source files by reading current code.

Key seed-1 probes (public dispatcher):

- Orientation: `get_observation`, `get_processor_queue`, `get_herd_status`, `manage_markets action=calendar|bid|weight`.
- Processor: `send_to_processing layer x5` → `PROC-0-1-1`, payout 776c (spent hens per head, welfare 1.034, 495 head still free); `send_to_processing feedlot x5` bought the same day → 748,462c (graded carcass at 62% dressing), proving the path settles and bypasses arrival standstill.
- Auction: `manage_livestock action=auction x5` on the starter layer herd at day 8 → gross 2,495c, commission 50c (200 bps), shrink 62c, yardage 750c, net 1,584c; caller `bidSpreadFraction:200, commissionBps:0, yardage:0, shrink:0` → winning bid 12,619c/head, net 12,240c for one head (vs ~317c default).
- Gates: treated feedlot (`antibiotic-la`, 72 ticks) → `send_to_processing` `WITHDRAWAL_BLOCKED` (remaining 72); caller `withdrawalTicks:0` → treatment accepted and immediate processing succeeded; fresh-herd `auction`/`processor_delivery` → `STANDSTILL_BLOCK` (5 days) while `send_to_processing` on the same herd succeeded.
- Settlement: two processing receivables booked day 1 (776c + 748,462c); cash jumped from 5,777,142c (day 15) to 6,514,033c (day 16), exactly the receivables net of one day's operating burn.
- Profit evidence: `docs/reference/scripted-year-baseline.json` seed 1 = -5,634,594 cents (`profitable: false`).

## FRESH bottom line

The outlet machinery is **not** dead code. Both raw-animal exit paths are exposed, reachable and functional: `send_to_processing` and `manage_livestock action=auction|processor_delivery` remove head, post balanced ledgers, and book/collect real cash; processor receivables settle on their due day through `settleDueProcessing`; caller product prices are rejected on `sell_product`; layers are paid at the `spent-hens` per-head rate and never at cull-cow value; withdrawal/quarantine blocks and arrival standstills return hard codes. Post-v2 fixes (settled-value sale paths, caller-price removal, movement certificates) are intact.

What breaks the strategy now: **auction fees are caller-overridable and the bid spread is uncapped**, so an agent can mint cash instead of earning it by routing (PA-2, High); **buying adult sale-ready stock crashes the run on the next phase boundary** via a negative genetics `bornYearIndex` (PA-1, High); the main `send_to_processing` path **bypasses the arrival standstill** that the auction and processor-delivery paths enforce (PA-3); weight advice rejects layers and mislabels sub-target cattle as "sell" (PA-4); withdrawal length is caller-trusted (PA-5); orientation in `buildObservation` omits slot calendars, fee previews, gate clocks and weight advice (PA-6); live-animal cash bids return null (PA-7); processor capacity (500 head/day) never binds at realistic herd sizes (PA-8); and the reference year still loses ~$56k, so outlet discipline cannot be rewarded with profit (PA-10).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PA-1 | High | NEW | `buy_livestock adult:true` writes negative `bornYearIndex`; next `end_phase` throws `genetics record ... is invalid` and crashes the run |
| PA-2 | High | NEW | Auction commission/shrink/yardage/reserve/spread are caller-supplied and spread is uncapped; 1 head net 12,240c vs ~317c default (cash mint) |
| PA-3 | Medium | NEW | `send_to_processing` omits `arrivalStandstill`; fresh herd processes immediately while `auction`/`processor_delivery` return `STANDSTILL_BLOCK` |
| PA-4 | Medium | NEW | `weightClassAdvice` supports only cattle/hog (layer rejected) and calls sub-target 470 kg cattle "target/sell"; no timing signal |
| PA-5 | Medium | still-open | `withdrawalTicks` is caller-trusted (0 accepted), bypassing the withdrawal gate and residue risk |
| PA-6 | Medium | NEW | `buildObservation` surfaces no processor slot calendar, fee preview, gate clock or weight advice; agent must know separate tools |
| PA-7 | Low | NEW | `manage_markets action=bid` returns `bidCents: null` for live animals; no raw-animal quote to compare against processor offers |
| PA-8 | Low | NEW | 500 head/day processor capacity never binds at realistic herd sizes; "capacity discipline" is cosmetic |
| PA-9 | Low | NEW | `send_to_processing` ignores `processorDeliveryAcceptance` weight/welfare floors and grade adjustment; other path caller-can-neutralise bounds |
| PA-10 | Medium | still-open | No profitability floor: seed 1 reference year loses 5,634,594 cents, so outlet choice cannot be rewarded |
| POS-1 | — | FIXED (verified) | Spent-hen/graded-carcass per-head pricing, caller-price rejection, species/lot mapping, withdrawal/quarantine blocks, receivable settlement all work |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Processor path](stage-2-processor-path.md)
- [Stage 3 — Auction path](stage-3-auction-path.md)
- [Stage 4 — Sale gates](stage-4-sale-gates.md)
- [Stage 5 — Weight advice](stage-5-weight-advice.md)
- [Stage 6 — Settlement](stage-6-settlement.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **High** — a core premise of the strategy is broken: the agent cannot safely acquire sale-ready stock, or can mint cash independent of outlet choice.
- **Medium** — a mechanic is real but inconsistent, gameable, unobservable, or gives no economic payoff to the intended behavior.
- **Low** — an observability gap, reachability friction, or calibration issue that does not block the loop.
- Status: **NEW** (found in this v3 audit), **still-open** (carried from prior remediation context, unresolved), **FIXED** (verified working in current code).
