# Stage 1 — Orientation

The agent begins a season and must discover that custom work exists, what rate and units are on offer, whether a licence is needed and how much phase cap remains before it commits labour. **This stage is the weakest link:** the dispatcher tools and a generic profit opportunity exist, but `buildObservation` publishes no custom-work offers, rate, licence or cap data, and the `custom_work` opportunity is invisible until an ancillary record already exists. The seed-1 probe reached the tools by direct name, not from observation.

## What works

- The two public tools are registered and callable in interactive phases: `post_custom_offer` (`src/farmbench/tools/registry/finance.ts:1664-1712`, order 58.5) and `record_ancillary_income` (`:1717-2074`, order 59), both `phase: 'M/A/E'`. The seed-1 probe invoked both with `OK` codes, and the committed schemas list them (`docs/reference/tools/finance-31.json:3`, `finance-32.json:3`). [[lat.md/tool-catalog#Money and risk]]
- A generic labelled opportunity is published: `custom_work` has `label: 'Record custom-hire ancillary income'`, `tool: 'record_ancillary_income'`, `requires: 'a completed neighbour job'` (`src/farmbench/engine/profit-opportunities.ts:290-294`), and `buildObservation` projects `{id, tool, label, requires}` into `Observation.opportunities` (`observe.ts:573,1972-1979`). [[lat.md/tools#Observations]]
- Agent-visible counterparty reputation is published when the seam exists: `buildObservation` maps every `state.reputation.counterparties` entry to `{id, score, band}` via `reputationBand` (`observe.ts:1895-1903,2020`), so a standing hit is at least observable after it happens.
- Owner availability is observable for the hour-conflict check: the handler reads `state.extendedSystems?.ownerInjury?.unavailable` (`finance.ts:1806-1810`) and `get_owner_status` publishes owner condition and blocked capabilities ([[lat.md/community-welfare#Owner work capacity]]).

## What is broken or missing for an AI agent

- **No custom-work view.** A precise scan of `buildObservation` (`observe.ts:1-3210`) finds no ancillary, offer, rate, licence or phase-cap field. `Observation.opportunities` is sliced to `MAX_OBSERVED_OPPORTUNITIES` (`observe.ts:44,1972-1979`), and the `custom_work` opportunity has relevance weight 0 until `extended['ancillary'] !== undefined` (`profit-opportunities.ts:435,518-520`), i.e. until the agent has already recorded custom work — a cold-start dead end for an agent that only reads observations. `post_custom_offer` has no opportunity entry at all. [[lat.md/agent-readiness#Sales and valuation prompts]]
- **No enabling hint for the offer gate.** Once an offer is posted, settlement rejects a call without a matching `offerId` (`finance.ts:1738-1747`) and a licence-required offer without `custom_work_licence` (`:1775-1787`), but nothing in observation tells the agent to call `post_custom_offer` first or that `licenceGranted:true` can seed the licence (`:1694-1699`). The agent must guess by trial and error.
- **Phase-cap telemetry is write-only from the agent's view.** The cap state is persisted to `state.extendedSystems.ancillary` (`finance.ts:2034-2045`; seam `state/types.ts:219-225`) and echoed in a tool result as `phaseCapCents`/`dominanceTripped`, but no observation exposes `capPhase`, `recordedThisPhaseCents` or remaining cap, so the agent cannot plan which phase to book in.
- **Generic schemas do not orient the caller.** The committed input schema (`docs/reference/tools/finance-32.json:9-14`) is the broad fallback with no required fields (`finance-32.json:1006-1009`); `offerId`, `rateCents`, `units` appear as unrelated optional keys (`:528,631,899`), so a native tool-caller sees no signal that a published offer should precede settlement. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

1. Add a `customWork` view to `Observation` (and populate it in `buildObservation`, `observe.ts:1965-2020`) carrying `listedOffers: [{offerId, rateCents, units, licenceRequired}]`, `phase`, `phaseCapCents`, `recordedThisPhaseCents`, `remainingCapCents`, `licenceHeld` and `dominanceTripped`.
2. Add a labelled `post_custom_offer` opportunity with `requires: 'a neighbour job to price'` so the prerequisite chain is discoverable before any ancillary record exists, and raise `custom_work` relevance when an offer is listed as well as when `ancillary` is active.
3. Emit an observation alert/enabling hint on `NO_OFFER` and `LICENCE_REQUIRED` results pointing at `post_custom_offer` with the exact arguments, instead of relying on the bare rejection code.
4. Give `post_custom_offer`/`record_ancillary_income` narrow hand-written argument schemas with `offerId` required on settlement; keep the broad fallback only for legacy persistence.

## Evidence

Source-verified: `src/farmbench/tools/registry/finance.ts:1664-1712,1717-1747,1775-1787,1806-1810,2034-2045`; `src/farmbench/engine/observe.ts:44,573,1895-1903,1965-2020,1972-1979`; `src/farmbench/engine/profit-opportunities.ts:290-294,435,518-520`; `src/farmbench/engine/state/types.ts:219-225`; `docs/reference/tools/finance-31.json:3,983-986`; `docs/reference/tools/finance-32.json:3,9-14,1006-1009`. Seed-1 probe (ran, EIO not reproduced): both tools invoked by direct name with `OK`; no observation call was part of the loop. [[lat.md/tool-catalog#Money and risk]] [[lat.md/tools#Observations]]
