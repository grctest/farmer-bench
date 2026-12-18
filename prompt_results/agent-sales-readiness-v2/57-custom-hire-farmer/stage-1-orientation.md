# Stage 1 - Orientation

Does `buildObservation` surface custom-work offers, licence, rate and phase caps before the agent acts?

## What the design docs say

- `lat.md/tools.md` (Observations): `src/farmbench/engine/observe.ts#buildObservation` projects fields, herds, work orders, alerts, deadlines, notices, postings and the previous-day result into one `Observation`, with bounded advisory slices.
- `lat.md/enterprise-economics.md` (Ancillary income): the neighbour-authored custom-work market is reached from `quote_custom_job` and `accept_custom_job`; `record_ancillary_income` settles custom work; the phase cap exists to keep ancillary income a buffer.
- `lat.md/marketing-channels.md` is named by the audit prompt as the custom-hire listing doc, but a text search for `custom`, `hire` and `ancillary` returns **no matches**. The only engine doc that describes custom hire is `enterprise-economics.md`, and `lat.md/community-welfare.md` is likewise silent on custom-work standing effects.

## What the code does

- `src/farmbench/engine/observe.ts#buildObservation` attaches the sales projection at `observe.ts:4353` (`sales: salesView`). The projection is built by `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`observe-views.ts:1248`), called from `observe-views.ts:5338`.
- The custom-hire slice is `src/farmbench/engine/observe-views.ts` lines 1833-1854; its wire type is `src/farmbench/engine/observe.ts` lines 2424-2436 (`customHire`).
- The slice is populated from `publishedCustomWorkOffers(state)` only - i.e. `custom_offer:` entries on `programsState.applications` (posted by `post_custom_offer`). The neighbour-authored offers from `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` (lines 218-272) are **not** surfaced anywhere in the observation.
- The slice publishes: `offers[].{offerId, rateCents, units, licenceRequired, enablingTool}`, `buyerStanding` (contractor reputation), `capCents` (remaining season cap or `null`), and `enablingTool: 'post_custom_offer'`.
- `capCents` is `null` until `extendedSystems.ancillary` exists, and that seam is written only by the first `record_ancillary_income` settlement (`src/farmbench/tools/registry/finance.ts` lines 3192-3201). A posted offer alone does not create it.
- No phase cap is published anywhere: `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` (lines 41-47) is only re-exported through the public engine barrel (`src/farmbench/public/engine.ts`, `engine-misc.ts`); no observation or tool reads it.
- No deadline is published or enforced. `CustomJobOffer.deadlineDay`/`deadlineYearIndex` are written at `custom-job-market.ts:232-233` and `:265-266` and only travel inside the quoted offer payload; no settlement, expiry or deadline logic reads them (repo-wide search for `deadlineDay` finds only unrelated uses).
- The whole sales projection is squeezed into `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET` = 900 characters (line 48), and `customHire` is 10th in `SALES_SLICE_PRUNE_ORDER` (lines 51-69), so it can be deleted from the observation before the agent ever sees it.
- The `custom_work` profit opportunity is advertised whenever cash > 0 (`src/farmbench/engine/profit-opportunities.ts:598-600`) even with no offer and no harvest evidence, but gets relevance 25 only after the ancillary seam exists (`:775`, `:895-897`) - so on an opening farm it is available but ranked zero and usually not in the top-8 slice.

## Verdict

Partial. The slice is real and bounded, but it shows only one of the two custom-hire offer sources, none of the phase caps, no deadline, no late-liability or margin figure, and it can be pruned away entirely.

## Findings

- F57-13 (medium): observation slice is partial and prunable.
- F57-19 (low): posted offers have no expiry, so the slice never ages them out.
- F57-23 (low): docs named by the lens are silent on custom hire.

## Fixes

1. Always emit a compact `customHire` block (not only when a posted offer exists), sourced from both `publishedCustomWorkOffers` and `publishedCustomJobOffers`, with `phaseCapRemainingCents`, `seasonCapRemainingCents`, `nextDeadlineDay` and `lateLiabilityCentsIfMissed`.
2. Give the block a guaranteed slot (raise the prune priority or give it its own character budget), since it is the only place an agent learns the custom-hire loop exists.
3. Surface `phaseAncillaryCapCents(phase)` in the slice so the agent can see the per-phase ceiling before settling.
4. Turn offer deadlines into `DeadlineObservation`s so they reach the deadline wall like every other dated obligation.
