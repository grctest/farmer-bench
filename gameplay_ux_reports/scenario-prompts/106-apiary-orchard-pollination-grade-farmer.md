# Apiary-orchard pollination grade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Apiary desk has a Pollination tab with per-colony bloom overlap and settlement risk (`apiary-desk.tsx:659-732`), the field risk strip already shows the pollination factor, shortfall and bloom-spray hive hazard (`crop-plan.ts:266-283`), and the Perennials desk states bearing status honestly (`perennial-desk.tsx:532-646`), but there is no seam board, no reserved-versus-free colony split, no contract offer with fee or booking fee, no grade-input panel and no apiary-fee settlement ticket.

## What the prompt asks for

- Read the seam: bloom window, hives on the block, hives required, colony strength, spray plans and expected grade on one board.
- Contract the hives: see the pollination contract's bloom window, hive count and booking fee, and know which colonies are reserved.
- Place real colonies: the hives credited to the orchard are actual living hives, not a number typed into a form.
- Protect the bloom: avoid or price a bloom spray beside rented hives, and see the consequence for standing, fee and colony health.
- Settle once: the fruit lot grades and sells at the engine's value, the apiary fee pays once, and both enterprises appear in NAV without double credit.
- Plan the years: a perennial block has a bearing age, and the card should say the year it will bear and what to do until then.
- Screen furniture: an Orchard card, an Apiary card, a Pollination seam board, a block card, a hive list, a spray dialog, a grade panel and a settlement ticket.
- Accessibility: keyboard path, non-colour bloom and grade, units, text summaries for the bloom timeline, reduced motion and first-use explanations of bloom overlap, bearing age, pollination factor and spray breach.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Orchard and Apiary cards | partial | n/a | n/a | Apiary tile on the map (`farm-board.tsx:360-404`) opening `ApiaryDesk` (`apiary-desk.tsx:829-953`); the Perennials desk holds blocks and fruit lots (`perennial-desk.tsx:496-671`); no Orchard tile |
| Seam board: bloom, hives present/required, strength, spray, bearing, expected grade | partial | partial | no | Field risk strip shows pollination factor, shortfall and hive hazard (`crop-plan.ts:266-283`); block hub shows bearing and warnings (`perennial-desk.tsx:532-646`); nothing combines them per block |
| Contract offer: block, bloom window, hive count, fee, booking fee, fit line | no | partial | no | The Pollination tab lists overlap rows and flat contract records (`apiary-desk.tsx:659-732`); offers are a `manage_bees` sub-action (`action-fields.ts:245-259`, `:840-846`) with no offer card, fee or fit line |
| Reserved versus free colonies | no | no | no | `ApiaryHive` has no reserved flag, contract id or end date (`apiary-plan.ts:38-78`); the engine does track unreserved colonies (`src/farmbench/engine/bees.ts:792`) |
| Place real colonies on a block, credited count | partial | partial | no | Hive facts show placement and bloom overlap (`apiary-desk.tsx:105-195`, `:686-704`); no block attribution and no credited-versus-required count |
| Spray dialog with apiary consequences before confirm | partial | partial | no | Pest desk warns "bloom spray hazard: foraging hives are beside this field" (`pest-desk.tsx:1580-1583`, `:2006`), the triage wizard repeats it (`pest-triage-wizard.tsx:199-201`), and Sprayer care lists pollinator notices (`sprayer-hygiene-card.tsx:270-319`); no standing, fee or colony-health preview |
| Grade panel: each input, estimated or settled | partial | partial | no | Fruit lots show a grade badge (`perennial-desk.tsx:505-507`); no input breakdown and no estimate/settled marking |
| Settlement ticket: fruit lines plus apiary fee once | no | no | no | No apiary settlement ticket in `src/_astro`; the settlement receipt board covers elevator sales only (`protocol.ts:1349-1367`) |
| Bearing year and what to do until then | yes | yes | n/a | Bearing line from the plan (`perennial-plan.ts:306-345`), harvest disabled with the reason (`perennial-desk.tsx:633-639`); the plan queue does not list care actions for non-bearing years |
| Pollinator notice validity | partial | partial | no | Notices with issued day, days remaining and expired (`sprayer-hygiene-card.tsx:270-299`, `protocol.ts:3904-3914`) |
| Empty state that teaches | partial | n/a | n/a | Apiary hives empty state (`apiary-desk.tsx:384-395`); no block-plus-hives empty state |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No seam board: the block, the hives and the bloom live on two different desks with no shared row, so the player cannot see hives required versus credited for one block.
- `ApiaryHive` carries no reservation, contract or end date (`apiary-plan.ts:38-78`), so a hive rented to a block looks exactly like a free one and the hive list cannot say which is which.
- The contract record list prints only id and label, capped at 12 (`apiary-desk.tsx:719-726`); the fee, hive count, bloom window, delivery terms and booking-fee share are never opened.
- The booking-fee fallback and the full pollination settlement are invisible; no ticket marks which one paid.
- The grade panel does not exist: the lot badge is the only grade surface, so a lower grade cannot be traced to pollination, weather, spray or variety.
- A bloom spray shows a hazard sentence but not the standing, fee or colony-health effects the engine applies; the player cannot price the decision.
- No apiary-fee line in a settlement ticket, and no once-only marker, so the "fee appears twice" trust risk is unaddressed in either direction.
- The non-bearing block explains itself, but the plan queue lists no care actions for the waiting years, so patience has no to-do list.
- The Apiary tablist has `role="tab"` without arrow/Home/End handling (`apiary-desk.tsx:903-926`).
- No suggestion cards tie a blooming block to a hive move; apiary suggestions cover care and pollinator notices only (`suggestions.ts:280-300`, `:341-356`).

