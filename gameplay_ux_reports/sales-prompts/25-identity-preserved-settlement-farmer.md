# Identity-preserved settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/25-identity-preserved-settlement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Seed board shows isolation, refuge, off-type and cleanout values per seed lot with units, honestly marks the breach consequence as "Not published", and the engine's `settle_specialty_contract` now returns per-gate verdicts plus the IP premium; but the contract card still only covers seed programmes, the premium cap is nowhere in the UI, the breach line sits directly above a premium estimate, and the receipt's gate data is dropped before it reaches the screen.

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
| Specialty contract card with buyer, premium, cap and window | partial | partial | partial | Only seed-programme tickets are projected: contract id, programme, committed quantity, premium, window and shortfall (`seed-production-card.tsx:189-230`), fed by `seedDeskView` filtering to seed programmes (`observation.ts:2962-3004`). `SeedTicketView` has no cap field (`protocol.ts:4589-4605`). Non-seed specialty contracts appear only as generic Market records (`market-desk.tsx:834-846`) and an inventory credentials slice (`observe-views.ts:1660-1676`). |
| Four-gate checklist with requirement, your value, chip, evidence and fix | partial | partial | partial | Gates print as one inline text run: isolation measured of required metres, refuge acres of total with required percent, cleanout hours (`seed-production-card.tsx:102-128`). The actual gate set is larger than four - approved SKU, isolation, cleanout, cleanout evidence, off-type, refuge, audit (`specialty-contracts.ts:1173-1263`). Only isolation has a card-level fix button (`seed-production-card.tsx:163-174`). |
| Lot conformance badge (Conforming / At risk / Failed with the deciding gate) | no | no | no | No "Conforming", "At risk" or deciding-gate surface exists in `components/game`; a breach is a red sentence listing failed gate names (`seed-production-card.tsx:129-134`). |
| Settlement preview with capped premium, failed-lot discount, fees and net | partial | partial | partial | The Market record detail shows a gross quantity x price only (`market-desk.tsx:1431-1443`); the generic preview ticket itemizes whatever cents keys the engine sent (`settlement-preview.ts:37-50`, `:201-243`). The engine caps the IP premium at 500 c/bu (`market-sale-paths.ts:723`, `markets-specialty.ts:1354-1359`) but never publishes the cap, so no preview can show it being hit. |
| Settlement receipt explaining which gate decided the price | partial | partial | partial | The receipt stage is generic (`action-dialog.tsx:1043-1133`); the settle result now carries `identityGates`, `identityFailures`, `cleanoutMet`, `offTypeMet`, `ipSettlementCents` and `ipPremiumCentsPerBu` (`markets-specialty.ts:1627-1633`), but the receipt only renders scalar settlement-shaped keys (`action-dialog.tsx:985-1007`, `settlement-preview.ts:143-164`) - the nested gate object is dropped, so no gate verdict appears. |
| Sign specialty contract | no | partial | no | `sign_specialty_contract` exists in the engine (`markets-specialty.ts:368`) but has no curated catalog entry; it is reachable only through the generic specialist list of every available tool (`action-catalog.ts:2693-2717`). |
| Log cleanout hours | partial | yes | no | Hours are derived from persisted records (`specialty-contracts.ts:254-285`) and shown as "Cleanout X of Y h" (`seed-production-card.tsx:121-127`); no cleanout action is curated. |
| Record isolation evidence | partial | yes | no | "File isolation evidence" appears when `record_isolation` is available (`seed-production-card.tsx:163-174`); the tool validates a finite non-negative distance and a field or lot (`markets-specialty.ts:694-755`), but the card shows the resulting distance as text and the form is generic. |
| Submit a sample and compare off-type to tolerance | partial | yes | no | `sample_lot` now has a curated action (`action-catalog.ts:914-920`) and derives identity from state, persisting gates so settlement cannot be gated by caller booleans (`markets-specialty.ts:621-689`); the Seed card still shows off-type only after it exists. |
| Confirm refuge share | no | partial | no | Refuge acres and required percent are read-only on the card (`seed-production-card.tsx:111-117`); no refuge action is curated, only a generic tool if available. |
| Settle delivery against the contract | partial | yes | yes | "Sell lot" prefills `settle-specialty` with the lot only (`seed-production-card.tsx:175-183`, `action-catalog.ts:778-785`); the receipt names the specialty path (`settlement-preview.ts:433-435`). |
| Empty state | yes | n/a | n/a | "No seed lots yet. Plant an approved seed SKU to start a seed crop." (`seed-production-card.tsx:37-45`) |
| Cap, off-type and cleanout warnings | partial | partial | no | The breach sentence names failed gates and says the consequence is not published (`seed-production-card.tsx:129-134`); the desk also lists its unpublished fields with reasons (`observation.ts:3021-3051`). There is no cap warning and no tolerance comparison beside the value. |
| Fail-closed promise (no premium beside a red gate) | no | no | no | The seed ticket prints "Premium X/bu over the grain bid" (`seed-production-card.tsx:217`) below a breach line for the same programme, and `SeedTicketView.premiumCentsPerBu` is unconditional (`protocol.ts:4596-4597`). The engine itself fails closed at settlement (`markets-specialty.ts:1155-1227`), so this is a display promise, not a settlement hole. |
| In-dialog receipt with "Do another lot" | partial | partial | partial | The Action dialog ends on a receipt with "Do another" (`action-dialog.tsx:1043-1133`), not a lot-specific action. |
| Deal visible before commitment (cash before to after) | partial | partial | no | The preview shows a ticket and a state hash, not cash before/after (`action-dialog.tsx:516-555`); the receipt shows a cash span only when a call publishes both exact keys (`action-dialog.tsx:1010-1026`), and no engine tool publishes `cashBeforeCents` today. |
| Guided "What is identity preservation?" lesson | no | n/a | n/a | Tutorial objectives are plant/tend/harvest/sell plus chores (`tutorial.ts:106-172`); the glossary defines premium (`glossary.ts:384`) but there is no IP lesson. |
| Units, icon-plus-word gates, 360 px and axe | partial | partial | partial | Units appear on the seed card (m, ac, h, %); gate state is words without a paired icon; 360 px and axe behaviour are not verified by a test in `src/_astro/tests`. |

