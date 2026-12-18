# Flood machinery emergency - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/48-flood-machinery-emergency-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Security desk is a real incident board: open incidents show status, severity, opened day, the event id they came from, deadline, loss per day, response score and a plain "unmitigated loss posts each Night past the deadline" line (`src/_astro/src/components/game/security-desk.tsx:162-282`). A "Yard assets in the flood path" block lists machines as exposed or flood-safe with resale value and structures as protected/unprotected with storm damage percent (`src/_astro/src/components/game/security-desk.tsx:284-407`). Crucially, the desk says plainly what it cannot show: severity and event id but no water level or return period, and no night preview or per-asset damage/NAV receipt (`security-desk.tsx:399-407`). There is no response planner with cost, hands, hours and protection duration, no itemized night receipt, and NAV remains an aggregate (`src/_astro/src/components/game/finance-desk.tsx:1432-1453`).

## What the prompt asks for

- A Flood watch card: extreme forecast, water level and assets in the path.
- An incident board with kind, severity, nights open, assets and a progression arrow.
- Response actions to move machines and protect stores, with effects and limits stated.
- A response planner table of cost, hands, hours, expected protection and duration.
- A night preview of water level, per-asset damage and remaining protection before Resolve.
- A per-asset damage receipt: water level, damage factor, protection factor, value lost and NAV delta.
- A season recap comparing mitigation spend with damage avoided.
- Pickers for machine, destination and cold store with exposure state; a destination in the flood path disabled with its water level.
- Sandbags as a bounded count with protection and duration shown live.
- Honest unavailable states for return period and any unpublished value.
- Accessibility: numbers + words + icons, labelled water gauge, 360 px cards, 44 px chips, focus-trapped response dialog, axe-clean.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flood watch with trigger attribution | partial | partial | partial | Incidents show `from {eventId}` and severity; no water level or return period (`security-desk.tsx:209-212`, `:399`) |
| Incident board with progression | partial | partial | partial | Status, deadline, loss/day, response score and late-response line; no "will worsen tonight" arrow (`security-desk.tsx:162-282`) |
| Assets in the flood path | yes | partial | partial | Yard asset block lists exposed/protected machines and structures (`security-desk.tsx:294-397`) |
| Protection state with duration | partial | no | no | `protectionLabel` uses a through-day stamp; no duration statement (`security-desk.tsx:108-119`, `:325-330`) |
| Response planner with cost/hands/hours | no | no | no | Flood actions are generic buttons with no priced table (`security-desk.tsx:436`, `:547`) |
| Machine move with destination exposure | no | no | no | No destination picker or route state in the incident card |
| Sandbag count + live protection | no | no | no | No sandbag field or protection readout (`action-fields.ts:185-198`) |
| Night preview | no | no | no | Desk states it is not published (`security-desk.tsx:400-403`) |
| Per-asset damage receipt + NAV delta | no | no | no | Desk states no preview/per-asset receipt; NAV is aggregate (`security-desk.tsx:403`; `finance-desk.tsx:1432-1453`) |
| Cold store produce vs building value | no | no | no | Structure resale value only; produce not itemised (`security-desk.tsx:399-407`) |
| Return period unavailable state | partial | partial | partial | A `NotPublished` note names the missing water level and return period (`security-desk.tsx:399`) |
| Advisory response recap | partial | partial | partial | Response score and containment rate, explicitly no payment (`disaster-desk.tsx:158-223`) |
| Season mitigation comparison | no | no | no | No recap emergency panel found (`season-recap.ts:393-432`) |
| Empty state | yes | no | no | "No flood incident open. Low-yard machines and cold stores are the assets to watch." (`security-desk.tsx:284-286`, `:412-413`) |

## Gaps