## Proposed UX

- **Seam board (one row per block):** bloom stage and window, hives present, hives required, colony strength, spray window, bearing status and an expected grade band marked "expected". Each row expands to the hive pins as a text list.
- **Hive list:** reserved and free colonies side by side; a reserved hive names its block and end date; "Place hives" is disabled with the reason "no free colonies - 4 reserved to Orchard B" and each colony links to the block holding it.
- **Contract card:** block, bloom window with days until open, hives required, fee per hive, booking-fee share, and a fit line "10 living colonies; 6 required - 4 free after this". Accept and Decline are separate; the accept dialog names the colonies it reserves.
- **Spray dialog:** product, rate, bloom stage, the hives on the block, and three labelled effects - standing, fee docket, colony health - each marked estimate or settled, before Confirm spray.
- **Grade panel:** the settled grade with each input (pollination, weather, spray, variety) and a mark for estimate or settled; a breach that did not move the grade says "no grade effect".
- **Settlement ticket:** fruit lot lines with grade and the apiary fee once with its contract and date, plus NAV attribution for each enterprise; it stays in the dialog with "View the block" and "View the apiary".
- **Primary flow:** seam board -> offer -> accept preview -> accept -> active contract -> deliver at bloom -> settlement ticket -> grade panel -> standing update.

## Data and server needs

- Project reserved colonies (`contractId`, `reservedUntilDay`) and contract records with hives, fee per hive, booking-fee share, delivery day and settlement into `desks.apiary` or a typed `desks.negotiation`-style slice.
- Publish the apiary booking-fee ledger entries (`src/farmbench/engine/apiary-booking-fee.ts:27-100`) as structured rows so the ticket can mark which one paid.
- Carry bloom and hives-needed-per-acre into the field or block observation, not only the hive blob (`apiary-plan.ts:484-508`).
- Add delivery evidence (day, hives delivered, condition) to the contract record and the inbox entry.
- Add guided catalog verbs for `offers`, `accept_contract` and `inspect_contracts` under `manage_bees` (`action-fields.ts:256-258`) with offer and field pickers.
- Keep `redactSeeds`; colony ids, bloom days, hives and cents must survive redaction.

## Accessibility

- Keyboard path: map -> Apiary tile -> Apiary desk -> Pollination tab -> offer -> accept dialog -> confirm; focus is trapped (`action-dialog.tsx:137`) and restored to the offer card.
- The apiary tablist needs arrow/Home/End handling (`apiary-desk.tsx:903-926`).
- No colour-only status: reserved, delivered, missed and standing each carry an icon and a word; `Chip` is tone-only today (`apiary-desk.tsx:57-73`).
- Units everywhere: "4 hives", "2.5 hives/acre", "grade 1", "$/hive", "bloom day 148-162"; `FactGrid` already uses tabular figures (`apiary-desk.tsx:75-93`).
- The bloom timeline and grade breakdown need text summaries and table toggles.
- Reduced motion removes map fly-to and hive-pin animation; numbers are final.
- 360 px: offers stack one card per block, the contract timeline scrolls inside itself, the ticket wraps its columns; hive, spray and harvest controls are 44 px.
- 8th-grade copy; bloom overlap, bearing age, pollination factor and spray breach are explained on first use.

