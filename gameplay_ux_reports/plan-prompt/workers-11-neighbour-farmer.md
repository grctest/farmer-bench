# Neighbour farmer (Hansen Family Farm) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-11-neighbour-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Neighbours desk now renders counterparty standing, a linked-record history, shared-capacity and basis tables, and the trade, lend, donate and complaint tools exist, but there is no guided trade or lend flow, no return-obligation tracking, no complaint response card, no slot booking, and the neighbour-versus-competitor distinction rests on record kinds rather than an explicit label.

## What the prompt asks for

- Make a neighbour relationship legible as standing, history and current terms, not a hidden number.
- Turn good behaviour into better terms and bad behaviour into visible, repairable cost.
- Teach the difference between a neighbour relationship and a competing NPC farm.
- Make shared capacity (elevator slots) feel fair and negotiated.
- Keep lend/borrow honest: a machine leaves, comes back and is accounted for.
- Provide the Neighbours directory, neighbour detail card, trade and lend/borrow dialogs, complaint prompts and the elevator slot board.
- Show name, kind, acres, main crop, distance and bearing, standing band, "what this affects", and a history timeline.
- Give the competing NPC farm a separate treatment labelled "Competing farm" with acreage, crew, machines and contractor share.
- Preview standing-adjusted terms, inventory and cash movement, and any return obligation.
- Show standing changes with a signed delta and reason; complaints escalate visibly.
- Support trade, lend, borrow, donate, notify and respond actions.
- Recover from hostile refusal, unreturned machines, standing collapse, lost elevator slots and invalid trades (rolled back).
- Keep automation off by default; every trade is confirmed.
- Support keyboard timelines, number-plus-band standing, distinct Hansen entities by name/icon/text, typed quantities with stock, and reduced motion.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbours directory and detail card | partial | partial | no | `neighbours-desk.tsx:232-354` plus the Neighbours tab (`office-dialog.tsx:160-166`); the counterparty detail is `counterparty-panel.tsx:124-297` |
| Standing as number, band and effect | partial | partial | no | `counterparty-plan.ts:337-350` derives a band; `neighbours-desk.tsx:117-148` states an outlook; the price effect is not stated as a term |
| History timeline with signed deltas | partial | no | no | `counterparty-plan.ts:287-305` collects records that link or mention the id; no standing delta or reason is recorded |
| Trade with a standing-adjusted price | partial | partial | no | `trade_with_neighbour` exists (`community.ts:875-930`); it is not a curated action, so both modes get the generic specialist form |
| Lend / borrow with a return obligation | no | partial | no | `share_equipment` and `return_equipment` exist (`community.ts:1160-1290`); `equipmentLoans` is never surfaced |
| Donate to the food bank or town | partial | partial | no | `donate` exists (`community.ts:1380-1600`); the food bank is a neighbour row with no donation state |
| Notify before spraying | no | no | no | No neighbour-notification tool exists; only a beekeeper bloom notification in `sprayer-hygiene.ts:774` |
| File or respond to a complaint | partial | partial | no | `file_complaint` and `respond_to_complaint` exist (`community.ts:1610-1820`); notices render as plain text (`journal-panel.tsx:346-360`) |
| Shared elevator slot board | partial | partial | no | `neighbours-desk.tsx:479-555` lists capacity rows; `get_elevator_slots` is a specialist tool; no booking or queue position |
| Neighbour versus competing NPC farm | partial | no | no | Competitors are their own record kind, but the table is titled "Neighbour standings" (`neighbours-desk.tsx:398-401`) and no "Competing farm" label exists |
| Hostile refusal explained with repair paths | no | no | no | The tool refusal code is the only signal; no card explains it |
| AI relationship view | no | no | partial | `AIScreen.tsx:343-353` and `:806-899` are a raw log stream and timeline |

## Gaps