## Gaps

- There is still no IP contract surface for commodity (non-seed) programmes. The Seed board filters tickets to seed programmes (`observation.ts:2962-2970`), and the credentials slice lists only inventory lots with a programme id and premium (`observe-views.ts:1660-1676`), not contract terms, cap or window.
- The gate checklist is a paragraph, not a checklist: requirement and current value share one text run, evidence is not attached per gate, and there is no per-gate verdict chip (`seed-production-card.tsx:102-128`).
- The premium cap is invisible even though settlement enforces it (`market-sale-paths.ts:723`, `markets-specialty.ts:1354-1359`). The player cannot tell that extra conformance stops paying.
- The fail-closed display promise is broken: the ticket shows a premium estimate beside a breach line (`seed-production-card.tsx:129-134`, `:217`). The ticket does label it "estimate" (`:200`) and says the premium stays an estimate until the receipt posts (`:223-227`).
- The engine now publishes gate verdicts in the settle result (`markets-specialty.ts:1627-1633`), but the receipt drops every nested/non-money value, so the player never sees which gate decided the price (`action-dialog.tsx:985-1007`, `settlement-preview.ts:143-164`).
- The Seed card prints raw identifiers on a player surface: `lotId`, `productId`, `approvedSkuId`, `fieldId` and the ticket `contractId`/`programmeId` in monospace (`seed-production-card.tsx:76-99`, `:197-199`). The prompt asks for ids to live only in a disclosure.
- Only isolation has a guided action. Signing, filing documents, cleanout and refuge have no curated entries; they appear only if the generic specialist list happens to expose them (`action-catalog.ts:2693-2717`).
- The "Sell lot" prefill sends only `lot_id` (`seed-production-card.tsx:179`); the contract id must be found by the player, and the contract/lot pickers are populated from generic records (`entity-options.ts:415-442`, `:466-476`).
- There is no conformance badge and no deciding gate, so "why did this lot not earn the premium?" has no single answer on screen.
- There is no guided lesson, no bin-sweep/cleanout progress visual and no conforming-versus-failed comparison; the tutorial track is the generic objective list (`tutorial.ts:106-172`).

## Proposed UX

- **Specialty contract card** (Market > Specialty): programme name, buyer, premium per bushel, a capped-premium chip with the cap value, delivery window, committed/settled quantity and a conformance badge. One summary sentence at the top: "IP corn · 120 bu committed · 2 of 4 gates met".
- **Gate checklist** (one layer down, in the card or a drawer): one row per engine gate - Cleanout, Isolation, Off-type, Refuge (plus SKU/audit when the programme requires them). Each row shows the requirement ("50 m isolation", "4 h cleanout", "2% off-type", "20% refuge"), the player's current value with unit, a check/cross icon plus word, the evidence attached and a "Fix" button. A missing value reads "missing", never green.
- **Conformance badge**: Conforming (all gates met), At risk (a gate is missing evidence) or Failed (a gate is over tolerance), always followed by the deciding gate name.
- **Settlement preview** in the settle dialog: base value, premium earned up to the cap, "capped" note when the raw premium exceeds it, failed-lot discount when a gate is red, fees and net, with a cash-before to cash-after line. The premium row is hidden and replaced by "No premium: isolation not met" when any gate is red.
- **Settlement receipt** as the final stage of the same dialog: gate verdicts in contract order (from `identityGates`), premium earned versus capped, discount, fees, net and one lesson sentence ("Off-type 3.4% over the 2% tolerance set this price"). It ends with "Do another lot".
- **Actions** on each gate row: log cleanout from a machine/bin picker with hours, record isolation with a bounded metre field, draw a sample from a lot picker, confirm refuge within the allowed range. Signing lives on the contract card with the premium and cap beside the button.
- Primary flow: notice the offer with premium and cap → sign → work the four gates with evidence → watch the badge move to Conforming → settle → read the receipt's deciding gate.