## Player mental model and learnability

- **Prerequisites:** fruit trees bloom before they fruit; pollinators must be present at bloom; a perennial block takes years to bear; a spray can hurt bees.
- **Likely misconception:** hives anywhere on the farm count, and a planted orchard fruits this year. The block card must say "bearing in year N" and the seam board must show only hives credited to this block.
- **First success:** placing hives on a blooming block and seeing the pollination factor applied.
- **Teaching order:** plant and read bearing -> keep colonies -> place at bloom -> read grade -> spray timing -> settle both enterprises.
- **Safe practice:** practice mode with a young block and free hives; a spray can be previewed with its consequences before confirmation.

## Usability risks

- **A non-bearing block looks like a failed harvest** - prevention: the block card states the bearing year and years remaining; recovery: the plan queue lists the care actions for the waiting years.
- **A typed hive count is trusted over real colonies** - prevention: the seam board shows credited living hives and the shortfall; recovery: the hive list links each colony.
- **A spray breach is assumed to have docked the grade** - prevention: the grade panel shows which inputs actually moved and labels a breach with no grade change "no grade effect"; recovery: the spray record shows the standing and fee effects that did apply.
- **Trust risk: the apiary fee appears twice** - prevention: the ticket marks the one posted fee with its contract and date; recovery: the contract history shows the single settlement line.
- **The expected grade band is read as the settled grade** - prevention: the band is labelled "expected" and the settled grade appears only on the ticket; recovery: the grade panel lists each input and which one moved.
- **Place hives is disabled with no visible reason when every colony is reserved** - prevention: the button says "no free colonies - 4 reserved to Orchard B"; recovery: the hive list shows each colony and its block so one can be freed.

## Emotional experience and pacing

- **Before:** the patience of a perennial block and the anticipation of the first bloom.
- **During:** a narrow, busy window - move hives, watch weather, decide on a spray - with real stakes.
- **After:** satisfaction when the grade holds and the fee posts; a lesson when a bloom spray costs standing.
- **Peak and ending:** the first bearing-year harvest is the peak; the year-end settlement of both enterprises is the ending. Remove confusion - every grade change points to its input.

## Juice and feedback moments

- **Bloom opens** (level 2): the block row fills with bloom colour and the hive pins pulse once; reduced motion: static bloom badge; sound: opt-in soft insect hum.
- **Hives placed** (level 2): pins land on the block and the credited count settles; reduced motion: count only; sound: opt-in low truck hum.
- **Grade settles** (level 3): the grade panel resolves each input and the ticket counts to the net; reduced motion: final numbers; sound: opt-in warm chime.
- **Bloom-spray breach** (level 2): a calm amber card with the hives, the standing and the fee effect; reduced motion: static card; sound: opt-in low note.

## Open questions

- How long should a perennial block take to bear in game time - the real 3-5 years, a compressed version, or a provisional early crop?
- Should the player see the pollination factor per block, or only the final grade?
- Is the apiary fee a flat contract payment or a share of the fruit value?
- How should a bloom-spray breach feel - a warning, a fine, a lost contract, or all three?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A block shows its bearing year and whether it can fruit this season.
- [ ] The seam board shows hives required, hives credited and living colonies.
- [ ] A bloom spray shows its apiary consequences before confirmation.
- [ ] The grade panel names each input and whether it is estimated or settled.
- [ ] The settlement ticket pays the apiary fee once and shows both enterprises in NAV.
- [ ] A caller cannot inflate the hive count beyond the real colonies.
- [ ] Reserved hives are visibly unavailable to another block.
- [ ] No tool name, JSON or colony id on the seam board or spray dialog; hives read "Hive 7 - strong - Orchard A".
- [ ] Every number is bounded and unit-labelled: hives within living colonies, hives/acre, spray rate, $/hive, acres.
- [ ] 360 px has no horizontal overflow and axe is clean.
- [ ] A test names the fee-once and hive-credit behaviour.

## Core dependencies (out of scope)

- Bloom timing, bearing age, pollination factor and sensitivity, and the apiary fee are engine calibration; the UI displays their outputs.
- Fruit grades, prices and orchard care rules are catalog/engine truth.
- Contract reservation, spray-breach effects and NAV attribution are engine rules; the UI surfaces the settled outcome.
- If the engine does not produce a grade effect for a breach, the UI says so rather than inventing a penalty.
