# Pollination-service apiary (colonies rented out, no honey) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/100-pollination-service-apiary-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - an Apiary desk exists with Hives, Bloom, Forage, Pollination and Siting tabs plus a farmstead tile (`apiary-desk.tsx:34-40,829-953`), but pollination is the weakest tab: contracts are a bare record list (`:718-726`), there are no offers, no reserved-versus-free colony split, no booking-fee versus full-fee ticket, and no standing history.

## What the prompt asks for

- See the board: open offers, bloom windows, required hives, reserved colonies, fees, delivery dates and buyer standing in one place.
- Reserve honestly: accept a contract that fits the living colonies, knowing reserved hives cannot serve another field or a honey flow.
- Deliver on time: place hives during the bloom window, record delivery, and see the fee and standing effect of a miss.
- Read the fee: the per-hive fee that applies, what a booking fee is, and when the full pollination fee settles.
- Protect the colony: keep hives alive and strong through the contract, because a weak hive still occupies a reservation.
- Repeat the year: close one contract, read the standing change, and be ready for the next bloom - without double-crediting a field or a fee.
- An Apiary card and a Pollination board; a Contracts tab with Offers, Active, History and Standing; a bloom strip per field; a colony reservation list; suggestion cards.
- Full keyboard path; non-colour status; units ("6 hives", "$42/hive", "bloom day 148-162"); bloom and timeline text summaries; reduced motion; first-use glossary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary card and Pollination board | partial | n/a | no | Farmstead apiary tile with hives, in bloom and needs-attention (`farm-board.tsx:360-404`); `ApiaryDesk` (`apiary-desk.tsx:829-953`) with five tabs (`:34-40`); no dedicated pollination board |
| Offers board with field, bloom, hives required, fee per hive and fit indicator | no | partial | partial | The Pollination tab lists hive overlap rows and contract records only (`apiary-desk.tsx:659-732`); no offers list, no fee, no "you have 10 living colonies; 6 required" fit line; offers are accepted inside the generic `manage_bees` form (`action-fields.ts:245-259,840-846`) |
| Reserved versus free colonies with reservation end date | partial | partial | partial | Hive facts show placement, standing, hold and bloom overlap (`apiary-desk.tsx:105-195`); `ApiaryHive` has no `reserved` flag, contract id or end date (`apiary-plan.ts:38-78`) |
| Deliver hives and record delivery evidence | partial | partial | partial | `deliveryBasis` appears per hive and in the pollination table (`apiary-desk.tsx:191,692-694`); placing hives is a generic `manage_bees` action with no delivery record view |
| Settlement ticket separating booking fee from full pollination fee | no | no | no | No apiary settlement ticket; booking-fee engine keys are never read in `src/_astro`, and the generic settlement board covers sale receipts only (`market-depth.tsx:548-618`) |
| Colony strength through the contract as a contract risk | partial | partial | partial | Hive needs cover starvation, winter feed, withdrawal, water, mites, queen and splits (`apiary-plan.ts:353-408`); none of it is tied to an active contract |
| Standing with events and next threshold | partial | partial | partial | Buyer standing appears only as a per-hive fact (`apiary-desk.tsx:168`); no event history, threshold or explanation of a change |
| Bloom strip per field | partial | partial | no | Bloom calendar windows and per-field nectar rows in the Bloom tab (`apiary-desk.tsx:437-567`), with the blackout alert; no strip on the map or field card |
| Warnings: bloom opens soon, too few colonies, reserved hive sick, delivery missed, standing at risk | partial | partial | no | Suggestions cover apiary care (`suggestions.ts:280-300`) and pollinator notices (`:341-356`); the Farm desk folds deadlines and alerts (`farm-desk.tsx:44-147`); no contract-window or reservation warning |
| Night hive-move job with distance, timing, labour and crew | partial | partial | no | Generic work-orders desk and crew panel; no hive-move card with distance or timing |
| Empty state that teaches colonies | partial | n/a | no | Hives empty state "No hives yet. Place a hive near bloom..." (`apiary-desk.tsx:384-395`); the pollination tab says no overlap is published (`:679-683`); not the offer-aware state |
| AI contracts view: calls, reserved deltas, settlement lines, rejected codes | no | no | no | The AI cockpit is a raw call/log stream; no apiary-specific grouping |
| Glossary for bloom window, hive reservation, booking fee, standing | no | no | no | `apiary-plan.ts` vocabulary is absent from `glossary.ts` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `desks.apiary` is `unknown` on the wire (`protocol.ts:2359`) and only bounded (`observation.ts:3079-3085`), so the desk parses hive rows defensively (`apiary-plan.ts:342-347`) and can show only what it can guess from field names.
- The Pollination tab reads contract records by regex on kind and id (`apiary-desk.tsx:671-673`) and prints id plus label (`:718-726`); the record's own fields (hives, fee, delivery day, settlement) are never opened.
- No reservation model in the UI: `ApiaryHive` has no contract link (`apiary-plan.ts:38-78`), so a hive committed to a field looks exactly like a free one, and honey actions are not visibly blocked.
- The booking-fee fallback and the full pollination settlement are invisible; there is no ticket that says which one paid and why.
- Standing is a single per-hive string (`apiary-desk.tsx:168`) with no history table and no threshold, so a change is unexplainable - the exact trust risk the prompt names.
- The bloom view is a calendar and a field list, not a strip tied to the map or the field card, and it never shows hives required per acre or reserved hives per field.
- Colony deaths during a contract are not surfaced as contract risk; the hive simply disappears from needs or shows a standard need chip.
- The hive-move work has no dedicated card; distance, night timing and labour hours are not shown together anywhere.
- The tablist (`apiary-desk.tsx:903-926`) has `role="tab"` but no arrow/Home/End key handling, unlike the herd page.
- No apiary glossary, so "booking fee", "bloom window" and "standing" cannot be taught from the form.

