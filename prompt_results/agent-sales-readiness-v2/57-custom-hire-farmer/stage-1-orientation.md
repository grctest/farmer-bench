# Stage 1 — Orientation

The agent must see that custom work exists, what rate/units to post, whether a licence is needed and how much cap remains before it books a job. **A `customHire` observation slice now exists, but the opportunity that would teach the agent about custom work stays at zero relevance until ancillary income already exists.**

## What works

- `buildSalesObservationSlices` publishes a `customHire` view when offers exist: each offer carries `offerId`, `rateCents`, `units`, `licenceRequired` and `enablingTool: 'record_ancillary_income'`, plus buyer standing, `capCents` and `enablingTool: 'post_custom_offer'` (`src/farmbench/engine/observe-views.ts:764-779`); the type is declared at `src/farmbench/engine/observe.ts:764-776`.
- `buildObservation` attaches the sales view (`observe.ts:1249`), and alerts/deadlines from the shared pipeline can point at the next action.
- A `custom_work` profit opportunity exists with label "Record custom-hire ancillary income" and tool `record_ancillary_income` (`src/farmbench/engine/profit-opportunities.ts:290-294`); a `custom_capacity` opportunity points at `hire_contractor` (`:296-300`).
- `post_custom_offer` is discoverable as the enabling tool in the observation slice (`observe-views.ts:777`).

## What is broken or missing for an AI agent

- **F-04 — circular discovery.** `custom_work` relevance is `customActive ? 25 : 0` where `customActive = extended['ancillary'] !== undefined` (`profit-opportunities.ts:553,636-638`). A fresh farm has no `ancillary` seam, so the opportunity never appears until the agent has already booked custom income. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- **F-04 — the slice is offer-only.** `slices.customHire` is assigned only when `offers.length > 0` (`observe-views.ts:772-779`); there is no view advertising that an offer *can* be posted, its licence requirement or the phase cap before posting.
- **F-04 — `capCents` is the wrong number.** The slice reports `state.extendedSystems?.ancillary?.incomeCents` (season-to-date income) as `capCents` (`observe-views.ts:776`), not `phaseAncillaryCapCents` (`src/farmbench/engine/ancillary-income.ts:46-52`) or the per-phase remaining headroom computed in settlement (`finance.ts:1779-1782`). An agent cannot tell how much it can still earn this phase.
- **F-07 — the schema does not require an offer.** `docs/reference/tools/finance-32.json` exposes `rateCents`/`units` as plain numbers with no required input fields, so a native tool-caller is told it may supply a price directly. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## How to fix

1. Make `custom_work` relevance non-zero on a fresh farm (e.g. `cashCents > 0`), and add a `post_custom_offer` opportunity to `visibleProfitOpportunities`.
2. Always emit a `customHire` slice with `phaseCapCents`, `recordedThisPhaseCents`, `remainingPhaseCapCents`, `remainingSeasonCapCents`, `licenceRequired` and `dominanceTripped`, even with no offers posted.
3. Replace the generic fallback schema with a narrow `record_ancillary_income` schema requiring `offerId` for custom work and excluding `rateCents`/`units`.

## Evidence

Source-verified: `observe-views.ts:764-779,213-247`; `observe.ts:764,1249`; `profit-opportunities.ts:290-300,553,636-638`; `ancillary-income.ts:46-52`; `finance.ts:1779-1782`; `docs/reference/tools/finance-32.json`. [[lat.md/tool-catalog#Tool catalog#Observation and memory]] No fixed-seed probe result is available (F-10).