- `src/_elysia/app/src/sessions/records.ts:64-92` singularizes `neighbours` to record kind `neighbour`, so the per-neighbour `kind` (Hansen, town, food bank, co-op) survives only as a scalar field; `neighbours-desk.tsx:26-44` and `:262-267` test `record.kind` against `food_bank` and `coop`, which never matches.
- `src/_astro/src/game/counterparty-plan.ts:215-236` dedupes and merges rows by id but keeps `row.kind = 'neighbour'`; `counterparty-panel.tsx:55-60` therefore cannot give the food bank, town or co-op their own icon or action set.
- `src/farmbench/engine/community.ts:489-560` already publishes band, `pricedStanding`, `donatedPoints`, complaints, donations, intake, equipment loans and donation rules; `protocol.ts:931-947` projects only bounded `reputation`, `regulatorStanding` and `coop`, and `observation.ts:640-646` drops the rest.
- `src/_astro/src/components/game/neighbours-desk.tsx:479-555` is a capacity table without a booking action, queue position, fairness explanation or link to the elevator calendar.
- `src/_astro/src/game/counterparty-plan.ts:287-305` derives history from a regex over record text, so a standing change has no signed delta, no cause and no ordering guarantee beyond record order.
- `src/_astro/src/game/action-catalog.ts` has no neighbour verbs; the only community entry is `coop-deliver` (`:783-789`). Everything else arrives through the specialist branch of `buildGameActions` (`:1240-1258`) with a raw schema form.
- `src/_astro/src/components/game/counterparty-panel.tsx:272-294` builds quick actions by matching the action text to `row.kind`; for a food bank or co-op hidden inside kind `neighbour`, the matching action may never appear.
- `src/_astro/src/components/game/journal-panel.tsx:346-388` lists alerts and deadlines as one-line text with no Respond, Return or Rebook action.

## Proposed UX

- **Neighbours directory (Guided):** group counterparties by relationship type with a stable icon and word - Hansen Family Farm, co-op, town, food bank, water body - and keep a separate "Competing farms" strip with a deliberate "Competing farm" label, acreage and contractor share. Never colour alone.
- **Neighbour detail card:** name, kind, acres, main crop, distance and bearing ("1.2 km east"), standing as "62 - Friendly", the sentence "Friendly: 3% better trade terms", open complaints, outstanding equipment obligations and a reverse-chronological timeline of trades, donations, notices and repairs with signed deltas.
- **Trade dialog:** good picker with available stock, quantity, the standing-adjusted unit price and a compare line against spot; the preview states inventory and cash deltas; Confirm settles and writes the history entry.
- **Lend/borrow sheet:** machine picker with condition, direction and return date; while the loan is open, a banner on the neighbour card says "Hansen has your tractor, due back in 2 days" with Return machine.
- **Complaint card:** the complaint kind in plain words, day, standing delta and mitigation cost, with Respond, Donate and Adjust next spray.
- **Shared slot board:** available elevator slots, who is queued, your position, whether standing helped, and Book / Rebook with a no-double-booking check.
- **Hostile refusal:** "Hansen won't deal at hostile standing. Respond to their complaint or donate to rebuild trust." with Respond and Donate.
- **Primary flow:** the card shows a standing change -> open the detail -> read the reason -> Trade or Respond -> preview terms -> Confirm -> the signed delta lands in the timeline and the journal.

## Data and server needs

- Add a typed `neighbours` projection to `TurnContext`: id, subtype, name, acres, cropId, distanceKm, bearing, sensitiveCrop, standing, band, priceMultiplier or terms sentence, complaints, lastInteractionDay, donationCount, equipmentLoans and open obligations.
- Add a separate `competitors` projection with an explicit kind so no screen can merge it into a neighbour row.
- Extend the `community` desk slice (`protocol.ts:931-947`) with the food-bank intake (`dailyCapUnits`, `remainingUnits`, reset day), donation history, complaint chain and equipment loans that `get_community` already returns.
- Replace inferred history with interaction records carrying day, kind, standingDelta and a plain-language reason.
- Extend `PreviewResult` for trade and lend with inventory delta, cash delta, standing delta and return obligation.
- Emit open complaints and overdue returns as actionable alerts with a target id and enabling tool.
- Reuse `/preview` and the existing tool routes; a read-only `GET /api/sessions/:sessionId/community` would let the card refresh without a tool round.

## Accessibility

- Standing always appears as number, band word and a one-line effect; colour is a supplement.
- Neighbour subtypes are distinguished by name, icon and text label.
- Timelines are keyboard-scrollable tables in reverse chronological order with a caption.
- Trade quantities accept typed values and show the available stock beside the input.
- Reduced motion removes map pulses; the slot board remains a readable table.
- Complaint dialogs explain the kind in plain words before offering a response.

## Player mental model and learnability

- **Prerequisites:** the student has met a neighbour in the map or directory and knows standing changes terms. They do not need the elevator-slot economy yet.
- **Likely misconception:** the neighbour and the competing farm are the same entity, or standing is just a mood number. The two cards must look and read differently, and standing must show its price effect.
- **First success:** trade a small quantity and see the standing-adjusted price compared with spot, then watch the signed delta land in the timeline with a reason.
- **Teaching order:** directory and card -> a trade -> the standing reason list -> lend/borrow and slot contention. The complaint flow arrives after the first complaint, not before.
- **Safe practice:** the first trade is small, a rejected trade leaves inventory and cash unchanged, and every transfer is confirmed - automation is off by default.

## Usability risks

