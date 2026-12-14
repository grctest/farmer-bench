# Information-ROI farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/09-information-roi-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Info tab surfaces the information portfolio (sensors, subscriptions, advice, trials, forecasts) and quick actions, and the engine publishes descriptive pricing through `get_value_of_information`, but there is no Info shop, purchase receipt, decision trail, season ledger or baseline comparison, so a purchase's return is never visible.

## What the prompt asks for

- Each information purchase shows its price and the kind of decision it can inform.
- A value estimate is clearly descriptive and cannot spend money.
- A purchase traces to a result, the result to a decision, and the decision to a settlement.
- The season ledger can be read against a baseline run of the same seed.
- The ledger teaches that some information is worth it and some is not.
- If a return cannot be computed, the receipts are shown and the return is stated as not computed.
- An Info shop with purchase cards; a separate "advice only" estimate strip.
- A purchase receipt in the inbox with price, day, output and a filling "used in" line.
- A decision trail on the field card: scout note -> sprayed field -> yield delta, each link clickable.
- A two-column season ledger: spend and settled outcome, with a baseline column only when one exists.
- Empty and unavailable states, cost/shortfall warnings, duplicate-purchase warnings, and no hidden price or output.
- Worker attribution on scouting and trial receipts; no automation may buy or tag without confirmation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop with price and "what it informs" | partial | partial | no | Info tab quick actions are filtered but show no price (`info-desk.tsx:270-281`); `ShopDialog` has no information tab (`shop-dialog.tsx:8-14`) |
| Descriptive value estimate | no | partial | no | The engine returns portfolio and pricing data (`info-value.ts:78-218`); no frontend file references `get_value_of_information` |
| Buy with cost preview | partial | partial | partial | Generic schema dialog; `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial` exist in the registry (`info-economy.ts:274,453,595,832`) |
| Receipt in inbox with output | partial | partial | no | Inbox lists tool results (`journal-panel.tsx:281-345`); no receipt card and no "used in" line |
| Tag a decision to a purchase | no | no | no | No tagging verb anywhere; `decision-trace.ts:166-241` groups calls by domain only |
| Season ledger (spend vs outcome) | no | no | no | No ledger component; the finance desk handles finance records, not information spend (`finance-desk.tsx:158-170,469`) |
| Baseline comparison | no | no | partial | `CompareScreen.tsx:43-118` compares two run refs by NAV/cash series; no information-spend baseline |
| Honest "ROI not computed" | no | no | no | No surface has this state |
| Duplicate-purchase warning | no | no | no | Nothing checks the week's earlier purchases |
| Worker named on receipt | no | no | no | Scouting records carry no worker line in the Info tab |
| Suggestion is skippable and priced | no | no | no | `suggestions.ts:97` builds farm suggestions with no information-purchase card |

Legend: yes = the surface fully supports it; partial = some support or only in one mode; no = absent. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- There is no Info shop. `info-desk.tsx:270-281` renders up to 14 filtered quick-action buttons; prices live only inside the generic form after the button is pressed.
- `info-desk.tsx:474-478` tells the player to "Buy one from the Shop" for sensors, but `shop-dialog.tsx:8-14` sells seeds, inputs, animals, equipment and people - the cross-reference leads to a dead end.
- `get_value_of_information` (`info-value.ts:78-218`) is a ready-made descriptive estimate with per-item prices and enabling tools, and no component calls it.
- No receipt exists: inbox entries are text and raw detail (`journal-panel.tsx:281-345`), with no price stamp, output summary or "used in" list.
- The decision trail is a transcript grouping (`decision-trace-panel.tsx:163-238`), not a purchase -> decision -> settlement chain; nothing records that a decision was made *because of* a purchase.
- There is no season ledger, and therefore no baseline column, no ROI verdict and no "not computed" state.
- No worker attribution appears beside a scouting visit, even though the engine records owner hours (`info-state.ts:78-90`).

## Proposed UX

- **Info shop** in More Tools > Info: four cards (field scout, soil probe/sensor, market subscription, strip trial), each with a price tag, an output thumbnail, a one-line "can inform: spray, fertilise, plant, sell" list and an availability state. Beside the cards, a separate dashed strip headed "Value estimate - advice only, does not buy anything" renders the `get_value_of_information` summary read-only, with no button.
- **Buy dialog** (generic action form, themed): price, cash after purchase, output that will arrive, and a short "what this can inform" line; the confirm button is the only spending control.
- **Purchase receipt** in the inbox: "Field scout - $60 - day 22 - 2 fields read", a precision/error-band line, and a "Used in" list that fills as decisions are tagged.
- **Decision trail** on the field card: a small horizontal chain of links, "Scout note (day 22) -> Sprayed field 2 (day 23) -> Margin +$410 (settled day 31)", each link opening the corresponding record; a "because of this?" button on a recent field action offers the nearest matching receipt, and a tag can be removed.
- **Season ledger** in the journal: a real table with columns Purchase, Day, Price, Output, Decisions touched, Settled delta, and a Baseline delta column only when a same-seed baseline run is loaded; a footer verdict reads either "Information returned $X over $Y spent across N decisions" or "ROI not computed - no baseline run for this seed. Receipts and decision links are still shown."
- **Primary flow:** browse the shop -> read the advice-only estimate -> buy with a cost preview -> open the receipt -> tag the decision it informed -> read the ledger at season end.
- **Empty state:** "No information purchased this season. The shop opens after the first cash day." **Unavailable state:** "The game cannot compute a return for this purchase. The receipt and the decision trail are still shown."

