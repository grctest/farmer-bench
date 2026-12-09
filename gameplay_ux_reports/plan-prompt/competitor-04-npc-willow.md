# Neighbour Willow (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-04-npc-willow.md` against the current FarmBench dashboard.

## Verdict

Partially supported: Willow's row and apiary supply data can be read from the competitor tool into the inbox, but the apiary channel panel, pollination contract view and "small neighbour matters" lesson are not built.

## What the prompt asks for

- Give the small competitor a real, visible role: supply pressure in apiary and forage channels plus a relative NAV row, without inflating her scale.
- Show where Willow's pressure lands: honey prices, pollination contract availability, forage competition.
- Keep the NPC scripted and seeded with a published band.
- Preserve official-board separation for relative NAV.
- Teach proportion: read the channel, not just acreage.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Willow row with enterprises and band | no | partial | no | `get_competitors` output in `InboxCard`; no neighbour table |
| Apiary channel panel (price, supply, contracts) | no | partial | no | Apiary tools exist as specialist tools; no channel panel |
| Supply attribution in plain language | no | partial | no | Raw payload text only |
| Pollination contracts before acceptance | no | partial | no | Contract tools are generic schema forms; no terms preview |
| Relative NAV strip | no | no | no | Only the player's NAV is displayed |
| Honest absence of arena | no | no | no | No arena state in the UI |

## Gaps

- No apiary or pollination screen exists; `FarmBoard` shows herds and buildings, not hives or forage.
- No channel-level supply attribution or price trend.
- Pollination contracts are only reachable as raw tools with no terms or competing-demand preview.
- Relative NAV is not shown, so the unofficial-comparison lesson cannot land.
- Willow's scale is neither represented nor explained.

## Proposed UX

Add an **Apiary** panel (Guided Farm verb group or Manual card) with honey price, recent trend, a regional supply note attributed in plain language ("Willow Creek Apiary's forage supply is tightening this window") and a list of available pollination contracts. The **Neighbours** table shows Willow's row: "Small apiary and forage operation", acreage band, enterprises, published band and relative NAV. A **Supply detail** view pairs a chart with a data table and the sentence "Neighbours are seeded actors; the band is a range." Contract rows open a preview with terms, duration, hives required and competing demand before "Accept". The relative NAV strip is labelled "Unofficial". Empty state: "No neighbours in this run", with the channel shown without attribution.

## Data and server needs

- `TurnContext` additions: `apiary` (`honeyPriceCents`, `priceTrend`, `regionalSupplyNote`, `contracts[]` with terms/duration/hives/competingDemand), `competitors[]` including Willow's band/enterprises/relative NAV, and `arenaActive`.
- Reuse the existing apiary and competitor tool payloads in `observation.ts`; settlement stays engine-owned.
- Contract acceptance preview should come from the tool's dry-run details or a dedicated `PreviewResult.details` shape.
- Optional `GET /api/sessions/:id/market/apiary` in `manager.ts`.
- Redaction: bands only, never Willow's private NAV or ledger.

## Accessibility

- Enterprise and channel names are full words; bands are labelled ranges.
- Charts have data-table alternatives.
- Prices use units and tabular figures.
- Tables are keyboard sortable with visible focus.
- Reduced motion disables chart transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see that a small neighbour still affects apiary and pollination channels.
- [ ] Supply pressure is attributed in plain language and shown with the channel price.
- [ ] Pollination contracts show availability and terms before acceptance.
- [ ] Relative NAV is labelled unofficial and excluded from the score.
- [ ] Willow's small scale is represented honestly, neither inflated nor ignored.
- [ ] The same seed reproduces the arena.
- [ ] An absent arena is shown honestly.

## Core dependencies (out of scope)

- NPC seeded economics, apiary supply pressure and arena advancement are core/runner-owned; the UI reads the published channel data.
- Honey and pollination settlement are engine mechanics; the UI presents outcomes rather than recomputing them.
