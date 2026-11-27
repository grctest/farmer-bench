# Stage 9 — When to wean, sell or cull, and price by quality

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock action:wean|wean_calves|sell|cull_advice`, `process_livestock`, `sell_product`, `send_to_processing`. |
| Reachable | PASS | Herd-gated; wean gate returns `WEAN_NOT_READY`; sale gate prerequisites enforced. |
| Executed | PASS | `weanFollowup` writes `weanedHead`; sale handlers post cash/receivables. |
| Effective | **FAIL** | Wean gate is bypassable by caller forgery **and** economically bypassable by `process_livestock`; price does not vary by grade. |
| Observable / recoverable | PASS | `WEAN_NOT_READY`, `cullQuoteForHerd`, gate codes with enabling tools. |
| Settled / durable | PASS | Cash/receivables post once; `headAlreadyRemoved` prevents double write-down. |
| Repeatable / economical | UNVERIFIED | No probe; full-price early-calf path makes any observed margin untrustworthy. |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `manage_livestock action:wean` args `headCount|head`, **`daysSinceBirth`**, **`weightKg`** — `tools/livestock/registry-livestock-followups.ts:1251-1270`; `cull_advice` — `cullClassForHerd` readout; `sell` args `head`, `priceCentsPerHead` (ignored), `cullClass`, `monthsLate`, `commissionBps`, `shrinkPct` — `tools/livestock/registry-livestock.ts:1434-1523`; `process_livestock product:'beef-calf'|'cull-cow'` — `tools/registry/animal-care.ts:775-829`. |
| Registration / availability | `manage_livestock` `available: livestock.length>0` — `tools/livestock/livestock.ts:18-21`; `FOLLOWUP_ACTION_HANDLERS` maps `wean`/`wean_calves` — `registry-livestock-followups.ts:1303-1340`. |
| Dispatch | `invokeTool` — `runner/dispatcher.ts:798`; `validateToolArgs` — `runner/tool-validation.ts:39`. |
| Handler | `weanFollowup` — `registry-livestock-followups.ts:1252-1301`; `sellLivestock` — `registry-livestock.ts:1434-1701`; `sellLivestockProduct` — `registry-livestock-sales.ts:258-1041`; `process_livestock` — `animal-care.ts:783-944`. |
| Engine mutation | `weanEligibility` (`WEAN_MIN_AGE_DAYS.beef_cow_calf=180`, `WEAN_MIN_WEIGHT_SHARE=0.35` → 87.5 kg) — `engine/livestock-growth.ts:218-292`; on success `herd.weanedHead += head` (`registry-livestock-followups.ts:1285-1288`), premium `weanedHeadPremiumCents = round(250*head*20)` = 5000¢/head — `livestock-growth.ts:298-305`; no inventory lot minted by wean. |
| Scheduler / Night caller | None for wean (synchronous). Pickup scheduled by `sell_product` with `schedulePickup:true` — `registry-livestock-sales.ts:317-330`, `:878-897`; Night pickup penalty — `engine/livestock.ts:597-656`. |
| Persisted state + invariants | `herd.weanedHead`, `herd.head`, `herd.valueCents`, `inventory` lots; `livestockSaleGate` output `weanedHead`, `weanedHeadPremiumCents`, `navCents` — `engine/livestock-sale-gate.ts:249-261`; invariant hub `state/invariants.ts:89`. |
| Observation / alert | `cullQuoteForHerd` — `registry-livestock.ts:1319-1350`; `cullPriceCurve` — `livestock-ration.ts:1094-1128`; `cullClassForHerd` — `livestock-cohorts.ts:1256-1296`; `priceDifference` reported in sale data. |
| Ledger / NAV | Live-head cull: price from weight×233¢/kg×condition factor (`livestock-breeding.ts:82-158`), `cash` debit/`livestock_sales` credit (`registry-livestock.ts:1620-1639`). Product sale: catalog 150000/140000¢ per head (`livestock.json:115-160`), `weanedPremiumCents` added on top (`registry-livestock-sales.ts:804-817`). |

## Assessment of the prompt's specific questions

- **Selling a calf too early forfeits value?** **No.** `process_livestock` accepts any live `beef_cow_calf` head (after the 6-day arrival standstill) and mints a `beef-calf` lot at 150000¢/head with no 180-day or 87.5 kg gate (`animal-care.ts:797-828`, `:872-929`). A 7-day-old calf sells at full weaned value. `source-verified` — **BC-01**.
- **Too late wastes feed against FCR 6?** FCR 6 exists in `SPECIES_GROWTH_CURVES` (`livestock-growth.ts:96`) but is not applied to beef cow-calf in the live tick (`GROWTH_SPECIES` excludes it — `livestock.ts:42`), so there is no feed-against-gain curve to waste. `source-verified` — **BC-04**.
- **Caller-forged wean?** Yes — `weanFollowup` reads `daysSinceBirth` and `weightKg` from arguments before calling `weanEligibility` (`registry-livestock-followups.ts:1258-1265`); forged eligible values mint `weanedHead` premium and NAV. `source-verified` — **BC-02**.
- **`cullClassForHerd` assigns `open_cow` when open / days open > 90 / BCS ≤ 2?** Yes — `livestock-cohorts.ts:1285-1295`; price multiplier 0.72 with lateness curve — `livestock-ration.ts:1110-1122`. `source-verified`.
- **Price differs by grade/condition and every outlet enforces the same settled truth?** Condition affects only the live-head cull price; product sales use flat catalog price × hardcoded `A` grade. `source-verified` — **BC-03**.

## Findings

- **BC-01 (Critical)** — wean-gate bypass and full-price early-calf mint. Fix: in `tools/registry/animal-care.ts#process_livestock invoke`, when `herd.speciesId === 'beef_cow_calf' && productId === 'beef-calf'`, call `weanEligibility` with **herd-derived** `ageDays`/`weightKg` (reject forged request) and reject before `removeHead`/lot mint; mirror the gate in `sellLivestockProduct` by requiring `herd.weanedHead >= quantity`.
- **BC-02 (High)** — caller-forged wean inputs. Fix: in `tools/livestock/registry-livestock-followups.ts#weanFollowup`, delete the argument fallbacks for `daysSinceBirth`/`weightKg` and use `herd.daysSinceBirth` / `herd.avgWeightKg ?? weightAtAgeKg(species, herd.daysSinceBirth)`.
- **BC-13 (Low)** — `manage_livestock action:sell` honours caller `commissionBps`/`shrinkPct` that can zero revenue (`registry-livestock.ts:1502-1523`); not a mint, but caller-controlled economics. Fix: derive both from buyer standing / contract state or clamp to catalog bands.

## Regression scenarios

- Positive: after fix, a calf at 180 days and 90 kg weans and sells at 150000¢ + 5000¢ premium; a 90-day calf is rejected by both `wean` and `process_livestock`. (Proposed.)
- Negative: today, buy 6 head, wait 7 days for standstill, `process_livestock product:'beef-calf' headCount:6` → `OK`, 900000¢ inventory lot (BC-01 negative-case evidence). `wean {daysSinceBirth:180, weightKg:250}` on a day-7 herd → `OK` and 30000¢ premium minted (BC-02 negative-case evidence). (Not executed.)
