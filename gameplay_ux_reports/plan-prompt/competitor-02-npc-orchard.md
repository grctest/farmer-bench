# Neighbour Orchard (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-02-npc-orchard.md` against the current FarmBench dashboard.

## Verdict

Partially supported: Orchard's published data can be pulled with `get_competitors` and basis figures appear in market tool output, but no basis chart, broker-capacity attribution or neighbourhood context is rendered.

## What the prompt asks for

- Make Orchard's influence legible: acres and demand that shift the basis and broker capacity, shown as attributed regional supply.
- Keep the NPC scripted and seeded; publish a band, never private state.
- Show relative NAV beside the farm as unofficial comparison.
- Give responses: sell earlier or later, another broker or channel, store grain, or take the basis.
- Make determinism visible.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Basis detail with attribution | no | partial | no | Market tools return basis text into the inbox; no basis chart or regional-supply markers |
| Orchard row in a Neighbours view | no | partial | no | `get_competitors` in `tool-index-dialog.tsx`; output in `InboxCard` |
| Broker capacity with NPC share | no | partial | no | Data is in tool payloads; no broker detail screen |
| Sell/store decision support | partial | partial | no | `sell` action exists in `action-catalog.ts`; no basis comparison or storage trade-off view |
| Relative NAV strip | no | no | no | Only the player's NAV appears, in `PlayScreen` badges and `Hud` |
| Warning when basis moves before confirmation | no | no | no | No stale-price detection in the UI |

## Gaps

- No market/basis component exists; basis is buried in free text.
- `TurnContext` has no basis history, regional supply attribution or broker capacity.
- No sale preview breaks out base price, basis component and final price.
- No relative NAV comparison or unofficial label.
- No stale-basis warning between preview and confirmation.

## Proposed UX

Add a **Market → Basis** panel per commodity: a basis line over time with markers for regional supply changes, a caption "Neighbours are seeded actors; Orchard's acreage is a published band", and a "What this means for you" sentence. The **Neighbours** table includes Orchard's row ("Mixed orchard and direct-market operation", acreage band, enterprises, relative NAV). A **Broker capacity** drawer shows available units, neighbour-booked units and the player's remaining share. The **Sale preview** shows commodity, quantity, base price, basis component and final price with the reason for the basis; if the basis moves before confirmation, a warning requires re-confirmation. A relative NAV strip sits beside it with an "Unofficial" label.

## Data and server needs

- `TurnContext` additions: `basis[]` (`commodityId`, `day`, `basisCents`, `regionalSupplyNote`, `sourceNeighbourId`), `brokers[]` (`brokerId`, `commodity`, `availableUnits`, `npcBookedUnits`), and `competitors[]` for Orchard's band/NAV.
- Sale preview needs `basePriceCents`, `basisCents`, `finalPriceCents`, `basisReason` and a version/day stamp for stale detection.
- Basis formation and NPC economics stay engine-owned; the server publishes them.
- Optional `GET /api/sessions/:id/market/basis` in `manager.ts`.
- Redaction: never expose the NPC's hidden ledger or exact private NAV; publish bands and relative comparison only.

## Accessibility

- The basis chart has a data-table alternative and a text summary of the latest move.
- Bands are labelled ranges; relative NAV has a text description.
- Sale prices are tabular with units and right-aligned.
- Tables are sortable by keyboard with visible focus.
- Reduced motion disables chart transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see that a neighbour's supply affects the basis and broker capacity.
- [ ] Basis changes are attributed in plain language with a history view.
- [ ] The sale preview and confirmation show the basis actually received.
- [ ] Relative NAV is labelled unofficial and excluded from the score.
- [ ] Capacity shortages name an alternative.
- [ ] No hidden neighbour state is leaked and the arena is deterministic per seed.
- [ ] An absent arena is shown honestly.

## Core dependencies (out of scope)

- Basis formation, NPC seeded economics and arena advancement are core/runner-owned; the UI reads what the arena publishes.
- Official-board versus neighbour reporting is a scoring-server concern; the UI cannot opt a neighbour into the board.
