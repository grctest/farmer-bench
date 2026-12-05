# 73 — Findings and fixes (ranked)

All findings **source-verified** in current `src/farmbench` (runtime not re-probed; dispatcher/probe behaviour labelled where relevant). Each fix is a proposed exact change — not applied. Regressions are proposed scenarios, not run results.

## PA-01 — Medium (prompt still-open, confirmed) — `send_to_processing` ignores `herdId`, sells first matching herd
Evidence: reads only `species/headCount/pickupDay` and `findIndex(species && head>=headCount)` — `src/farmbench/tools/registry/markets.ts:1203-1232`. Schema fallback already admits `herdId` (`tools/input-schema-fallbacks.ts` COMMON keys). Sibling: `sell_product` scheduled pickup picks first matching herd — `tools/livestock/registry-livestock-sales.ts:1275-1282`.
Impact: agent cannot route a specific pen; wrong pen priced/removed, or gate-blocked first pen masks a clean later pen.
Fix: in `marketsToolEntries` send handler, read optional `herdId`; if present resolve that herd (species must match, else `VALIDATION_ERROR`), else keep first-match for compatibility. Mirror in `sellLivestockProduct` scheduled-pickup herd resolution (prefer lot lineage `sourceHerdId`).
Regression (+): two sheep herds (lame first, prime second) → `send_to_processing{herdId:prime}` removes prime head at prime grade. Regression (−): `herdId` of wrong species / unknown id → specific validation/unknown code, zero mutation.

## PA-03 — Medium — Future processor pickups book capacity under today; queue preview disagrees
Evidence: slot capacity passed is today's remainder (`markets.ts:1298-1314`), acceptance booked-head reads today (`1462-1481`), usage+slot ledger booked with `state.clock.day` (`1609-1619`) while due item uses future `slotDay` (`1562-1573`). Queue preview plans each future day against the same remainder and ignores scheduled bookings (`registry-livestock-depth.ts:107-118`).
Fix: book usage/slot-ledger under the slot day (`slot.slotDay` ordinal → year/day), pass that day's booked head to `processorDeliverySlots`/`processorDeliveryAcceptance`, and make `manageProcessorQueue` include `state.scheduled` processing items per due day.
Regression (+): capacity 10; book 10 head for day+3, then 10 for day+4 → both accepted, day+3 slot ledger =10. Regression (−): third 1-head booking for day+3 → `NO_DELIVERY_SLOT`/`DELIVERY_REJECTED`, no state change.

## PA-04 — Medium — Two processor handlers, divergent prices and extra gates
Evidence: send pricing `markets.ts:1401-1542` vs depth `auctionBookValue×grade×acceptance` `registry-livestock-depth.ts:691-700`; extras differ (stage 4 table). Same herd/head can book materially different receivables by tool choice with no preview.
Fix: extract one shared `processorPayoutForHerd(state,herd,head,context)` in `engine/livestock-processing.ts` used by both handlers (keep transport/standing/late-sale once), and align lot/residue holds or document the split in both tool descriptions.
Regression (+): same fixture herd via both handlers → equal `amountCents/payoutCents`. Regression (−): quarantined cull-product lot fixture → same accept/reject code on both.

## PA-05 — Medium — Quote previews do not match settlement formulas
Evidence: `get_cull_quote` uses caller `avgWeightKg/cullClass/monthsLate` or catalog defaults, not herd persisted weight (`quotes.ts:434-461`); livestock `get_auction_quote` uses default cull price + fixed draws `[0.25,0.5,0.75]`, no herd/condition/genetics/repeat-seller (`quotes.ts:570-591`). Actual auction/cull formulas: depth `134-177,353-410`; cull `animal-care.ts:997-1015`.
Fix: make both quotes call the settlement-side helpers with the named herd (`auctionBookValueCentsPerHead` equivalent + seeded draws for the current day/phase, `defaultCullPriceCentsPerHead` with herd weight/condition), or label them explicitly as species-reference estimates with `basedOn:'species-reference'`.
Regression (+): quote for a fixture herd equals next same-phase auction/cull net (within disclosed transport terms). Regression (−): quote with caller weight override → ignored/echoed, quote unchanged.

## PA-06 — Medium — Caller-chosen free transport uplift on auction/sell
Evidence: `transportCondition/transportHours` caller inputs (`registry-livestock-depth.ts:329-352`; `registry-livestock.ts:2727-2760` sell), multipliers in `transportWelfare` (`engine/livestock-welfare.ts:354-366`): careful+0h ≈1.02 vs standard+4h ≈0.97, no transport cost charged. Cull/send hardcode standard/4h.
Fix: charge a published transport cost for `careful` (or derive condition/hours from a persisted transport booking), at minimum echo `transportCostCents` in both handlers.
Regression (+): careful transport net ≤ standard net after cost for identical fixture. Regression (−): `poor`+>8h still records welfare violation and applies mortality.

## PA-02 — Low — `send_to_processing` does not accept `head` alias
Evidence: `numberArg(input,'headCount',0)` only (`markets.ts:1204`); depth handlers accept `head` (`registry-livestock-depth.ts:262-266,489-493`). Fallback schema admits both.
Fix: `numberArg(input,'headCount', numberArg(input,'head',0))` (and validate integer >0 before herd lookup).
Regression (+): `{species, head:5}` books 5 head. Regression (−): `{species, head:2.5}` → `VALIDATION_ERROR`, no mutation.

## PA-07 — Low — Weight advice: dead `finish`, invalid weights silently classed light
Evidence: `weightClassAdvice` only returns wait/sell (`engine/market-rhythm.ts:155-167`); tool passes `numberArg(weightKg,0)` unvalidated (`tools/registry/market-rhythm.ts:83-94`).
Fix: validate finite positive `weightKg` (`VALIDATION_ERROR` otherwise) and either emit `finish` for the light band or remove it from the type.
Regression (+): cattle 500kg → `target/sell`. Regression (−): missing/negative/`NaN` weight → `VALIDATION_ERROR`, no advice invented.

## PA-08 — Low — Auction unsold discards gate state; scheduled/proc ids reuse `length+1`
Evidence: unsold branch returns pre-gate state (`registry-livestock-depth.ts:411-416`) while sold path uses `gate.state` (`437-458`); processor scheduled ids use `scheduled.length+1` (send `markets.ts:1564`, depth `737`) after Night removal can shrink length.
Fix: return `gate.state` on unsold; mint scheduled ids from a persisted high-water/ledger sequence (as movements do) instead of array length.
Regression (+): evasion-flagged herd, unsold auction → fine state persisted once, retry does not repost. Regression (−): book→settle→book same day next cycle → distinct scheduled ids, second pickup posts once.
