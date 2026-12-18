# Stage 1 — Orientation

**Prompt stage:** does `buildObservation` show honey grade, buyer standing, capacity bands and
sale terms before a sale?

**Stage verdict: PARTIAL.** Grade and buyer band are visible (band per colony, grade only for the
lead hive); capacity bands, the paid premium and the sale tool are not. Two readouts are actively
misleading: the lead-hive credential slice and the generic saleable-lot board.

## What the docs intend

- `lat.md/livestock.md` (Apiary) makes `apiaryObservationProjection` the agent-facing readout, and
  says `get_apiary_quality` publishes split readiness, winter risk and an enabling-tool hint.
- `lat.md/marketing-channels.md` (Direct channels) says standing is part of the direct channel
  terms and that a buyer with poor reliability pays less.
- `lat.md/community-welfare.md` (Community standing) says standing is persisted and re-validated
  by the invariant hub, so it cannot be re-rolled by a caller.
- `lat.md/tools.md` (Observations) says a bounded `opportunities` list names each lever's `tool`,
  `label` and `requires`, so a text-only agent can act on it.

## Traced reality

- `src/farmbench/engine/observe.ts#buildObservation` includes apiary rows through
  `src/farmbench/engine/observe-views.ts#projectApiaryBlocks` → `ApiaryObservation`
  (`observe-views.ts` 4372–4409): health, population, honeyKg, mite level, withdrawal flag,
  `buyerStanding` **band only**, placement, bloom, stored grade and storage conditions.
- The credentials slice (`observe-views.ts` 1706–1744) publishes `honeyGrade` (grade, moisture,
  multiplier) and `honeyBuyerPremiumPct` **from `state.apiary[0]` only**, plus
  `honeySaleBlocked` from `apiarySaleBlocked`.
- `src/farmbench/engine/observe-alerts.ts#apiaryStorageAlerts` (2735–2770) publishes taint and hold
  alerts with `get_apiary_quality` / `get_food_safety_status` as enabling tools.
- `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` has a `bees` lever
  "Manage hives and sell honey" whose `tool` is `manage_bees` (149–158), visible once
  `state.apiary.length > 0` (561–566).

## What works

- Buyer band per colony is state-derived and visible; the apiary hold/taint alerts are actionable
  and name real registered tools.
- `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts#apiaryQuality`, 806–899) adds
  standing score/band, split blockers, winter risk, forage index, Varroa season factor, chore cap
  and withdrawal countdown.

## What is broken or missing for an AI agent

- **F5a Lead-hive-only credentials.** The observation grades `state.apiary[0]` while the sale grades
  the worst of every colony (`registry-livestock-sales.ts` 1088–1113, 649–676). A healthy lead hive
  hides a sick second hive that will set the paid price.
- **F5b No capacity bands or paid premium.** Nothing in `buildObservation` or
  `get_apiary_quality` publishes the 100/500/2,000 lb band caps or the 0/2/6% band premium
  (`apiary-quality.ts#buyerChannelGate`, 1015–1045). The agent learns them only from a rejected or
  dry-run sale.
- **F5c Saleable-lot board misprices honey.** `buildSalesObservationSlices` (`observe-views.ts`
  1261–1335) puts every inventory lot on one crop board: honey has no `state.market` quote, so
  `basePriceCentsPerUnit` is 0 and `netQuoteCentsPerUnit` floors to 1 cent, `buyerStandingMultiplier`
  is the elevator's, and the honey band is absent.
- **F5d Phantom grade readout.** `quality.apiaryGrades` reads `(colony as ApiarySeams).grade`
  (`observe.ts` 209–213, 357–360), but `ApiaryState` only defines `honeyGrade` (`bees.ts` 283) and no
  writer sets `grade`, so the row is always `null`.
- **F5e The honey lever names a tool that cannot sell.** `manage_bees` has no sell action; the sale
  is `sell_product` or `sell_direct`. The opportunity hint therefore points at hive management only.

## Fix

- Publish per-colony `honeyGrade` (settled), band, `premiumPct` from `BUYER_BAND_PREMIUM_PCT` and the
  band cap in `ApiaryObservation`; compute the credential slice from the same worst-of helper the
  sale uses (`honeyStateGrade`).
- Delete the legacy `grade` read in `observe.ts` or map it to `honeyGrade`.
- Exclude livestock products from the crop saleable board, or give them a livestock quote row that
  uses `sellLivestockProduct`'s own price chain (catalog base × grade × band).
- Point the `bees` lever at `manage_bees` for hive work and add a sell-side lever naming
  `sell_product`.

**Evidence:** source-verified (files/symbols above); no dispatcher probe was run.
