# Milk components and SCC - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/18-milk-components-scc-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the dairy desk already shows SCC, fat, protein, tank temperature with engine marks, dump share, withdrawal and an ordered milk sale gate, but the milk check itself is absent: no component price build-up, no SCC tier or price adjustment, no cold-chain hours or spoilage share, and no milk-versus-block route; the engine's SCC price adjustment never reaches the dashboard.

## What the prompt asks for

- A legible milk check: volume, butterfat, protein, other solids, SCC tier, grade and the final price per hundredweight.
- SCC taught as a herd-health signal with a price consequence, not a random tax.
- A tangible cold chain: bulk tank temperature, hours out of range, and the spoilage share that follows.
- The daily levers: milking hygiene, cow comfort, cooling, vet calls and culling.
- The two real outlets compared: sell raw milk versus make a storable block product.
- Every deduction on the statement, and a spoiled load never silently paid at full price.
- Guided Farm: a Dairy desk card, a Bulk tank card in Holdings, a morning Milk check preview and a cold-chain alert in the journal.
- Manual: milking and tank forms, vet and herd-health actions, milk sale and block production forms, Records → Livestock → Milk.
- AI cockpit: a decision card reading components, SCC and temperature, then choosing to sell, make block, dump or call the vet.
- Sell picking buyer and volume as a bounded stepper (default the tank's contents, max what it holds) with gal and lb beside it; component and SCC lines read-only from the lab; Dump taking a reason from a select with the loss before confirm.
- Screens: bulk tank card, milk check preview build-up, SCC trend, cold-chain alert timeline, herd health card, milk-versus-block columns, buyer card, empty state.
- Feedback: the full build-up before the sale, the statement after, an immediate cold-chain alert with two options, SCC changes attributed to events, block processing costs and storage risk, and a receipt for Sell, Block and Dump.
- Progression, failure and recovery, worker/automation hooks, accessibility, and the five lens sections.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Milk check build-up (volume × base, fat, protein, solids, SCC, grade, hauling, net/cwt) | no | no | no | Only component facts are shown (`dairy-desk.tsx:178-255`); the engine's `sccPriceAdjustmentCentsPerCwt` (`dairy-operations.ts:1259`; `calibrated-livestock.ts:282`) is not in `protocol.ts`. |
| SCC tier with a price consequence | no | no | no | Raw SCC in cells/mL (`dairy-desk.tsx:209-214`); the glossary says it cuts price (`glossary.ts:232-236`) but no tier or adjustment is shown. |
| SCC trend tied to herd events | no | no | no | One number plus a mastitis count (`dairy-desk.tsx:215-220`); no chart or cause. |
| Bulk tank temperature gauge with bands | yes | yes | no | Gauge on a 0-20 °C display scale with teaching bands (`dairy-desk.tsx:154-176`; `dairy-plan.ts:4-42`) and engine marks as text (`dairy-plan.ts:49-82`). |
| Hours out of range | no | no | no | Not projected; only dump share is shown (`dairy-desk.tsx:179-182`). |
| Spoilage share from a cold-chain break | partial | partial | no | Dump share (`dairy-plan.ts:349-376`) and the cooler/warm/critical gate (`dairy-plan.ts:448-486`); no spoilage estimate. |
| Cold-chain alert with dump-versus-sell options | partial | partial | no | The gate warns or blocks (`dairy-plan.ts:448-486`); dumping is automatic at Night (`livestock-tick.ts:596-650`); no two-option card. |
| Herd-health actions with expected price effect | partial | partial | no | Dairy actions are filtered into the desk (`dairy-desk.tsx:277-299`, `dairy-desk.tsx:386-414`); culling lives in the herd plan (`herd-plan.ts:692-741`); no expected price effect. |
| Milk-versus-block comparison | no | no | no | No block production tool or comparison surface. |
| Milk sale statement with lines | partial | partial | no | An ordered sale gate (`dairy-plan.ts:398-499`; `sale-gate-banner.tsx:35-98`) and a generic action receipt (`action-dialog.tsx:883-1005`); no milk statement. |
| Dump with a reason and loss preview | no | no | no | Dumping is automatic (`livestock-tick.ts:596-650`); no dump action in the catalog. |
| Fix cooling with cost shown | partial | partial | no | `manage_dairy` cool/service actions (`animal-care.ts:1903-1908`) through a generic form; tank gauge is separate. |
| Component with no test reads "not tested", check provisional | partial | partial | no | `Not reported` rows (`dairy-desk.tsx:225-236`) and a NotPublished note (`dairy-desk.tsx:257-262`); no provisional price label. |
| Disabled Sell with a visible reason | yes | yes | no | The gate names standstill, quarantine, withdrawal, hold, cold chain and buyer test (`dairy-plan.ts:398-499`). |
| Receipt with spoilage share and net for Sell, Block, Dump | partial | partial | no | Generic receipt (`action-dialog.tsx:883-1005`); no milk-specific lines and no block or dump route. |
| Tank overflow warning before milking | no | no | no | Not on the dairy desk. |
| Buyer refusal letter with alternates and dump cost | no | no | no | No refusal-letter surface. |
| Empty state | yes | yes | n/a | `No milking herd yet...` (`dairy-desk.tsx:21-22`, `dairy-desk.tsx:349-350`). |

## Gaps

- There is no milk check: the desk stops at components and SCC and never shows pounds × base price or a net per cwt (`dairy-desk.tsx:178-255`).
- The SCC price adjustment exists in the engine (`dairy-operations.ts:1259`; `calibrated-livestock.ts:282`) but is not projected, so the player cannot connect SCC to money.
- SCC has no tier, no trend and no cause: the number sits beside a separate mastitis count (`dairy-desk.tsx:209-220`).
- The tank gauge is a display scale with teaching bands; "hours out of range" and the spoilage share are never projected (`dairy-desk.tsx:167-174`).
- The cold-chain response is split across a gate, an automatic Night dump and a dump-share fact; there is no single alert with `dump` versus `sell at a discount` and both losses (`livestock-tick.ts:596-650`).
- There is no milk sale, block production or dump action in the catalog; the only dairy tool is `manage_dairy` plus `milk_test` (`action-catalog.ts:918-925`; `animal-care.ts:1903-1908`).
- Milk fat and protein are shown with no price effect, no other solids, and no grade multiplier (`dairy-desk.tsx:225-236`).
- A missing test reads `Not reported` but the check is not marked provisional, and there is no per-line retest (`dairy-desk.tsx:257-262`).
- The tank is per herd while the comment says the bulk tank is farm-wide, so attribution is unresolved (`animals-desk.tsx:1137-1138`).
- There is no Records → Livestock → Milk; the Records dialog is an id list (`records-dialog.tsx:20-30`).
- The AI trace names `milk_test` or `manage_dairy` and an error code, never the components or the buyer outcome (`decision-trace-panel.tsx:134-147`).

## Proposed UX

- **Milk check card** in the Dairy desk, one per herd, collapsed to `Tank 6.4 °C · SCC 340k · last test day 146 · net $18.20/cwt (estimate)`. Opening shows a build-up table in statement order: Pounds | Base | Butterfat | Protein | Other solids | SCC adjustment | Grade | Hauling | Net per cwt | Net total.
- **SCC block**: value, a tier word (`Tier 2 · elevated`), the tier band as text and a small trend chart with herd events marked (`SCC rose after 3 mastitis cases on day 141`), and `Treat mastitis · $X` / `Cull · $Y` with their expected price effect.
- **Cold-chain card**: gauge, numeric temperature with a unit, `2h above the safe maximum`, the spoilage share, and two costed actions: `Dump · -$X` and `Sell at a discount · -$Y`. A cooler-down state names the repair action and cost.
- **Milk versus block**, two columns: immediate milk value against block value after processing time, fees and storage risk, each with a route button or a reason it is unavailable.
- **Receipt** after Sell, Block or Dump: the statement lines, the spoilage share (or `no spoilage`), net, and `Sell another pickup`; the cold-chain alert receipt names the hours out of range that caused the estimate.
- **Provisional state**: a component without a lab test reads `Not tested`, the check is stamped `provisional`, and a retest action sits on that line.
- **Primary flow:** Dairy desk → tank card → milk check preview → SCC cause → fix cooling or treat → cold-chain choice → Sell/Block/Dump → statement → journal entry.

## Data and server needs

- Project the milk price build-up: base price, fat/protein/other-solids adjustments, the SCC adjustment (`sccPriceAdjustmentCentsPerCwt`, `calibrated-livestock.ts:282`), the grade multiplier and hauling, onto the herd or a milk-check view.
- Publish SCC tier thresholds and the price effect per tier, so the tier is engine-owned and not a UI guess.
- Project bulk-tank hours out of range and the spoilage share, not only dump share (`dairy-plan.ts:349-376`).
- Provide Sell milk, Make block and Dump actions with a bounded volume stepper and a reason select, or explicit unavailable reasons.
- Publish block processing economics (time, fees, storage risk) if the route is offered.
- Attribute SCC changes to herd events (mastitis cases, treatments, culls) from the herd-health model.
- A per-line test state (tested day, provisional flag) on the milk record (`protocol.ts` milk view today has fat, protein and tested day only, `dairy-plan.ts:144-150`).

## Accessibility

- The temperature gauge has a numeric value and a text status; the SCC tier is words plus a number (`Tier 2, 340 thousand cells`), not a colour band alone.
- Components always show units (`%`, `lb`, `cwt`, `$/cwt`) at the same precision, and `$/cwt` is spelled out on first use.
- The milk statement is a real table with headers and a keyboard path; at 360 px it stacks into labelled rows with no horizontal overflow.
- Reduced motion disables gauge animation; the number and band remain.
- Keyboard path: tank card → Milk check → Sell → Review → receipt; Escape guards an unsaved dump reason and returns focus to the tank card.
- Controls are 44 px at 360 px, and axe is clean with the sell dialog open.

## Player mental model and learnability

- **Prerequisites:** the student milks a herd and knows milk goes to a bulk tank.
- **Likely misconception:** volume alone sets the price, or the milk is fine if it looks fine. The check preview must itemize components and SCC, and the tank card must show temperature and hours out of range.
- **First success:** read a milk check preview line by line, then fix a cooling excursion before pickup and watch the spoilage estimate drop.
- **Teaching order:** tank and pickup, the check build-up, SCC tier, cold-chain alert, then milk versus block.
- **Safe practice:** the check preview is read-only, and a dump decision shows the loss before confirmation.

## Usability risks

- **Letting the tank warm past the safe band** - prevention: the tank card shows temperature, hours out of range and the grade effect; recovery: repair or cool, or choose dump versus discounted sale with the loss itemized.
- **Reading SCC as a random tax** - prevention: the SCC trend ties tiers to herd events; recovery: treat or cull from the herd card with the expected price effect.
- **Assuming a spoiled load still pays** - prevention: the cold-chain alert posts the spoilage share immediately; recovery: the statement cannot pay full price for a spoiled load - the deduction line appears.
- **A component with no test read as zero** - prevention: the line reads `Not tested` and the check is marked provisional; recovery: a retest action sits on the line and the provisional price is labelled.
- **A disabled Sell with an invisible reason** - prevention: a load over SCC or temperature limits shows the limit and the value in text; recovery: the dialog offers the discounted-buyer and dump routes with the loss on each.

## Emotional experience and pacing

- **Before:** the morning routine - tank, cows, pickup.
- **During:** attentiveness; the cold chain is a real-world worry made legible.
- **After:** relief at a clean check, or a clear loss with a cause.
- **Peak and ending:** the milk check preview is the peak; the statement after pickup is the ending.

## Juice and feedback moments

- **Tank gauge** (level 1): temperature with the safe band and the numeric value; reduced motion: number only; sound: none.
- **Cold-chain alert** (level 2): the timeline shows the excursion and the spoilage share with two actions; reduced motion: static alert; sound: one soft alarm, opt-in.
- **Milk check settled** (level 2): the statement lines reveal in order to the net; reduced motion: full statement; sound: none.

## Open questions

- Do students connect SCC to mastitis without a named cow event?
- Is making block ever the right call in the first dairy year?
- How much tank detail is useful before it becomes a dashboard?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The milk check preview itemizes components, SCC, grade, hauling and net.
- [ ] A cold-chain break shows the spoilage estimate before the player sells or dumps.
- [ ] SCC changes show a cause and a trend, not just a number.
- [ ] Milk and block are both presented as saleable routes with their costs.
- [ ] A spoiled load cannot silently pay full price.
- [ ] The check preview and the statement show the same lines in the same order; a component with no test reads `not tested`, never 0.
- [ ] Volume and money fields are bounded, unit-labelled (°C, lb, cwt, $/cwt), and the volume defaults to the tank's actual contents.
- [ ] Sell, block and dump end in a receipt with the spoilage share (or `no spoilage`) and the net; none closes on confirm.
- [ ] At 360 px the statement stacks with no horizontal overflow, controls are 44 px, and axe is clean with the sell dialog open.
- [ ] A test names that a spoiled load cannot settle at full price.

## Core dependencies (out of scope)

- The component pricing, grade multiplier and SCC price adjustment reaching the live sale (`dairy-operations.ts:1259`; `calibrated-livestock.ts:282`).
- The spoilage share from cold-chain breaks and whether it reduces settled cash (`livestock-tick.ts:596-650`).
- Herd-health and milk-production models that set components and SCC (`livestock-tick.ts:1687-1760`).
- Block processing economics and storage.
