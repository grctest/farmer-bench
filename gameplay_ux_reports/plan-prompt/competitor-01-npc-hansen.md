# Neighbour Hansen (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-01-npc-hansen.md` against the current FarmBench dashboard.

## Verdict

Partially supported: `get_competitors` is readable in More Tools and its result reaches the inbox, but there is no Neighbours panel, capacity attribution, explanation popover or separated relative-NAV view.

## What the prompt asks for

- Make Hansen a visible market force: a named neighbour with a published operating band and relative NAV row, not a hidden multiplier.
- Show where Hansen takes capacity: elevator slots and contractor crew-days, with the player's remaining share beside it.
- Preserve fairness: seeded and scripted, never reading the player's live farm, bounded pressure.
- Keep neighbour reporting separate from the official leaderboard.
- Give the player levers: book earlier, another elevator, owned equipment, another service week.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbours table | no | partial | no | `get_competitors` is a specialist read tool; output text appears in `InboxCard` |
| Capacity attribution (elevator, contractor) | no | partial | no | Tool payload includes slots and shared contractor capacity, but no UI breaks it out by owner |
| Relative NAV strip, clearly unofficial | no | no | no | NAV appears only as the player's own figure in `PlayScreen` badges and `Hud`; no neighbour comparison |
| Explanation popover (seeded, range bands) | no | no | no | No neighbour component to host it |
| Alternatives from a capacity refusal | partial | partial | no | Alerts can carry an `enablingTool` chip; no "show alternatives" flow tied to capacity |
| Determinism note / arena absence | no | no | no | No arena state is surfaced |

## Gaps

- There is no Market → Neighbours screen; the only access is a raw tool call in the tool index.
- `TurnContext` has no competitor projection: no bands, enterprises, relative NAV, elevator slot owners or contractor shares.
- The contractor market data is reachable only through `get_contractor_market` text; no capacity calendar attributes NPC bookings.
- Relative NAV is not rendered anywhere, so the "unofficial, not the leaderboard" distinction cannot be taught.
- There is no empty state for a run without an arena.

## Proposed UX

Add a **Market → Neighbours** panel: a keyboard-sortable table with name, one-line description, size band, enterprises, published performance band and relative NAV. Hansen is a normal row. Above the table, a **Relative NAV strip** compares farm and neighbours side by side with an "Unofficial neighbour view" caption and no rank mixing. A **Capacity detail** drawer opens from an elevator or contractor row: a stacked bar (you / Hansen / other neighbours / unbooked) plus a table of the same numbers. A tight-week tip in Guided Farm links to it: "Hansen has booked part of week 30" with "Show alternatives". An explanation popover reads: "Neighbours are seeded actors. They never see your farm, and their published band is a range, not their private numbers." Empty state: "No neighbours in this run."

## Data and server needs

- `TurnContext` competitor projection from the existing `get_competitors` payload: `competitors[]` (`id`, `name`, `description`, `sizeBand`, `enterprises[]`, `publishedBand`, `relativeNavCents`), `sharedMarket` (`clearingPriceCents`), `elevatorSlots[]` (`outletId`, `week`, `owner`, `units`) and `contractorCapacity[]` (`service`, `week`, `owner`, `crewDays`).
- Keep relative NAV in a separate `neighbourNav` object so it cannot be merged into the official `finance.navCents`.
- Optional `GET /api/sessions/:id/competitors` in `manager.ts`; the tool already exists and is informational.
- Redaction: never expose NPC hidden NAV or private ledger; the tool already publishes bands only.

## Accessibility

- The stacked capacity bar has a table equivalent with owner, units and share.
- Bands are labelled ranges ("mid-size") with a tooltip for the numeric range; the NAV strip has a text summary.
- Tables are keyboard navigable with sortable headers and visible focus.
- Colour distinguishes owners but each segment is also labelled.
- Reduced motion removes bar transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see who the neighbours are and what they compete for.
- [ ] NPC-held capacity is attributed in the elevator and contractor views.
- [ ] The player can always find an alternative week or outlet from a capacity refusal.
- [ ] Relative NAV is clearly separate from the official score and never mixed into the leaderboard.
- [ ] Published bands are ranges and hidden state is not leaked.
- [ ] The same seed produces the same neighbour behaviour in a replay.
- [ ] The arena's absence is shown honestly rather than faked.

## Core dependencies (out of scope)

- Seeded NPC economics, arena advancement and shared-capacity math live in the core/runner; the UI reads and explains them.
- Official versus neighbour leaderboard separation is a server-side scoring concern; the UI must not offer a control that mixes them.
