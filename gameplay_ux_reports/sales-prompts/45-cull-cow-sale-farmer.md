# Cull cow sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/45-cull-cow-sale-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `get_cull_quote` and `cull_livestock` exist, but there is no cull candidate list, cull card, gate row with dates, transport welfare panel or keep-versus-sell comparison.

## What the prompt asks for

- Culling framed as management skill: every cow has a reason to stay or go.
- The engine price curve as a readable quote with factor rows (base, weight, condition, grade).
- Movement gates as real blockers with a reason and a clearing date.
- Transport welfare that changes the quote or refuses the sale.
- A simple direct processor path when there is no counterparty.
- A full net preview before confirmation, and a keep-cost comparison.
- A settlement ticket reconciling to the quote.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cull candidate list with reasons | partial | partial | no | Farm board and Holdings show herds by species/head only; no production, age or condition ranking |
| Quote with factor rows | partial | partial | no | `get_cull_quote` read tool; text lands in the inbox |
| Gate status with dates | no | no | no | Withdrawals and standstills only appear as refusal codes after submit |
| Transport welfare panel | no | no | no | Transport is not projected on the cull path |
| Net sale preview | partial | partial | no | `cull_livestock` specialist form plus dry-run `PreviewResults` |
| Keep-instead comparison | no | no | no | No daily keep cost is shown |
| Settlement ticket | no | no | no | `TurnResultView.results` (`protocol.ts:681`) has name/code/message only |

## Gaps

- No cull screen: the quote and the sale are disconnected generic tools in `tool-index-dialog.tsx` and `PlayScreen.tsx`.
- `context.herds` carries a species and head count, but no production, condition score, age or lactation state, so candidates cannot be ranked or explained.
- Gate chips do not exist; a standstill or withdrawal is discovered only when `cull_livestock` refuses with a code.
- No transport cost or welfare badge, and no explanation when weather refuses a load.
- The quote factors are engine data but are rendered as prose, not rows.
- The confirm dialog shows no net and no keep-cost alternative, so "cull anyway?" has no context.
- There is no sale ticket and no visible herd update after the animal leaves.

## Proposed UX

- **Guided Farm, Herd screen > Cull tab.** A ranked list of candidates with tag, species, age, production, condition, health and a cull badge; filters for age, production and condition bite.
- **Cull card.** Animal header, a plain reason (`8 years old, 3 low-production lactations`), quote rows (base curve, weight, condition, grade), gate chips, and a net preview (gross, transport, net).
- **Gate row.** Each gate names its cause and date (`Movement standstill until day 214 (herd TB test)`) with a link to the record; the sell button is disabled with that reason.
- **Transport panel.** Destination, day, truck, distance, weather and a welfare badge (`good` / `marginal` / `poor`) with the net effect or refusal.
- **Confirmation.** Animal, quote, transport, net and a secondary `Keep instead` that shows the daily feed cost.
- **Settlement ticket.** Head, weight, grade, price, transport and net, kept in the inbox.

Primary flow: herd -> Cull tab -> candidate -> cull card -> gates -> transport -> preview -> confirm -> ticket.

## Data and server needs

- Return `get_cull_quote` as structured data (factors, gross, transport, net) and render it in the card instead of the inbox.
- Add a `cullCandidates` projection built from herd state: production, age, condition, health, keep cost per day and quote. Herd observation fields must expose those values in the typed `herds` tiles.
- Add movement gates (standstill, withdrawal, restriction) with type, reason, clearing day and enabling action to the herd projection.
- Expose transport cost and welfare outcome for a destination/day, or rely on `PreviewResult.details` if the cull tool's dry run returns them.
- Extend `TurnResultView` with a cull receipt or persist it in the inbox.

## Accessibility

- Keyboard path from the herd list to the cull card and sale dialog.
- Gate states use icon plus text and always include a date.
- Weights show lb and kg; prices show per cwt and a total.
- The welfare badge has a written reason, not just a color.
- Reduced motion removes the truck departure animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A cull candidate can be found and explained without reading a tool name.
- [ ] The quote shows its factors and is the price that settles.
- [ ] A standstill or withdrawal blocks the sale with the reason and the date it clears.
- [ ] Transport welfare changes the quote or refuses the sale with an explanation.
- [ ] A keep-instead comparison shows the daily cost of keeping the animal.
- [ ] The ticket reconciles to the preview and the animal leaves only when cash posts.

## Core dependencies (out of scope)

- The cull price curve, base price and grade factors are engine values; the UI displays them.
- Standstill and withdrawal rules come from the herd-health and compliance systems.
- Transport welfare coefficients and weather effects come from the livestock and weather engines.
- Processor demand by grade depends on the market engine.