- **No water level.** The watch card cannot show a level or rising rate; the desk says so (`security-desk.tsx:399`).
- **No night preview.** The player cannot see what will be lost before the night resolves (`security-desk.tsx:400-403`).
- **No response planner.** Flood actions are generic verbs with no cost, hands, hours, protection or duration (`security-desk.tsx:436`, `:547`).
- **No itemized receipt.** No per-asset damage factor, protection factor or NAV delta is projected, and NAV has no attributed line (`finance-desk.tsx:1432-1453`).
- **Cold-store contents invisible.** Produce value is not separated from building damage (`security-desk.tsx:407`).
- **Raw ids on the board.** Incidents print `incident.id` in monospace and yard assets print machine/structure ids (`security-desk.tsx:184`, `:522`).
- **Trust risk: response score can look like money.** The Disaster desk is careful to say it mints no cash, but the incident card shows "response 78%" next to "loss/day" without that separation (`security-desk.tsx:225-228`; `disaster-desk.tsx:218-221`).
- **No season learning.** Mitigation spend vs damage avoided is not in the recap (`season-recap.ts:393-432`).

## Proposed UX

- **Flood watch + incident board in the Security desk**, reusing the existing Emergency-style block rather than adding a Yard desk. Keep status, severity, deadline, loss/day and the event attribution; add a labelled water gauge and a "will worsen tonight" line only when the engine publishes them.
- **Asset list** as it stands, with protection duration added to `protectionLabel` and produce value split from building damage for cold stores (`security-desk.tsx:294-397`).
- **Response planner through the action dialog.** Reuse the **action dialog** with machine, destination and cold-store pickers showing exposure and protection state; a destination in the flood path is disabled with its water level. Sandbags are a bounded whole count with protection percent and duration shown live beside it. The Review block states asset, cost, hands, hours, protection with duration and what remains exposed (`action-dialog.tsx:115`, `:476-506`).
- **Night preview as a summary line per asset** on the incident board: expected water level with uncertainty, damage each unprotected asset would take, remaining protection, and a "Resolve night" verb. The night must wait for that verb.
- **Night receipt stage** on the incident board with the same line items: per asset protected or damaged, value lost and NAV delta, with Done returning to the board (`action-dialog.tsx:1043-1082`).
- **NAV ledger.** Add the flood write-down as its own attributed line on the NAV breakdown panel (`finance-desk.tsx:1432-1453`).
- **Season recap.** Add an emergency panel comparing mitigation spend with damage avoided (`season-recap.ts:393-432`).
- **Empty state.** Existing copy is already correct (`security-desk.tsx:412-413`).
- **Reused building blocks:** the **action dialog** stages the response and night receipt (`action-dialog.tsx:115`, `:1043-1082`); the **schema-driven form** bounds sandbag count and hours with units (`schema-form.tsx:441-455`); **entity pickers** disable destinations in the flood path with a reason (`entity-options.ts:124-125`, `:127-136`); the **crew panel** shows hands and hours; the **plan queue** links each action to its asset; the **finance desk** NAV breakdown hosts the write-down (`finance-desk.tsx:1432-1453`); the **journal/inbox** keeps the night line; the **AI cockpit** can group incident calls once a domain exists (`decision-trace.ts:94-103`).

## Data and server needs

- A water level and rising rate with uncertainty, plus return period when published; neither is in the incident projection today (`security-desk.tsx:399`).
- A response quote: cost, hands, hours, protection factor and duration per asset.
- A night preview and a per-asset damage receipt with water level, damage factor, protection factor, value lost and NAV delta.
- Cold-store produce value separate from building damage (`security-desk.tsx:407`).
- Season counters for mitigation spend and damage avoided.
- Redaction/privacy: worker and neighbour identities stay behind the crew panel; show asset kind, exposure and numbers, not raw ids (`security-desk.tsx:184`).

## Accessibility

