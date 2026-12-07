# Stage 6 — Forage disaster aid

`FORAGE_DISASTER_EVENTS`, `evaluateDisasterAid`, eligibility and payout settlement.

## What works

- `FORAGE_DISASTER_EVENTS` ([[src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS]]) includes `drought`, and every listed id exists in the events catalog.
- The workflow is state-backed: the agent files a loss record through `file_disaster_aid_documents` ([[src/farmbench/tools/registry/logistics.ts]]), which requires the event to cover the loss day, then claims aid ([[src/farmbench/tools/registry/disaster-aid.ts]]) which checks event linkage, the 30-day notice clock, documents, acres and the per-event/field/year recovery cap.
- Pools are persisted back after each payout (`programsState.funds`) and claims are deduplicated, so repeated claims cannot mint cash. Payment posts to receivables with a scheduled grant payment after the lag.

## What is broken or missing

- Eligibility is event-only: `disasterEventActiveOnDay` requires a `drought` row in `state.events`. A drought *regime* (which the livestock tick treats as drought and which withers pasture) is ineligible for aid. An agent in a regime-only drought sees drought pressure but is refused aid.
- `disasterAidStatus` filters events by whether they are active *today*, so an event that ended but whose 30-day notice window is still open drops out of the status list.
- `eventCoversLossDay` looks the event up under `state.clock.yearIndex` (current year), not the loss day's year, so a filing after a year rollover fails to link.

## How to fix

Accept regime-derived drought in aid eligibility (or persist a declared drought event when the regime is drought), list events within the notice window, and derive the event year from the loss day. See F-H2, F-L1 and F-L2.
