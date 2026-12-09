# Cooperative representative (Prairie Growers Co-op) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-13-cooperative-representative.md` against the current FarmBench dashboard.

## Verdict

Partially supported - co-op membership, delivery, capital calls and equity are available as Manual tools, but there is no Co-op card, membership panel, capital-call banner, delivery tracker or patronage statement.

## What the prompt asks for

- Make membership a living relationship: equity, calls, patronage, deliveries, standing.
- Teach the commitment: a capital call has a due date and a consequence.
- Make the premium real and conditional: contracted delivery of conforming grain earns more than spot.
- Keep the co-op distinct from the competing NPC farm at every touchpoint.
- Make default and recovery understandable: missing a call or delivery is costly but not the end.
- Provide the Co-op card in Neighbours, the Membership panel, the Delivery contract tracker, the Capital call banner and the Patronage statement.
- Support join, deliver, pay a call, read a statement, leave (with disclosed penalty and cooldown), check standing and recover a default.
- Preview equity change, cash movement, premium versus spot and standing effect before commitment.
- Show the exact premium, standing effect, equity change and cash movement before commitment.
- Warn about an upcoming call, a delivery shortfall and leaving penalties.
- After commitment: journal lines, updated equity and cash, standing delta with a reason and a statement entry.
- A missed call shows a penalty and equity write-down, never a silent reset.
- Keep no automatic capital-call payment; a pre-funded reserve is allowed and the banner says whether funds are available.
- In AI mode, show call and delivery decisions with their economic rationale and results.
- Text-plus-countdown calls, labelled equity rows, bar-plus-bushels delivery progress and a two-step leave confirmation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Join the co-op | no | partial | no | `join_coop` is a Manual tool in `PlayScreen`'s tool browser |
| Deliver grain to the co-op | no | partial | no | `deliver_to_coop` is a Manual tool; no Guided delivery action |
| Pay a capital call | no | partial | no | `pay_coop_call`, `schedule_coop_capital_call` are Manual tools |
| Membership panel with equity and patronage | no | no | no | No component; co-op state stays in the observation blob |
| Capital call banner with due date and consequence | no | no | no | No banner; deadlines render as one-line text in `journal-panel.tsx` |
| Delivery contract tracker | no | no | no | No tracker; contract state is not projected |
| Patronage statement | no | no | no | `get_coop_status` / `get_coop_equity` are raw tool results |
| Standing band and history | no | no | no | Standing not projected to the client for the co-op |
| Premium versus spot preview | partial | partial | no | `PreviewResults` shows code/sections/primitive details only |
| Co-op vs competing NPC farm distinction | no | no | no | Neither entity is rendered; competitor state is invisible |
| Default penalty and repair path | no | no | no | No call/delivery state in the UI |
| AI co-op decision view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/game/action-catalog.ts` has no co-op verbs; join, deliver and pay are specialist tools only.
- `src/_astro/src/components/game/records-dialog.tsx` would list the co-op id at most; there is no member panel, equity ledger or statement.
- `src/_elysia/app/src/sessions/observation.ts` computes a `coopPatronage` slice in the observation but nothing projects it into a typed client field.
- `src/_astro/src/components/game/journal-panel.tsx` renders deadlines (including capital calls) as text without amount, consequence or Pay action.
- `src/_astro/src/game/view-model.ts` has no counterparty model, so the co-op and the competing NPC farm cannot be distinguished.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot show equity, premium or standing effects.

## Proposed UX

- **Co-op card (Guided, Neighbours):** name, kind badge, distance/bearing, standing band, member status, equity value and the next obligation ("Capital call $2,400 due in 14 days"). Distinct icon from the competing farm card.
- **Membership panel:** ledger-style rows for equity, retention haircut note, calls outstanding, patronage earned and cash received, with yearly tabs.
- **Capital call banner:** amount, due date, days left, "If missed: 5% equity write-down and standing loss", and Pay or Plan buttons. A reserve indicator says "Reserve covers this call" or "Cash short by $400".
- **Delivery contract tracker:** bushels committed / delivered / remaining with a progress bar and per-delivery premium versus spot.
- **Patronage statement:** volume delivered, rate, cash share and retained share per year.
- **Deliver dialog:** lot, quantity, window, premium preview versus spot, standing effect, equity change and cash movement, then Confirm.
- **Leave flow:** two-step confirmation that spells out the standing penalty and 30-day rejoin cooldown.
- **Default repair card:** "The call was missed. Standing fell and 5% of equity was written down." with Pay late if allowed, Rebuild standing.
- **Primary flow:** capital-call banner -> open membership -> read equity and consequence -> Pay (or Plan) -> preview -> confirm -> banner clears, equity and cash update, journal line.

## Data and server needs

- Add a `coop` projection to `TurnContext`: membership, equityCents, retainedEquityCents, callsOutstanding, cashPatronageCents, nextCall (amount, dueDay), standing, band, deliveries (committed, delivered, premium), and contract grade requirements.
- Add a `counterparties` projection with an explicit kind (`coop`, `neighbour`, `competitor`) so the UI cannot conflate them.
- Extend `PreviewResult` with premium versus spot, equity delta, cash delta and standing delta for co-op tools.
- Emit capital calls and delivery shortfalls as actionable alerts/deadlines with amount, due day and enabling tool.
- Make co-op statements and delivery receipts durable in `SessionDetail` (inbox or results list), not only the last tool result.
- Add `GET /api/sessions/:sessionId/coop`; reuse `/preview`.

## Accessibility

- Capital call amounts and due dates are text plus a countdown.
- Equity and patronage are formatted consistently and broken into labelled rows.
- Standing bands pair color with words.
- Delivery progress is a bar plus "1,200 of 2,000 bu".
- Reduced motion disables bar animation; the value stays.
- Leaving the co-op is a two-step confirmation with penalties spelled out.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can join the co-op, deliver grain and see a premium without reading JSON.
- [ ] A capital call shows amount, due date and consequence before the player acts.
- [ ] The co-op and the competing NPC farm are never conflated in any screen.
- [ ] Missing a call or a delivery has a visible penalty and a recovery path.
- [ ] Equity is visible in the membership panel and reflected in the farm's value.
- [ ] A non-conforming lot cannot collect the premium.

## Core dependencies (out of scope)

- Equity valuation, call sizing and timing, patronage rate, penalties, haircut and settlement are engine rules. The UX displays them.
- The co-op catalog entity and the NPC farm are catalog data; the UX reads them.
- No home-life or social relationship with the co-op is simulated.
