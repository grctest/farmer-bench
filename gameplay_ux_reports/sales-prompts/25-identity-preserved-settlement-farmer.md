# Identity-preserved settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/25-identity-preserved-settlement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Seed board already shows isolation, refuge, off-type and cleanout values per seed lot with units and an honest "consequence: Not published" line, and a specialty settlement posts through the ordinary action receipt; but there is no IP contract card with a four-gate checklist, no premium cap, no conformance badge and no fail-closed settlement preview, so the player cannot see the premium decision before committing.

## What the prompt asks for

- An identity-preserved contract the player can read as a checklist: cleanout, isolation, off-type tolerance, refuge.
- Premium and cap visible before signing and at settlement, with the cap enforced in the preview.
- Fail closed: one missed gate downgrades or discounts the lot and never quietly pays premium.
- Concrete teaching of a conforming lot versus a failed lot, with numbers.
- Evidence that feels like farm work (machine/bin hours, measured distance, a sample bag), not paperwork noise.
- Guided Farm: a Specialty contract card, an IP checklist panel, a lot conformance badge, a settlement preview and receipt.
- Manual: specialty market forms for signing, documenting, sampling and settling, plus a gate readout.
- AI cockpit: the model's sign/document/sample/settle calls with each gate result and final cents per bushel.
- Gate inputs as specific controls (machine/bin picker, bounded hours and metres, sample picker, clamped refuge share), prefilled where safe.
- Warnings for the cap, an off-type breach and missing cleanout evidence; an in-dialog receipt with "Do another lot"; the deal visible before commitment.
- Accessibility: check/cross plus words, units everywhere, a list with a summary sentence, reduced motion, a complete keyboard path, 360 px stacking, 44 px targets and axe-clean dialogs.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialty contract card with buyer, premium, cap and window | partial | partial | partial | Only seed-programme tickets show contract id, programme, premium and window (`seed-production-card.tsx:188-230`); the Market desk lists generic contract records (`market-desk.tsx:1099-1123`) and a credentials readout (`market-desk.tsx:1038`); no cap is projected. |
| Four-gate checklist with requirement, your value, chip, evidence and fix | partial | partial | partial | Isolation, refuge and cleanout print as inline text (`seed-production-card.tsx:101-127`); off-type appears only in a breach summary (`:67-71`, `:128-133`); the isolation button is the only per-gate fix (`:162-172`). |
| Lot conformance badge (Conforming / At risk / Failed with the deciding gate) | no | no | no | A breach is a red sentence on the seed card (`seed-production-card.tsx:128-133`); no badge and no deciding gate anywhere. |
| Settlement preview with capped premium, failed-lot discount, fees and net | partial | partial | partial | The Market desk shows a gross estimate only (`market-desk.tsx:1155-1167`); the generic action preview itemizes settlement lines, groups premiums and checks lines against net (`settlement-preview.ts:140-147`, `:175-217`, `:316-347`), but shows no cap or failed-lot discount. |
| Settlement receipt explaining which gate decided the price | partial | partial | partial | The receipt stage lists at most four money lines (`action-dialog.tsx:905-934`); SettlementDetails adds ticket rows, a waterfall and "show the math" (`:983-1072`); no gate verdicts. |
| Sign specialty contract | no | yes | no | `sign_specialty_contract` exists in the engine (`markets-specialty.ts:372`) but has no action-catalog entry; only settle is listed (`action-catalog.ts:774-781`). |
| Log cleanout hours | partial | yes | no | Hours are derived from persisted records (`specialty-contracts.ts:256-286`) and shown as "Cleanout X of Y h" (`seed-production-card.tsx:120-126`); no cleanout action in the guided loop. |
| Record isolation evidence | partial | yes | no | "File isolation evidence" appears when `record_isolation` is available (`seed-production-card.tsx:162-172`); measured versus required metres is text, not a bounded control (`:104-109`). |
| Submit a sample and compare off-type to tolerance | partial | yes | no | `sample_lot` is a catalog action (`action-catalog.ts:911-915`) and derives identity from state (`markets-specialty.ts:625-700`); the seed card shows off-type only after it exists. |
| Confirm refuge share | no | yes | no | Refuge acres and required percent are read-only (`seed-production-card.tsx:110-116`); no refuge action. |
| Settle delivery against the contract | partial | yes | yes | "Sell lot" prefills `settle-specialty` (`seed-production-card.tsx:174-182`, `action-catalog.ts:774-781`); the receipt names the specialty path (`settlement-preview.ts:404-408`). |
| Empty state | yes | n/a | n/a | "No seed lots yet. Plant an approved seed SKU to start a seed crop." (`seed-production-card.tsx:36-44`) |
| Cap, off-type and cleanout warnings | partial | partial | no | The breach sentence names failed gates but says the consequence is not published (`seed-production-card.tsx:128-133`); there is no cap warning and no tolerance comparison. |
| Fail-closed promise (no premium beside a red gate) | no | no | no | The seed ticket prints a premium estimate (`seed-production-card.tsx:216`) directly below a breach line for the same programme (`:128-133`). |
| In-dialog receipt with "Do another lot" | partial | partial | partial | The Action dialog ends on a receipt with "Do another" (`action-dialog.tsx:443-455`, `:974-978`); it is not specialty-specific and has no lot action. |
| Deal visible before commitment (cash before to after) | partial | partial | no | The preview shows the estimate ticket and a state hash (`action-dialog.tsx:457-511`); there is no cash-before/cash-after line. |
| Guided "What is identity preservation?" lesson | no | n/a | n/a | Tutorial objectives cover plant/tend/harvest/sell and a few chores only (`tutorial.ts:97-172`); the glossary defines premium (`glossary.ts:383`) but has no IP lesson. |
| Units, icon-plus-word gates, 360 px and axe | partial | partial | partial | Units appear in the seed card (m, ac, h, %); gate state is words without a paired icon; 360 px and axe behaviour are not verified by any test in `src/_astro/tests`.