- Keyboard path: Security desk → incident → response planner → Resolve, with a focus-trapped response dialog, Escape returning before cost posts and focus restored to the chosen asset (`action-dialog.tsx:264-285`).
- Severity and exposure use numbers, words and icons, not colour alone; water level is a labelled gauge with a text value.
- Money in farm currency with tabular figures; water in mm or m consistently; protection as percent with its duration.
- Reduced motion: gauge static per night, board does not flash; no siren loop or red flashing.
- Plain copy: "incident" = an emergency tracked until resolved; "protection factor" = how much damage sandbags stop.
- At 360 px the planner becomes one card per action with no horizontal overflow, each severity chip at least 44 px tall with an accessible name matching its word, axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** floods damage property and machines can be moved.
- **Likely misconception:** one response protects everything for the whole flood. The planner states protection per asset and duration, and the night preview shows what remains exposed.
- **First success:** saving the cold store through a night while accepting a cheaper loss on a machine.
- **Teaching order:** watch → incident → asset exposure → response → night progression → damage receipt → recap.
- **Safe practice:** a shallow first flood with every response previewed before the night resolves.

## Usability risks

- **Cold-store value hidden behind building damage** - prevention: split produce value and building damage; recovery: receipt itemizes both.
- **One night's protection assumed to last** - prevention: planner states duration and night preview subtracts it; recovery: board shows each night's protection state.
- **Player punished without a chance to act** - prevention: watch warns before the incident opens and night preview precedes Resolve; recovery: receipt itemizes what settled.
- **Trust risk: factors look exact** - prevention: label them engine factors with the water level used; recovery: unpublished return period is stated.
- **Unpublished value read as zero risk** - prevention: "not published" beside the water level/return period; recovery: night preview shows what is known.
- **Night resolves while deciding** - prevention: wait for the Resolve verb and show the preview first; recovery: receipt itemizes any damage that did settle.
- **Destination disabled with no reason** - prevention: "in flood path - water level N" on the picker row; recovery: offer the next safe destination.

## Emotional experience and pacing

- **Before:** tense, focused alertness as water rises.
- **During:** fast, consequential choices with visible trade-offs.
- **After:** relief for what was saved and an honest accounting for what was not.
- **Peak and ending:** the night resolving on the cold store; the damage receipt and recap. Remove cheap panic — no siren, no red flash, no auto-response.

## Juice and feedback moments

- **Flood watch opens** (level 1): gauge shows level and assets dim into the path; reduced motion: static gauge; sound: none.
- **Night resolves** (level 2): gauge settles and each asset stamps protected or damaged; reduced motion: stamps; sound: low water rumble, opt-in.
- **Cold store saved** (level 3, earned): protection stamp lands and produce value holds steady; reduced motion: final stamp; sound: one relieved note, opt-in.

## Open questions

- Should the night resolve at a fixed hour or wait for the player's Resolve verb?
- Is a percentage protection factor clear, or is "sandbags stop most of it tonight" better?
- How much of the asset list should be visible before an incident opens?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A flood extreme opens a visible incident attributed to its weather cause.
- [ ] At-risk machines and cold stores are listed with exposure before a response.
- [ ] Moving a machine and protecting a store mutate state and state their limits.
- [ ] Night preview shows expected progression before Resolve.
- [ ] Damage and protection are itemized on the asset and reflected in NAV.
- [ ] Unpublished water level, return period or factor shows an honest unavailable state.
- [ ] Response preview shows cost, hands, protection and duration before commitment and the night ends in a receipt.
- [ ] Protection is a bounded percentage with duration; water level labelled; unpublished values never zero.
- [ ] Cold-store produce value and building damage are separate figures; no default destination is unavailable.
- [ ] Incident board and response planner have no horizontal overflow at 360 px and are axe serious/critical clean.
- [ ] A test names the behaviour: sandbagging protects one night, an unprotected asset takes stated damage, and the NAV delta reconciles.

## Core dependencies (out of scope)

- Flood extremes, incident opening, playbooks, nightly progression and damage settlement are engine systems; the UI displays their state.
- Cold-store damage/protection factors and compound loss are engine authority.
- Asset values and NAV settlement remain engine authority.
- Publishing water level, return period, response quotes and night receipts is engine/observation work.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
