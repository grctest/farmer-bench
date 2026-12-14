# Pollination-service apiary (colonies rented out, no honey) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/100-pollination-service-apiary-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine models pollination contracts, fees, deposits and settlement, and the Neighbours desk previews a handful of contract rows, but there is no Pollination board, no offer/accept flow, no reserved-hive list and no standing timeline in the dashboard, and `manage_bees` has no guided verb at all.

## What the prompt asks for

- A board of open offers, bloom windows, required hives, reserved colonies, fees, delivery dates and buyer standing in one place.
- Reserve honestly: accept a contract that fits the living colonies and understand that reserved hives cannot serve another field or a honey flow.
- Deliver on time: place hives during bloom, record delivery, and see the fee and standing effect of a miss.
- Read the fee: the per-hive fee, what a booking fee is, and when the full pollination fee settles.
- Protect the colony: keep hives alive and strong through the contract, because a weak hive still occupies a reservation.
- Repeat the year: close one contract, read the standing change, and prepare for the next bloom without double-crediting a field or fee.
- An Apiary card and Pollination board on the map, a Contracts tab with Offers, Active, History and Standing, bloom strips, a reservation list and suggestion cards.
- Warnings for bloom opening, too few living colonies, sick reserved hives, missed delivery, closing window and standing at risk.
- Chores and automation for night hive moves and inspections, and a plan queue per contract.
- Full keyboard path, non-colour status, units, chart summaries, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pollination board and Contracts tab | no | no | no | `office-dialog.tsx:53-189` has no Pollination or Apiary tab; `neighbours-desk.tsx:285-290` is the only consumer of apiary data |
| Header: offers, active contracts, reserved/free colonies, standing, next bloom | no | no | no | `ApiaryObservation` (`observe.ts:1384-1460`) carries standing, placement and bloom calendar; none is rendered |
| Offer cards with field, bloom window, hives, fee, booking-fee share, fit | partial | partial | no | `neighbours-desk.tsx:646-677` lists up to 6 contracts with `hivesRequired`, `durationDays` and `payCents`; no field, window, deposit or fit line |
| Accept a contract with a preview of reserved colonies and terms | partial | yes | no | `manage_bees` supports offers/accept/cancel/inspect (`tools/livestock/apiary.ts:46`); not mapped in `action-catalog.ts`, so it is a specialist row with raw inputs (`:1249-1264`) |
| Place hives and record delivery evidence | partial | partial | no | Hive placement is part of `manage_bees`/`manage_livestock`; no delivery record or bloom check in the UI |
| Reserved hives visibly unavailable | no | no | no | `isColonyReservedForPollination` exists (`bees.ts:780`) but no component shows a reservation badge |
| Settlement ticket distinguishing booking fee from full fee | no | partial | no | The contract carries per-hive fee, settlement kind, deposit applied and delivery flag (`observe-views.ts:3842-3847`); no UI ticket |
| Standing with the events that moved it | partial | partial | no | `buyerStanding` is a scalar in the apiary observation (`observe-views.ts:3749`); no history is projected |
| Colony health through the contract | partial | partial | no | `healthPct` and `population` are observed; `animals-desk.tsx:890-899` lists colonies as generic records, not as contract risk |
| Warnings for bloom, shortfall, sick hive, missed delivery | partial | partial | no | `journal-panel.tsx:125` Alerts tab only; no offer-linked cards |
| Chores, night moves and crew hours | partial | partial | no | `workforce-panel.tsx` lists crew; no hive-move work-order template |
| AI contracts view with reserved deltas and settlement lines | no | no | partial | `decision-trace-panel.tsx` groups by domain; no hive or fee delta |
| Tutorial for the pollination loop | no | no | no | `buildObjectives` (`tutorial.ts:70-105`) has no apiary objective |
| Accessibility: keyboard board, units, text bloom summary | no | no | no | No board exists to be accessible |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `src/_astro/src/components/game/office-dialog.tsx:53-189` has no Apiary or Pollination tab, and `DESKS` (`:191-215`) has no apiary entry; `DeskViews.apiary` (`protocol.ts:936`) is populated from `record['apiary']` (`observation.ts:628`) but read only as generic scalars (`neighbours-desk.tsx:285-290`).
- `neighbours-desk.tsx:677` says "Preview only; accept contracts through the action desk", but no action desk exists for apiary contracts: `action-catalog.ts` has no `manage_bees` verb, so the only path is the specialist tool form in `tool-index-dialog.tsx` plus `action-dialog.tsx`.
- `ApiaryPollinationContract` (`bees.ts`) already carries required hives, coverage shortfall, fulfilled colonies, settlement kind, deposit applied, fee posted, delivered flag, bloom overlap days, delivery basis and beekeeper fee share; none is shown to the player (`observe-views.ts:3842-3847`).
- There is no reserved-hive state in the UI. `isColonyReservedForPollination` is an engine helper (`bees.ts:780`), and colony records in `animals-desk.tsx:890-899` carry no reservation badge.
- `DeskViews.apiary` remains `unknown` (`protocol.ts:936`), so no typed offer, active-contract or standing-history view can be built without a wire change.
- No bloom strip per field, no field seam pin on `farm-board.tsx` (the BEE glyph at `:70-71` only appears for bee-species herds), and no settlement ticket for a pollination fee.
- `src/_astro/src/game/suggestions.ts:97-335` has no "bloom opens soon" nudge, and `buildObjectives` (`tutorial.ts:70-105`) has no pollination objective.
- `src/_astro/src/game/glossary.ts:18-423` lacks "bloom window", "hive reservation", "booking fee" and "standing", so the specialist form cannot teach its own terms.