- **Confusing the neighbour and the competitor** - prevention: separate cards, distinct icons and the "Competing farm" text label; recovery: each card states its role in one sentence.
- **Forgetting a borrowed machine** - prevention: the obligation banner and due date stay on the card; recovery: `Return machine` from the banner.
- **Trading at low standing without knowing why** - prevention: band, delta and reason list before Confirm; recovery: `Respond` or `Donate` to rebuild trust.
- **Trust risk: standing looks like a hidden number** - prevention: number plus band plus the effect sentence; recovery: the timeline explains every change.
- **Double-booking an elevator slot** - prevention: the board shows contention and your position; recovery: `Rebook`.

## Emotional experience and pacing

- **Before:** goodwill toward a familiar neighbour, plus competitive awareness of the rival farm.
- **During:** negotiation where the numbers do the talking.
- **After:** satisfaction at a fair trade; mild guilt at a late return that the return action resolves.
- **Peak and ending:** the slot board resolving fairly is the ending. Remove the feeling that standing is a hidden number or that the neighbour and competitor are interchangeable.

## Juice and feedback moments

- **Trade settled** (level 2): the price line and signed standing delta slide into the timeline; reduced motion: instant entry; sound: none.
- **Standing change** (level 1): the band badge updates with its reason; reduced motion: same; sound: none.
- **Machine lent** (level 2): the machine leaves the yard and the obligation banner appears; reduced motion: instant transfer; sound: none.
- **Complaint filed** (level 1): the card gains an open-complaint chip with the plain-words kind; reduced motion: same; sound: none.

## Open questions

- Do students separate the neighbour from the competitor after one season?
- Is lending equipment ever worth the risk, or is it only a trap?
- Should standing affect elevator slot priority visibly, or is that unfair to explain?
- Does the band word ("Friendly") or the number ("62") drive the student's decisions?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can trade with a neighbour and see standing affect the price without reading JSON.
- [ ] The neighbour relationship and the competing NPC farm are never shown as the same entity.
- [ ] A complaint lowers standing visibly and offers an actionable repair path.
- [ ] Lend/borrow creates a return obligation that stays visible until the machine comes back.
- [ ] A shared elevator slot shows contention and fairness, and cannot be double-booked.
- [ ] A rejected trade leaves inventory and cash unchanged.

## Core dependencies (out of scope)

- Standing deltas, complaint magnitudes, drift risk, NPC behavior and elevator slot allocation are engine rules. The UX presents them.
- Neighbour catalog entries (acres, crop, distance, standing) are catalog data; the UX reads them.
- A notify-before-spraying record for neighbours is not modelled today; adding it is engine work, not a UI label.
- No home-life or social relationship is simulated, and the UX should not suggest one.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - counterparty standing
- **Still open** (this report's own Gaps):
  - `src/_elysia/app/src/sessions/records.ts:64-92` singularizes `neighbours` to record kind `neighbour`, so the per-neighbour `kind` (Hansen, town, food bank, co-op) survives only as a scalar field; `neighbours-desk.tsx:26-44` and `:262-267` test `record.kind` against `food_bank` and `coop`, which never matches. - still open
  - `src/_astro/src/game/counterparty-plan.ts:215-236` dedupes and merges rows by id but keeps `row.kind = 'neighbour'`; `counterparty-panel.tsx:55-60` therefore cannot give the food bank, town or co-op their own icon or action set. - still open
  - `src/farmbench/engine/community.ts:489-560` already publishes band, `pricedStanding`, `donatedPoints`, complaints, donations, intake, equipment loans and donation rules; `protocol.ts:931-947` projects only bounded `reputation`, `regulatorStanding` and `coop`, and `observation.ts:640-646` drops the rest. - still open
  - `src/_astro/src/components/game/neighbours-desk.tsx:479-555` is a capacity table without a booking action, queue position, fairness explanation or link to the elevator calendar. - still open
  - `src/_astro/src/game/counterparty-plan.ts:287-305` derives history from a regex over record text, so a standing change has no signed delta, no cause and no ordering guarantee beyond record order. - still open
  - `src/_astro/src/game/action-catalog.ts` has no neighbour verbs; the only community entry is `coop-deliver` (`:783-789`). Everything else arrives through the specialist branch of `buildGameActions` (`:1240-1258`) with a raw schema form. - still open
  - `src/_astro/src/components/game/counterparty-panel.tsx:272-294` builds quick actions by matching the action text to `row.kind`; for a food bank or co-op hidden inside kind `neighbour`, the matching action may never appear. - still open
  - `src/_astro/src/components/game/journal-panel.tsx:346-388` lists alerts and deadlines as one-line text with no Respond, Return or Rebook action. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