## Data and server needs

- Project signed specialty contracts (id, programme, premium, cap, delivery window, committed/settled quantity, documents) into a dedicated specialty slice; today only seed-programme tickets are projected (`observation.ts:2962-3004`).
- Publish `MAX_IP_PREMIUM_CENTS_PER_BU` (`market-sale-paths.ts:723`) and the failed-lot discount (`specialty-contracts.ts:327-345`) in the contract view so the UI can show the cap without re-deriving it.
- Publish `specialtyIdentityGates` verdicts (`specialty-contracts.ts:1173-1263`) per contract/lot alongside the raw identity values, so the UI never re-derives a pass/fail.
- Render the gate object the settle result already returns (`markets-specialty.ts:1627-1633`) as typed receipt rows instead of dropping it in `flattenDetails` (`settlement-preview.ts:143-164`).
- Expose cleanout evidence status as typed rows: hours logged, hours required, state met/short/no_evidence (`specialty-contracts.ts:261-285`).
- Curate `sign_specialty_contract`, `file_specialty_document`, `record_isolation` and the refuge path with entity pickers (`action-catalog.ts:778-785` is the only specialty entry today).
- Show a cash-before/cash-after pair from the settle result, or state in the receipt that the engine does not publish it (no tool emits `cashBeforeCents` today).
- Add the IP contract and lot to journal/inbox entry links; `TurnContext.records` already carries the records the Market desk reads.

## Accessibility

- Gate state uses an icon plus the words "met", "short" and "missing"; never colour alone.
- Every number carries its unit: hours, metres, percent, cents per bushel; the summary sentence is announced before the list.
- Keyboard path: Market > Specialty contract > gate row > evidence control > Fix > Settle; Escape closes a gate dialog with a discard guard and returns focus to the row that opened it.
- At 360 px the gate rows stack with requirement and current value wrapping under the gate name; no horizontal scroll and every chip and Fix button is at least 44 px.
- Reduced motion disables the bin-sweep and the sample bar slide; the numbers are still shown.
- Axe-clean contract card and settle dialog, with each gate control's accessible name matching its visible label.

## Player mental model and learnability

- **Prerequisites:** the player has a stored lot, can read a contract card and knows a premium exists.
- **Likely misconception:** signing the contract earns the premium. In fact every gate needs evidence and one red gate downgrades or discounts the lot.
- **First success:** sign an IP contract, log enough cleanout hours for one machine, see that gate turn green, and settle one lot with the premium itemized on the receipt.
- **Teaching order:** terms and cap, the four gates, evidence, the sample and tolerance, the settlement preview, the receipt's gate story.
- **Safe practice:** a guided lesson after the first stored lot, gate rows with Fix buttons, and a side-by-side conforming versus failed settlement before the first real delivery.

## Usability risks

- **Empty cleanout log read as met** - prevention: a 0/0 log renders "missing evidence", never green (the engine already classifies it `no_evidence`, `specialty-contracts.ts:261-277`); recovery: "Log more cleanout" opens the machine list.
- **Missing the premium cap** - prevention: the cap is shown at signing and the preview clamps the premium with a "capped" note; recovery: the receipt explains the unearned extra.
- **Delivering with a red gate and expecting premium** - prevention: no premium row is ever rendered beside a red gate; recovery: the receipt names the deciding gate and the discount.
- **Off-type 3.4% against a 2% tolerance read as a detail** - prevention: the sample row shows the measured share beside the tolerance; recovery: "Blend down and resample" or "Sell as commodity".
- **Fix disabled with no visible reason** - prevention: a row that cannot be fixed before the window says why on the row (for example no machine is free for cleanout); recovery: the row links to the machine list or offers another channel.
- **Estimate dressed as settled** - prevention: the preview is marked "(estimate)" until the elevator's sample is final; only the receipt shows the settled cents per bushel. Today the ticket already carries an "estimate" badge (`seed-production-card.tsx:200`) but the premium is still printed beside a breach.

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