## Proposed UX

- **Apiary card (farm board):** a BEE-styled tile with living colonies, free versus reserved hives, standing chip, next bloom day and one alert. Enter opens the Pollination board.
- **Pollination board:** a header with open offers, active contracts, reserved colonies, free colonies, standing chip and next bloom date; tabs Offers, Active, History, Standing. One layer down: contract detail in a dialog, never all rows expanded.
- **Offers:** one card per field with crop, bloom window, hives required, fee per hive, booking-fee share and a fit line ("10 living colonies; 6 required"). Accept opens a preview naming the field, window, colonies to reserve, fee, fallback and the standing consequence of a miss.
- **Active contracts:** a timeline from accepted to bloom open to delivery to settlement, with the reserved colony list, field seam, delivery date and fee line. A reserved hive that dies is marked "contract risk", not silently replaced.
- **Colonies:** reserved and free hives side by side with strength, queen and health; reserved hives carry the contract id and end date.
- **Standing:** buyer standing with the events that moved it (on-time delivery, missed window, cancelled contract) and the next threshold.
- **Settlement:** a ticket with per-hive fee lines, the booking-fee fallback, adjustments and net, each with its source and a once-only marker.
- **Primary flow:** watch the bloom strip -> open an offer -> check living hives -> accept -> move hives at night -> record delivery -> inspect -> settle -> read the standing change.

## Data and server needs

- Replace `DeskViews.apiary?: unknown` (`protocol.ts:936`) with a typed `ApiaryDeskView` carrying offers, active contracts, reserved colony ids, standing history and settlements.
- Project the full `ApiaryPollinationContract` fields into `TurnContext`; today only a few scalars survive the generic desk projection (`observe-views.ts:3842-3847`).
- Add colony reservation state to the herd/colony records so the hive list can badge reserved hives (`bees.ts:780` is the source).
- Add field bloom and seam data to the field projection so the board can show where hives go (`apiaryBloomActive`, `APIARY_BLOOM_CALENDAR`).
- Extend `PreviewResult.details` for `accept_contract` with field, window, hives reserved, fee, deposit and standing risk.
- Make the contract settlement appear in `InboxEntryView` with the booking-versus-delivery outcome.
- Keep `redactSeeds`; colony counts, fees and standing must survive redaction.

## Accessibility

- Keyboard path: map -> Pollination board -> offer -> accept dialog -> confirm; focus trapped and restored (`office-dialog.tsx:305`, `action-dialog.tsx:64`).
- No colour-only status: reserved, delivered, missed and standing each carry an icon and a word.
- Units everywhere: "6 hives", "2.5 hives/acre", "$42/hive", "bloom day 148-162".
- The bloom strip and contract timeline need text summaries and table toggles.
- Reduced motion removes map fly-to and count-ups; numbers are final (`juice.ts:8-14`).
- 8th-grade copy; bloom window, hive reservation, booking fee and standing explained on first use.

## Player mental model and learnability

