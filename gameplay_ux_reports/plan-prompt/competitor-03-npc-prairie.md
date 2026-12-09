# Neighbour Prairie (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-03-npc-prairie.md` against the current FarmBench dashboard.

## Verdict

Partially supported: Prairie's row can be read from `get_competitors` and contractor capacity data exists in tool output, but there is no capacity heatmap, attributed refusal panel or bounded-pressure lesson in the dashboard.

## What the prompt asks for

- Make Prairie's scale tangible: a large operation (about 1,120 acres) taking a big share of contractor capacity and elevator slots.
- Keep pressure fair and bounded: never permanently locked out; every refusal shows an enabling alternative.
- Show contention honestly with attributed capacity, not a vague "busy".
- Report relative NAV as unofficial context, separate from the official board.
- Preserve determinism per seed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Prairie rival card with scale | no | partial | no | `get_competitors` output in the inbox; no rival card |
| Capacity heatmap by week | no | partial | no | `get_contractor_market` returns eight weeks of crew-days; no calendar or heatmap |
| Attributed refusal with alternatives | partial | partial | no | Engine returns `CONTRACTOR_UNAVAILABLE` plus next week; `language.ts` explains the code, but no alternatives flow |
| Bounded pressure / reputation multiplier | no | no | no | Reputation exists in engine but no panel shows the capacity multiplier |
| Relative NAV strip | no | no | no | Only the player's NAV is shown |
| Determinism / no-arena states | no | no | no | No arena state in the UI |

## Gaps

- Capacity is a text table inside an inbox entry; no week-by-week view with owner breakdown.
- Refusals show a code but not Prairie's share or one-click alternatives.
- No reputation panel or explanation that reputation expands effective capacity without creating crew-days.
- No relative NAV and no explicit separation from the official board.
- The UI has no notion of an absent arena.

## Proposed UX

Add a **Contractor Market** capacity calendar in Manual and a matching Guided Farm tip when a week is tight. Each week row shows remaining crew-days, a booked-share bar and an owner breakdown ("You 4 · Prairie 12 · others 6 · 2 free"). Clicking a week opens a **Refusal/booking panel**: "No crew-days left in week 30. Prairie and other neighbours hold the remaining bookings." with buttons "Next available week", "Elevator alternative" and "Use owned equipment". A **Prairie rival card** shows her name, description, size band ("large regional demand"), enterprises and relative NAV - informative, not a taunt. A **Reputation** panel shows score, band and the capacity multiplier with the sentence "Reputation expands your effective capacity; it does not create crew-days." A dismissible **Lesson card** explains peak-week competition.

## Data and server needs

- `TurnContext` additions: `contractorCapacity[]` per service/week (`remainingCrewDays`, `bookedByOwner[]`), `competitors[]` with Prairie's band and relative NAV, `reputation` (`score`, `band`, `capacityMultiplier`), and `arenaActive` boolean.
- Reuse `get_contractor_market` and `get_competitors` payloads in `observation.ts`; do not duplicate capacity math in the client.
- A booking dialog needs the engine's quote, minimum offer and next-available-week fields in `PreviewResult.details`.
- Optional `GET /api/sessions/:id/market/contractors` in `manager.ts`.
- Redaction: publish only bands and shares, never NPC private NAV.

## Accessibility

- The heatmap has a table alternative and keyboard focus for each week.
- Refusals are readable text with one primary next action, not just an error code.
- Size bands and shares are stated in words as well as numbers.
- Prices use units and tabular figures.
- Reduced motion removes heatmap transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see Prairie's scale and its share of contention.
- [ ] Every capacity refusal offers at least one concrete alternative.
- [ ] The pressure is bounded: there is always a workable path in the season.
- [ ] Reputation's effect on capacity is shown and explained, without implying it creates crew-days.
- [ ] Relative NAV stays outside the official board.
- [ ] The same seed reproduces the same arena.
- [ ] An absent arena is shown honestly.

## Core dependencies (out of scope)

- Prairie's seeded behaviour, contractor share and shared-capacity math are core/runner-owned; the UI presents them.
- The exact acreage and opening economics come from the competitor catalog; the UI shows bands rather than private state.