## Data and server needs

- Include the `get_value_of_information` payload in `desks.information` or expose it as a bounded read so the shop can price cards without opening a form (`info-value.ts:78-218`).
- Publish purchase receipts as records with `priceCents`, `outputSummary`, `workerId` and `usedIn` ids; scouting history (`info-state.ts:78-90`) already carries cost and owner hours.
- Add a decision-tag field to journal or work-order records (`becauseOfReceiptId`) that the ledger can count.
- A baseline reference needs a run id or saved reference plus same-seed confirmation; `CompareView.sameSeed` (`protocol.ts:355-360`) is the existing honesty pattern to reuse.
- The ROI aggregate itself (spend, touched decisions, settled delta) is an engine or server projection; the UI must display "not computed" when it is absent.

## Accessibility

- The ledger is a real `<table>` with `<caption>`, row headers per purchase and column headers for spend and outcome.
- "Not computed" is written in words, never a dash or an empty cell; every money value uses the same currency format and unit.
- The decision trail is an ordered list of links with text, not a drawn diagram only; reduced motion shows links in order with no connecting animation.
- The shop and ledger are keyboard navigable; focus returns to the receipt after a tag or untag.
- "ROI" is explained once in the glossary as "what you got back for what you spent".

## Player mental model and learnability

- **Prerequisites:** information costs money, and a decision can be better or worse informed; a scout note is an estimate, not a settled truth.
- **Likely misconception:** "Better information always pays for itself." The ledger must be able to show a purchase that changed nothing and frame it as a lesson, not a bug.
- **First success:** buy one cheap scout, read the receipt, tag the spray it informed.
- **Teaching order:** what is for sale -> what it costs -> what it returned -> which decision it touched -> what the season settled.
- **Safe practice:** Manual mode's practice checkbox (`PlayScreen.tsx:400`) with a fixed budget; Guided Farm has no practice path, so a preloaded baseline is a proposed addition.

## Usability risks

- **A descriptive estimate is mistaken for a purchase** - prevention: it sits in a separate "advice only" strip with no spend control; recovery: the buy button remains the only spending action.
- **A purchase looks free because the cost is buried in the form** - prevention: price on the card and in the dialog; recovery: the ledger itemises every spend.
- **The trail takes credit for unrelated outcomes** - prevention: only player-tagged links count, and the ledger separates decisions touched from settled delta; recovery: a link can be removed.
- **Trust risk: a computed ROI looks more certain than it is** - prevention: show the sample count and the baseline, or say "not computed"; recovery: the receipt opens the raw numbers.

## Emotional experience and pacing

- **Before:** the gambler's caution of spending on something intangible.
- **During:** detective work - matching a note to a decision and a number.
- **After:** satisfaction when the chain closes, and a useful shrug when it does not.
- **Peak and ending:** the peak is a cheap scout that changes a big decision; the ending is a ledger that reads like a season of good and bad bets. Remove the feeling that information spending is a black box.

## Juice and feedback moments

- **Receipt arrives** (level 1): a paper slip settles into the inbox with a price stamp; reduced motion: it appears; sound: none.
- **Decision tagged** (level 2): one link in the trail snaps into place; reduced motion: the link appears; sound: a soft click, opt-in.
- **Season ledger closes** (level 3): the final column settles with a quiet stamp; reduced motion: static values; sound: a short closing chord, opt-in.

## Open questions

- Should the baseline be a saved reference run the player picks, or a second run started from the ledger?
- Do students tag decisions themselves, or should the game propose the link and ask for confirmation?
- Is a season-level ROI enough, or does each purchase need its own verdict to teach the economics?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The value estimate is visibly descriptive and cannot spend money.
- [ ] Every purchase has a receipt with its price, day and output.
- [ ] At least one purchase can be traced to a decision and a settled outcome.
- [ ] When no return can be computed, the ledger says so instead of inventing one.

## Core dependencies (out of scope)

- Prices, purchase tools, scouting output, trial estimates and settlement are engine-owned (`info-economy.ts`); the UI displays them and never invents a return.
- Whether a purchase changes a real decision is an engine-path question; the UI can only show the trail the player and engine actually produced.
- The ROI aggregate and baseline comparison need an engine or server projection; until it exists the UI shows receipts and "not computed".
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - There is no Info shop. `info-desk.tsx:270-281` renders up to 14 filtered quick-action buttons; prices live only inside the generic form after the button is pressed.
  - `info-desk.tsx:474-478` tells the player to "Buy one from the Shop" for sensors, but `shop-dialog.tsx:8-14` sells seeds, inputs, animals, equipment and people - the cross-reference leads to a dead end.
  - `get_value_of_information` (`info-value.ts:78-218`) is a ready-made descriptive estimate with per-item prices and enabling tools, and no component calls it.
  - No receipt exists: inbox entries are text and raw detail (`journal-panel.tsx:281-345`), with no price stamp, output summary or "used in" list.
  - The decision trail is a transcript grouping (`decision-trace-panel.tsx:163-238`), not a purchase -> decision -> settlement chain; nothing records that a decision was made *because of* a purchase.
  - There is no season ledger, and therefore no baseline column, no ROI verdict and no "not computed" state.
  - No worker attribution appears beside a scouting visit, even though the engine records owner hours (`info-state.ts:78-90`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