- **Prerequisites:** crops need pollinators at bloom; bees are animals that can weaken or die; a hive can only be in one place.
- **Likely misconception:** a contract is free money and hives can serve two fields. The offer card must show reserved colonies and the hive-per-acre requirement, and the field seam must show where those hives actually are.
- **First success:** accepting a small offer, delivering hives during bloom and seeing the fee settle.
- **Teaching order:** read the bloom -> count living hives -> accept -> deliver -> inspect -> settle -> standing.
- **Safe practice:** practice mode with a forgiving offer; a contract preview can be cancelled before acceptance; delivery can be rehearsed on a non-paying field.

## Usability risks

- **The fee is read as guaranteed** - prevention: the card separates the full pollination fee from the booking-fee fallback and states the delivery condition; recovery: the settlement ticket shows which one paid and why.
- **Reserved hives look available** - prevention: the colony list marks reserved hives with the contract and end date; recovery: the contract card links to each reserved hive.
- **A missed bloom is blamed on the weather** - prevention: the timeline shows the delivery deadline and days elapsed; recovery: the standing history names the missed window.
- **Trust risk: the standing number changes without explanation** - prevention: every standing change lists its event and delta; recovery: the history table shows the full sequence.

## Emotional experience and pacing

- **Before:** anticipation as the bloom strip turns green and offers arrive.
- **During:** careful planning - enough hives, the right field, the right week - with a small thrill when the truck leaves at night.
- **After:** pride when a grower's field sets fruit and the fee posts; a sting when a contract is missed.
- **Peak and ending:** the first full pollination settlement is the peak; the end-of-year standing is the ending. Remove the feeling of being trapped: a bad contract must still show the term and the next valid move.

## Juice and feedback moments

- **Contract accepted** (level 3): the field seam and reserved hives settle together with the fee; reduced motion: static summary; sound: one warm note, opt-in.
- **Hives delivered at bloom** (level 2): hive pins land on the field and the delivery chip flips to done; reduced motion: chip and count only; sound: a soft engine hum, opt-in.
- **Settlement posted** (level 2): the ticket lines fill and the net counts to the settled value; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Missed window** (level 2): a calm amber card with the missed date and the standing effect; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player negotiate the hive count, or is the offer fixed and the skill purely in matching colonies?
- How visible should the pollination yield effect on the grower's field be - is it the player's score or the neighbour's?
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

## Core dependencies (out of scope)

- The per-hive pollination fee, hive-per-acre requirement, pollination sensitivity and booking-fee share are engine calibration; the UI displays their outputs.
- Bloom windows, crop pollination needs and field seams are catalog/engine truth (`APIARY_BLOOM_CALENDAR`).
- Colony reservation and contract validity are engine rules (`bees.ts`); the UI surfaces the reserved set and the reason when a contract is refused.
- Release or cancellation is a public-tool capability; if the engine does not expose it, the contract card says so plainly instead of offering a button that cannot work.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `src/_astro/src/components/game/office-dialog.tsx:53-189` has no Apiary or Pollination tab, and `DESKS` (`:191-215`) has no apiary entry; `DeskViews.apiary` (`protocol.ts:936`) is populated from `record['apiary']` (`observation.ts:628`) but read only as generic scalars (`neighbours-desk.tsx:285-290`).
  - `neighbours-desk.tsx:677` says "Preview only; accept contracts through the action desk", but no action desk exists for apiary contracts: `action-catalog.ts` has no `manage_bees` verb, so the only path is the specialist tool form in `tool-index-dialog.tsx` plus `action-dialog.tsx`.
  - `ApiaryPollinationContract` (`bees.ts`) already carries required hives, coverage shortfall, fulfilled colonies, settlement kind, deposit applied, fee posted, delivered flag, bloom overlap days, delivery basis and beekeeper fee share; none is shown to the player (`observe-views.ts:3842-3847`).
  - There is no reserved-hive state in the UI. `isColonyReservedForPollination` is an engine helper (`bees.ts:780`), and colony records in `animals-desk.tsx:890-899` carry no reservation badge.
  - `DeskViews.apiary` remains `unknown` (`protocol.ts:936`), so no typed offer, active-contract or standing-history view can be built without a wire change.
  - No bloom strip per field, no field seam pin on `farm-board.tsx` (the BEE glyph at `:70-71` only appears for bee-species herds), and no settlement ticket for a pollination fee.
  - `src/_astro/src/game/suggestions.ts:97-335` has no "bloom opens soon" nudge, and `buildObjectives` (`tutorial.ts:70-105`) has no pollination objective.
  - `src/_astro/src/game/glossary.ts:18-423` lacks "bloom window", "hive reservation", "booking fee" and "standing", so the specialist form cannot teach its own terms.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