## Gaps

- There is no IP contract surface. Signed specialty contracts are only visible for seed programmes, and even there only as a "Seed ticket" strip (`seed-production-card.tsx:188-230`); non-seed IP contracts appear nowhere except generic Market records and the `identityPreserved` credentials slice (`observe-views.ts:1647-1664`).
- The four gates are scattered across three places (seed lot line, breach sentence, gate chip) instead of one checklist with requirement, current value, verdict, evidence and fix (`seed-production-card.tsx:101-133`).
- The premium cap is not displayed and the seeded premium estimate ignores failed gates (`seed-production-card.tsx:216`), which breaks the prompt's fail-closed promise.
- Only isolation has a guided action. Signing, filing documents, sampling, refuge and cleanout all live in the Manual tool index or nowhere (`action-catalog.ts:774-781`, `:911-915`).
- The settlement preview is either a gross multiplication (`market-desk.tsx:1155-1167`) or a generic ticket; it never separates capped premium from base price and failed-lot discount (`settlement-preview.ts:41-45`).
- The receipt cannot tell the gate story: money lines are truncated to four entries (`action-dialog.tsx:905-934`) and gate verdicts are not part of the result details.
- There is no conformance badge and no deciding gate, so "why did this lot not earn the premium?" has no single answer on screen.
- There is no guided lesson and no bin-sweep/cleanout progress visual; the only tutorial track is the generic objective list (`tutorial.ts:97-172`).

## Proposed UX

- **Specialty contract card** (Market > Specialty): programme name, buyer, premium per bushel, a capped premium chip with the cap value, delivery window, committed/settled quantity and a conformance badge. One summary sentence at the top: "IP corn · 120 bu committed · 2 of 4 gates met".
- **Gate checklist** (one layer down, in the card or a drawer): four rows - Cleanout, Isolation, Off-type, Refuge. Each row shows the requirement ("50 m isolation", "4 h cleanout", "2% off-type", "20% refuge"), the player's current value with unit, a check/cross icon plus word, the evidence attached and a "Fix" button. A missing value reads "missing", never green.
- **Conformance badge**: Conforming (all gates met), At risk (a gate is missing evidence) or Failed (a gate is over tolerance), always followed by the deciding gate name.
- **Settlement preview** in the settle dialog: base value, premium earned up to the cap, "capped" note when the raw premium exceeds it, failed-lot discount when a gate is red, fees and net, with a cash-before to cash-after line. The premium row is hidden and replaced by "No premium: isolation not met" when any gate is red.
- **Settlement receipt** as the final stage of the same dialog: gate verdicts in contract order, premium earned versus capped, discount, fees, net and one lesson sentence ("Off-type 3.4% over the 2% tolerance set this price"). It ends with "Do another lot".
- **Actions** on each gate row: log cleanout from a machine/bin picker with hours, record isolation with a bounded metre field, draw a sample from a lot picker, confirm refuge within the allowed range. Signing lives on the contract card with the premium and cap beside the button.
- Primary flow: notice the offer with premium and cap → sign → work the four gates with evidence → watch the badge move to Conforming → settle → read the receipt's deciding gate.

## Data and server needs

- Project signed specialty contracts (id, programme, premium, cap, delivery window, committed/settled quantity, documents) into the sales desk or a dedicated specialty slice; today only seed-programme tickets are projected (`sessions/observation.ts:2750-2807`).
- Publish the gate verdicts from `specialtyIdentityGates` alongside the raw identity values, so the UI never re-derives a pass/fail (the engine helper is already the authority, `markets-specialty.ts:625-700`).
- Publish the cap and the failed-lot discount from the programme terms (`engine/specialty-contracts.ts:671-768`) instead of leaving the premium flat.
- Expose cleanout evidence status (`specialty-contracts.ts:266-286`) as typed rows: hours logged, hours required, status met/short/missing.
- Add action-catalog entries for `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation` and the refuge path, each with entity pickers rather than ids (`action-catalog.ts:774-781`).
- Return gate verdict lines in the settle result details so the receipt can attribute the final price per gate (`settlement-preview.ts:175-217` reads them today only if the engine sends them).
- Add the IP contract and lot to the journal/inbox entry links; `TurnContext.records` already carries the records the Market desk reads (`protocol.ts:4144-4199`).

