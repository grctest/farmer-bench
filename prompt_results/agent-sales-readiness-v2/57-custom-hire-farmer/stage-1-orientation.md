# Stage 1 — Orientation

Question: does `buildObservation` surface custom-work offers, licence, rate and
phase caps before the agent commits?

## What the engine exposes

- The sales projection has a `customHire` slice declared at
  `src/farmbench/engine/observe.ts:3561` and floored in
  `SALES_SLICE_FLOOR` (`src/farmbench/engine/observe-views-slices.ts:158`) so the
  character budget cannot prune it once present.
- It is built in `src/farmbench/engine/observe-views.ts:2739-2764` from
  `publishedCustomWorkOffers(state)` (`src/farmbench/engine/finance.ts:67`) —
  which reads only `custom_offer:*` rows the agent itself wrote to
  `programsState.applications` via `post_custom_offer`.
- The slice carries `offers[].{offerId, rateCents, units, licenceRequired,
  enablingTool}`, `buyerStanding`, `capCents` and one `enablingTool`.

## What the seed-1 probe observed (`runtime-probed`)

- `get_observation` before any offer: `sales` keys were
  `saleableLots, gradeDiscountLadder, assetSales, elevator` — **no `customHire`
  slice at all** (`ORIENTATION_BEFORE_OFFER`, also `buildSalesObservationSlices`
  unbounded).
- After `post_custom_offer`, the slice appeared with the posted offers, a
  duplicated `probe-offer` row and `capCents: null`
  (`ORIENTATION_AFTER_OFFER`).
- `quote_custom_job` (a separate read tool) *did* return the three
  neighbour-authored offers (`custom_harvest` 4000×2, `custom_tillage` 4500×3,
  `custom_harvest` 5000×4) with `hoursPerUnit`, `deadlineDay`, `fieldId` and
  `source` — none of which ever reach `get_observation`.
- No `opportunities` entry referenced custom hire or ancillary income.

## What is broken or missing for an agent

1. **Neighbour demand is invisible in the observation.** The offers the engine
   authors (the only ones with a per-offer deadline) are produced by
   `publishedCustomJobOffers` (`src/farmbench/engine/custom-job-market.ts:375`)
   and reachable only through the `quote_custom_job` tool; an agent reading the
   observation first sees no custom-hire task at all. F57-04.
2. **No phase caps.** The slice reports only `capCents`, which is the season
   headroom and is `null` until the first settlement writes
   `extendedSystems.ancillary` (`observe-views.ts:2753-2757`). The per-phase caps
   (`6000 / 9000 / 4500` cents, `PHASE_CAP_CENTS`, `ancillary-income.ts:17`) and
   the current phase's remaining room are never published.
3. **No licence state.** `custom_work_licence` (written by `post_custom_offer`
   with `licenceGranted: true`) is not surfaced; the offer row says
   `licenceRequired` but not whether the farm holds the licence.
4. **No deadline, no hours, no late-liability preview.** The neighbour offers
   carry deadlines and hours-per-unit; the observation slice does not, so an
   agent cannot see urgency or owner-hour conflict before accepting.
5. **Documentation routing.** `lat.md/marketing-channels.md` — the doc the
   prompt points at for "how custom-hire offers are listed and booked" — says
   nothing about custom hire; the authoritative description is
   `lat.md/enterprise-economics.md#Ancillary income`. F57-03.

## How to fix

- In `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts`),
  merge `publishedCustomJobOffers(state)` into `customHire.offers` (tagging
  `source: 'posted_offer' | 'neighbour'`) and include `deadlineDay`,
  `deadlineYearIndex`, `hoursPerUnit` and `fieldId`.
- Publish `phaseCapCents`, `remainingPhaseCapCents`, `phase` and
  `seasonRemainingCents` (defaulting to `SEASON_ANCILLARY_CAP_CENTS` when the
  ancillary seam is absent) instead of `capCents: null`.
- Publish `licenceHeld: applications.includes('custom_work_licence')` and the
  `enablingTool` pair (`post_custom_offer`, `accept_custom_job`,
  `record_ancillary_income`).
- Add a `Custom hire` section to `lat.md/marketing-channels.md` pointing at
  `enterprise-economics.md#Ancillary income` and the three tools.