## Proposed UX

- **Pollination board (top of the Pollination tab):** open offers as cards with field and crop, bloom window (dates plus "days until open"), hives required, fee per hive, booking-fee share, and a fit line "10 living colonies; 6 required - 4 free after this". Accept and Decline are separate buttons; the accept dialog names the colonies it will reserve.
- **Contracts tab:** Active contracts as a timeline (accepted -> bloom open -> delivered -> settled) with reserved colony ids, field seam, delivery date, fee line and a link to each hive. History keeps closed contracts with their settlement and standing delta.
- **Colonies tab:** reserved and free hives side by side; a reserved hive shows the contract and end date; a hive that dies during a contract becomes a red "contract short" row with a Replace action while the window is open.
- **Settlement ticket:** per-hive fee x hives, booking-fee fallback if no delivery, any adjustment, net; rows marked settled or estimate. The same ticket appears in the inbox entry for the contract.
- **Standing panel:** current band, the events that moved it (on-time delivery, missed window, cancelled contract), and the next threshold. Every row is text plus a delta.
- **Bloom strip on the field card:** a thin bar of bloom start/end with "hives needed 6 of 10 reserved" and a blackout hatch after mowing.
- **Primary flow:** Pollination tab -> offer card -> accept preview (field, window, hives reserved, fee, fallback) -> accept -> Active contract -> deliver at bloom -> settlement ticket -> standing update.
- **Empty state:** "No pollination offers yet. Keep a stand of colonies and watch the bloom calendar; offers arrive when a nearby field nears bloom."

## Data and server needs

- Type `desks.apiary` (`protocol.ts:2359`) instead of `unknown`, including per-hive reservation (`contractId`, `reservedUntilDay`), standing band and history rows.
- Publish pollination offers with field, crop, bloom window, `hivesRequired`, `feePerHiveCents`, `bookingFeeShare` and eligibility, plus accepted contracts with delivery day and settlement lines.
- Expose the booking-fee ledger entries (deposit, refund, final settlement) as structured rows so the ticket can mark which one paid.
- Project field bloom and hives needed per acre into the field observation instead of only the apiary blob (`apiary-plan.ts:484-508`).
- Add delivery evidence (day, hives delivered, condition) to the contract record and to the inbox entry.
- Add guided catalog verbs for `offers`, `accept_contract` and `inspect_contracts` under `manage_bees` (`action-fields.ts:256-258`), with offer and field pickers.
- Keep `redactSeeds`; colony ids, bloom days, hives and cents must survive redaction.

## Accessibility

- Keyboard path: map -> Apiary tile (`farm-board.tsx:360-404`) -> Apiary desk -> Pollination tab -> offer -> accept dialog -> confirm; focus is trapped in dialogs (`action-dialog.tsx:137`) and restored to the offer card.
- The apiary tablist needs arrow/Home/End handling (`apiary-desk.tsx:903-926`).
- No colour-only status: reserved, delivered, missed and standing each carry an icon and a word; `Chip` (`apiary-desk.tsx:57-73`) is tone-only today and needs the word.
- Units everywhere: "6 hives", "2.5 hives/acre", "$42/hive", "bloom day 148-162"; `FactGrid` (`:75-93`) already uses tabular figures.
- The bloom strip and contract timeline need text summaries and table toggles.
- Reduced motion removes map fly-to and count-ups; numbers are final (`juice.ts:8-12`).
- 360 px: offers stack one card per field, the contract timeline scrolls inside itself, and the settlement ticket wraps its columns.
- 8th-grade copy; bloom window, hive reservation, booking fee and standing get first-use glossary entries.