## Accessibility

- Gate state uses an icon plus the words "met", "short" and "missing"; never colour alone.
- Every number carries its unit: hours, metres, percent, cents per bushel; the summary sentence is announced before the list.
- Keyboard path: Market > Specialty contract > gate row > evidence control > Fix > Settle; Escape closes a gate dialog with a discard guard and returns focus to the row that opened it.
- At 360 px the four rows stack with requirement and current value wrapping under the gate name; no horizontal scroll and every chip and Fix button is at least 44 px.
- Reduced motion disables the bin-sweep and the sample bar slide; the numbers are still shown.
- Axe-clean contract card and settle dialog, with each gate control's accessible name matching its visible label.

## Player mental model and learnability

- **Prerequisites:** the player has a stored lot, can read a contract card and knows a premium exists.
- **Likely misconception:** signing the contract earns the premium. In fact every gate needs evidence and one red gate downgrades or discounts the lot.
- **First success:** sign an IP contract, log enough cleanout hours for one machine, see that gate turn green, and settle one lot with the premium itemized on the receipt.
- **Teaching order:** terms and cap, the four gates, evidence, the sample and tolerance, the settlement preview, the receipt's gate story.
- **Safe practice:** a guided lesson after the first stored lot, gate rows with Fix buttons, and a side-by-side conforming versus failed settlement before the first real delivery.

## Usability risks

- **Empty cleanout log read as met** - prevention: a 0/0 log renders "missing evidence", never green; recovery: "Log more cleanout" opens the machine list.
- **Missing the premium cap** - prevention: the cap is shown at signing and the preview clamps the premium with a "capped" note; recovery: the receipt explains the unearned extra.
- **Delivering with a red gate and expecting premium** - prevention: no premium row is ever rendered beside a red gate; recovery: the receipt names the deciding gate and the discount.
- **Off-type 3.4% against a 2% tolerance read as a detail** - prevention: the sample row shows the measured share beside the tolerance; recovery: "Blend down and resample" or "Sell as commodity".
- **Fix disabled with no visible reason** - prevention: a row that cannot be fixed before the window says why on the row (for example no machine is free for cleanout); recovery: the row links to the machine list or offers another channel.
- **Estimate dressed as settled** - prevention: the preview is marked "(estimate)" until the elevator's sample is final; only the receipt shows the settled cents per bushel.

## Emotional experience and pacing

- **Before:** craftsman's ambition and the pull of a premium.
- **During:** a careful checklist rhythm, some tedium but visible progress as gates turn.
- **After:** pride on a conforming ticket; a lesson, not a shrug, on a failed one.
- **Peak and ending:** the sample result is the peak; the receipt that attributes every cent per bushel is the ending.

## Juice and feedback moments

- **Gate turns green** (level 2): the row chip flips and the evidence icon attaches; reduced motion: chip swap; sound: none.
- **Sample result** (level 2): the off-type share slides against the tolerance marker; reduced motion: static bar with numbers; sound: none.
- **Cleanout progress** (level 1): the bin sweep plays while hours accumulate against the requirement; reduced motion: progress bar only; sound: none.
- **Settlement ticket** (level 3): premium (capped) and discount lines reveal in order down to net; reduced motion: full table; sound: an opt-in receipt print.

## Open questions

- Is four gates the right first lesson, or should the first contract have two?
- Does a student read "premium capped" as a reason to stop conformance work, and is that the intended lesson?
- Is a failed lot better taught by a guided failure or only by the receipt?

## Acceptance criteria

- [ ] A player can see every gate, its requirement and their current value before signing.
- [ ] A red gate hides the premium and names the deciding gate in the settlement preview.
- [ ] The cap is displayed at signing and clamped in the preview with a visible note.
- [ ] An empty cleanout log renders as missing evidence, never as met.
- [ ] The receipt lists gate verdicts and explains which gate set the final price.
- [ ] The player can fix a red gate and watch it turn green without leaving the contract.
- [ ] Signing, sampling, isolation, refuge and cleanout are reachable as guided actions with entity pickers.
- [ ] No raw gate id, tool name or JSON appears on the card; evidence ids live only in a disclosure.
- [ ] Every gate number is bounded, unit-labelled and defaulted from the contract where safe.
- [ ] Settlement ends on an in-dialog receipt with "Do another lot".
- [ ] A test names the fail-closed behaviour: a red gate can never render a premium.
- [ ] The settle dialog is axe-clean, has no horizontal overflow at 360 px, and returns focus to the gate row after Escape.

## Core dependencies (out of scope)

- Premium rates, the cap, failed-lot discounts and tolerance values are catalog and engine calibration.
- Which specialty products exist and their units are catalog truth.
- Buyer contract terms and delivery windows are marketing-channel rules.
