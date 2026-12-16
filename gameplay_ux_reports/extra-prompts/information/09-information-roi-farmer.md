# Information-ROI farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/09-information-roi-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Info desk already prices subscriptions and advisor terms, and each information purchase leaves an inbox entry that can carry the NAV after the call, but there is no information shop for sensors, scouting or trials, no way to tag a decision with the purchase that informed it, and no season ledger that reads spend against a settled delta or a baseline run.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/09-information-roi-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 177 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The value estimate is visibly descriptive and cannot spend money | gap holds | gap: there is no Info shop and no value-estimate strip, so no estimate is separated from a purchase control [assertion: Error: expect(locator).toBeVisible() failed] |
| Every purchase has a receipt with its price and output | gap holds | gap: information purchases have no receipt card carrying both the price and the output summary; IR-04 shows the value readout prices only existing trials, not a new trial design [assertion: Error: expect(locator).toBeVisible() failed] |
| At least one purchase can be traced to a decision and a settled outcome | gap holds | gap: no purchase is linked to a decision or to a settled delta - advice reads carry no "used in" line; the engine does have one real chain (paid scouting writes the spray-gate record) but IR-01 shows the free scout_field walk satisfies the same gate and IR-02 shows the trial decision has no consumer [assertion: Error: expect(locator).toBeVisible() failed] |
| When no return can be computed, the ledger says so instead of inventing one | gap holds | gap: there is no season ledger for information spend, so there is no "ROI not computed" state in this desk (the Integrity desk has a separate advisory ledger) [assertion: Error: expect(locator).toBeVisible() failed] |
| No purchase id, tool name or raw JSON appears in the shop, receipt or ledger; items… | gap holds | gap: the information records list prints raw record ids in monospace and there is no shop, receipt or ledger to read items by name and output [assertion: Error: expect(locator).toBeVisible() failed] |
| The value estimate is visually and semantically separate from the Buy control and… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--001fa-rol-and-cannot-spend-money-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--001fa-rol-and-cannot-spend-money-/error-context.md) |
| The price is unit-labelled and the deal (price, cash after, expected output) is… | gap holds | gap: no information purchase dialog shows price, cash after and expected output, and no receipt repeats a settled price [assertion: Error: expect(locator).toBeVisible() failed] |
| The decision trail shows purchase -> decision -> settled delta, and each link opens its… | gap holds | gap: there is no decision trail linking a purchase to a decision and a settled delta - the advice read shows only its estimate [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the shop and ledger have no horizontal overflow, targets are 44 px, and axe… | gap holds | gap: Farm office buttons are 26-32 px tall, below the 44 px target, and no Info shop or ledger dialog exists [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The value estimate is visually and semantically separate from the Buy control and…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') resolved to 2 elements:.

<!-- test-run-evidence:end -->

## What the prompt asks for

- An Info shop where each purchase shows its price and the kind of decision it can inform.
- A value estimate that is clearly descriptive and cannot spend money.
- A chain from purchase to result to decision to settlement.
- A season ledger that can be read against a baseline run of the same seed.
- The economics taught honestly: some information pays, some does not.
- An honest "return not computed" state instead of a zero or a dash.
- A purchase receipt with price, day, output summary and a "used in" line.
- A decision trail on the field card whose links are clickable.
- Empty and unavailable states, preview before commitment, receipt after.
- Manual brief forms for the information tools and an AI-cockpit brief showing each purchase, its output, the decision it touched and the settled delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Info shop with price and "what it can inform" | partial | partial | no | Subscription shelf and advisor table show price, lag and coverage (`info-desk.tsx:1549-1787`); sensor, scouting and trial prices appear only inside a tool result (`info-value.ts:173-208`) |
| Descriptive value estimate kept apart from buying | no | no | no | `get_value_of_information` is an ordinary specialist action (`info-value.ts:77-213`); its result lands in the inbox like any read, with no "advice only" strip |
| Buy with a cost preview | partial | partial | no | The Review step prints `describeChoice` text only (`action-dialog.tsx:451-455`; `action-catalog.ts:2752-2790`); observe tools cannot dry-run (`registry.ts:234-246`); the shelf's Subscribe pre-fills the plan id (`info-desk.tsx:1590-1613`) |
| Purchase receipt | partial | partial | no | Inbox entries can carry details, raw, NAV after and entity refs (`protocol.ts:3223-3245`); the journal renders tool, done/refused, NAV, text and links (`journal-panel.tsx:368-483`) |
| Decision trail | no | no | no | No tagging exists; the only trace panel reads a run transcript in RunDetail (`decision-trace-panel.tsx:163-238`; `RunDetail.tsx:580`) |
| Season ledger spend vs outcome | partial | partial | partial | Integrity Money tab prints a trial balance and newest postings (`integrity-desk.tsx:457-601`); Finance shows NAV buckets (`finance-desk.tsx:1298-1316`); neither groups by purchase |
| Baseline comparison | no | no | partial | Compare shows NAV/cash by day and a `sameSeed` flag (`CompareScreen.tsx:105-205`; `protocol.ts:659-685`) |
| Honest "not computed" | no | no | no | No surface has the concept; the tool only says "descriptive" (`info-value.ts:84-85`) |
| Filter the ledger | no | no | no | No filter by spend, outcome or not-computed exists |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- `buy_sensor` (`info-economy.ts:274-425`), `scout_field_visit` (`:627-786`) and `run_strip_trial` (`:864-1056`) are not in the action catalog; they appear only through the specialist fallback (`action-catalog.ts:2656-2688`) with schema-derived inputs, so `sensorId` is a typed string and the player never sees the sensor catalogue as cards.
- The Info desk lists installed sensors (`info-desk.tsx:1424-1499`) and a coverage matrix (`:1505-1548`), but no purchase card, no install hours and no "what this can inform" line; the only price for hardware lives in a tool payload (`info-sensors.ts:34-95`).
- The value estimate is not separated from the purchase: `get_value_of_information` returns the whole portfolio including `pricing` (`info-value.ts:134-209`), but nothing renders it as structured advice, and the only spending path is the same generic dialog.
- A purchase has no receipt card. The inbox entry carries `details`, `raw`, `navCents` and `entityRefs` (`protocol.ts:3223-3245`), but nothing says what was bought for what price with which output, and there is no "used in" line to fill.
- There is no decision tag anywhere: the plan tray queues calls only, and the decision trace is a transcript grouping available in the AI cockpit (`decision-trace-panel.tsx:163-238`).
- Information spend is not itemised: `professional_fees` is a real ledger account (`ledger.ts:115`), yet the Money tab shows raw account ids and postings (`integrity-desk.tsx:476-580`) with no purchase grouping, and the Finance desk shows only NAV buckets.
- No baseline run exists for players; the only baseline in the product is an operator validity claim (`baseline-evidence.ts:2-36`). Compare can align two runs by day but has no stance on which is the reference (`CompareScreen.tsx:105-205`).
- There is no "ROI not computed" state; a missing return would currently read as an absent row, which risks being read as zero or break-even.

## Proposed UX

- **Info shop** as one section of the Info desk (not a new desk): four purchase cards - sensor, subscription, scouting visit, strip trial - each with a price tag, an owner-hours chip, an output thumbnail and a "can inform: planting / spraying / selling / pricing" line. A separate advice strip sits below, labelled "Advice only - does not buy anything", carrying the value-of-information summary and no Buy control.
- **Purchase dialog**: item, price, cash after purchase, expected output labelled expected, and the decisions it can inform; Review then Buy. The advice strip is visibly outside this block.
- **Purchase receipt** in the inbox: item and field, price paid, day, output summary, and a "Used in" line that fills as decisions are tagged; a "Tag a decision" button opens a field picker plus a recent-decision select (spray, fertilise, plant, sell).
- **Decision trail** on the field card and the receipt: "scout note -> sprayed field 2 -> yield delta", each link opening its record; a link can be removed.
- **Season ledger** in the Info desk: a table with Purchase, Spend, Decisions touched, Settled delta, Verdict; a Baseline column only when a same-seed baseline run exists; otherwise the row prints "ROI not computed" in words and explains why.
- **Primary flow:** browse the shop -> read the advice strip -> buy -> open the receipt -> tag the decision it informed -> read the ledger at season end.
- **Empty state:** "No information purchased this season. The shop opens after the first cash day." **Unavailable state:** "The game cannot compute a return for this purchase. The receipt and the decision trail are still shown."

## Data and server needs

- Project a pricing catalogue for sensors, scouting and trials into `desks.information` (`observe.ts:2902-3002` already carries `availableSubscriptions` and `adviceSources`); `SENSOR_CATALOG` (`info-sensors.ts:34-95`) and `SUBSCRIPTION_CATALOG` (`info-subscriptions.ts:32-85`) are the authorities.
- Expose the `get_value_of_information` summary (`info-value.ts:134-209`) as a typed slice instead of inbox text.
- Add a purchase-to-decision link store (or a journal entry kind) and aggregate it in the ledger view by purchase id; the engine already posts fees to named accounts (`consultation.ts:522-541`, `info-economy.ts:392-397`).
- Provide a same-seed baseline grouping; `loadCompareSide` already reads the run seed (`routes/runs.ts:303-349`), so the grouping is a projection, not new engine data.
- Settled delta comes from engine settlement; the UI must not compute its own return.

## Accessibility

- The ledger is a real table with row and column headers and a caption, readable by a screen reader.
- Spend and outcome share one currency format; a missing return is the words "not computed", never a dash.
- The decision trail is a list of links, not a drawn diagram only.
- Reduced motion: the trail does not animate; links appear in order.
- After tagging a decision, focus returns to the receipt.
- "ROI" is explained once as "what you got back for what you spent", with a glossary entry beside the existing information terms (`glossary.ts:924-955`).
- At 360 px the shop cards and the ledger stack (the ledger becomes definition rows per purchase) with no horizontal overflow; Buy and Tag are 44 px targets; axe reports no serious or critical violations with the buy dialog open.

## Player mental model and learnability

- **Prerequisites:** information costs money, and a decision can be better or worse informed.
- **Likely misconception:** "Better information always pays for itself." The ledger can show a purchase that changed nothing, and that is a lesson, not a bug.
- **First success:** buying one scout and tagging the decision it informed.
- **Teaching order:** what is for sale -> what it costs -> what it returned -> which decision it touched -> what the season settled.
- **Safe practice:** Practice mode with a fixed budget and a baseline run already loaded (`PlayScreen.tsx:398-405`).

## Usability risks

- **A descriptive estimate is mistaken for a purchase or a promise** - prevention: it sits in a separate strip labelled advice only; recovery: the Buy button is the only spending action.
- **A purchase looks free because the cost is buried** - prevention: the price is on the card and in the dialog; recovery: the ledger itemises every spend.
- **The trail takes credit for unrelated outcomes** - prevention: only player-tagged links count, and the ledger separates touched decisions from settled delta; recovery: a link can be removed.
- **Trust risk: a computed ROI looks more certain than it is** - prevention: the ledger shows the sample and the baseline, or says not computed; recovery: the receipt opens the raw numbers.
- **A missing return is read as zero or break-even** - prevention: the ledger prints "not computed" in words, never $0 or a dash; recovery: the receipt opens the raw numbers.

## Emotional experience and pacing

- **Before:** the gambler's caution of spending on something intangible.
- **During:** the detective work of connecting a note to a decision.
- **After:** satisfaction when the chain closes, and a useful shrug when it does not.
- **Peak and ending:** the peak is a cheap scout that changes a big decision; the ending is a ledger that reads like a season of good and bad bets. Remove the feeling that information spending is a black box.

## Juice and feedback moments

- **Receipt arrives** (level 1): a paper slip lands in the inbox with the price stamp; reduced motion: it appears; sound: none.
- **Decision tagged** (level 2): one link in the trail snaps into place; reduced motion: link appears; sound: a soft click, opt-in.
- **Season ledger closes** (level 3): the final column settles with a quiet stamp; reduced motion: static; sound: a short closing chord, opt-in.

## Open questions

- Should the baseline comparison be a separate run the player starts, or a saved reference?
- Do students tag decisions themselves, or should the game infer the link?
- Is a season-level ROI enough, or does each purchase need its own verdict?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The value estimate is visibly descriptive and cannot spend money.
- [ ] Every purchase has a receipt with its price and output.
- [ ] At least one purchase can be traced to a decision and a settled outcome.
- [ ] When no return can be computed, the ledger says so instead of inventing one.
- [ ] No purchase id, tool name or raw JSON appears in the shop, receipt or ledger; items read by name and output.
- [ ] The price is unit-labelled and the deal (price, cash after, expected output) is previewed before commitment; the receipt repeats the settled price.
- [ ] The decision trail shows purchase -> decision -> settled delta, and each link opens its record.
- [ ] At 360 px the shop and ledger have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Prices, purchase tools, scouting output, trial estimates and settlement are engine-owned (`info-value.ts`, `info-economy.ts`, `marketing-plan.ts`); the UI displays them and never invents a return.
- Whether a purchase changes a real decision is an engine-path question; the UI can only show the trail the player and the engine actually produced.
- A purchase-to-decision link store and a ledger aggregation are server projections.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