## Player mental model and learnability

- **Prerequisites:** crops need pollinators at bloom; bees are animals that can weaken or die; a hive can only be in one place.
- **Likely misconception:** a contract is free money and hives can serve two fields. The offer card must show reserved colonies and the per-acre requirement, and the field seam must show where those hives actually are.
- **First success:** accepting a small offer, delivering hives during bloom and seeing the fee settle.
- **Teaching order:** read the bloom -> count living hives -> accept -> deliver -> inspect -> settle -> standing.
- **Safe practice:** practice mode with a forgiving offer; a contract preview can be cancelled before acceptance; delivery can be rehearsed on a non-paying field.

## Usability risks

- **The fee is read as guaranteed** - prevention: the card separates the full pollination fee from the booking-fee fallback and states the delivery condition; recovery: the settlement ticket shows which one paid and why.
- **Reserved hives look available** - prevention: the colony list marks reserved hives with the contract and end date; recovery: the contract card links to each reserved hive.
- **A missed bloom is blamed on the weather** - prevention: the timeline shows the delivery deadline and days elapsed; recovery: the standing history names the missed window.
- **Trust risk: the standing number changes without explanation** - prevention: every standing change lists its event and delta; recovery: the history table shows the full sequence.
- **The hive-count field accepts more hives than you own** - prevention: bounded to living unreserved colonies with "10 available" beside it; recovery: the field clamps and offers to split an existing colony.
- **A contract with no settlement date shows a blank where a date belongs** - prevention: "settlement pending - date not published" instead of an empty cell; recovery: the standing history shows what has posted so far.

## Emotional experience and pacing

- **Before:** anticipation as the bloom strip turns green and offers arrive.
- **During:** careful planning - enough hives, the right field, the right week - with a small thrill when the truck leaves at night.
- **After:** pride when a grower's field sets fruit and the fee posts; a sting when a contract is missed.
- **Peak and ending:** the first full pollination settlement is the peak; end-of-year standing is the ending. Remove the feeling of being trapped: a bad contract must still show its term and the next valid move.

## Juice and feedback moments

- **Contract accepted** (level 3): the field seam and reserved hives settle together with the fee; reduced motion: static summary; sound: one warm note, opt-in.
- **Hives delivered at bloom** (level 2): hive pins land on the field and the delivery chip flips to done; reduced motion: chip and count only; sound: a soft engine hum, opt-in.
- **Settlement posted** (level 2): ticket lines fill and the net counts to the settled value; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Missed window** (level 2): a calm amber card with the missed date and the standing effect; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player negotiate the hive count, or is the offer fixed and the skill purely in matching colonies?
- How visible should the pollination yield effect on the grower's field be to the player - is it their score or the neighbour's?
- Should standing be a single number or a set of buyer relationships?
- What is the right teaching moment for the booking-fee fallback - before accepting or after a miss?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An offer shows field, bloom window, hives required, reserved colonies and the fee before acceptance.
- [ ] Reserved hives are visibly unavailable for honey or another field.
- [ ] A delivery miss shows the booking-fee outcome and the standing change.
- [ ] The settlement ticket distinguishes the booking fee from the full pollination fee.
- [ ] A colony that dies during a contract is surfaced as a contract risk.
- [ ] One field cannot be double-credited for the same bloom.
- [ ] No raw tool name, JSON or id appears on the Pollination board; offers, fields and contracts are pickers labelled by crop, bloom window and fee.
- [ ] Every number (hives, hives per acre, $/hive, bloom days) is bounded, unit-labelled and defaulted where safe; a fee is always marked booking or full.
- [ ] The accept dialog shows the deal - hives reserved, fee, fallback, standing risk - before confirm, and acceptance or settlement ends in an in-dialog receipt (`action-dialog.tsx:695,883`).
- [ ] With the accept dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.
- [ ] A test names the reservation rule: reserved hives cannot be counted toward a second field or a honey harvest, and one field is never double-credited for a bloom.

## Core dependencies (out of scope)

- The per-hive pollination fee, hive-per-acre requirement, pollination sensitivity and booking-fee share are engine calibration; the UI displays their outputs.
- Bloom windows, crop pollination needs and field seams are catalog/engine truth.
- Colony reservation and contract validity are engine rules; the UI surfaces the reserved set and the reason when a contract is refused.
- Release or cancellation is a public-tool capability; if the engine does not expose it, the contract card says so plainly instead of offering a button that cannot work.
