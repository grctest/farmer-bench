# Produce holding and grade decay - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/74-produce-holding-grade-decay-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported as a holding decision — only a static lot passport and a futures-based sale card exist. The Storage desk shows current grade, `clampCondition`, `elapsedHoldingDays / holdingWindowDays` and a safe moisture band (`src/_astro/src/game/lot-quality.ts:444-449,490-499,592-602`; `src/_astro/src/components/game/storage-desk.tsx:264,536-540`), and the market desk offers a "Store or sell?" card built on futures quotes (`src/_astro/src/components/game/market-desk.tsx:522-617`). But there is no projected grade, no decay profile, no clamp temperature/humidity control, no hold-versus-grade-drop comparison and no holding-loss line on the sale ticket (`sale-estimate.ts:36-144`), and the recap explicitly refuses counterfactuals (`src/_astro/src/game/season-recap.ts:795-801`). The engine publishes `clampCondition`, `grade` and `storageLossPct` but no projected grade or decay curve, so the central "sell now versus hold" trade cannot be shown honestly.

## What the prompt asks for

- A lot card with holding hours, clamp condition, current grade and a projected grade carrying a confidence note.
- A decay curve sourced from the crop's catalog profile, not a caller label, with a sell-now point and a target point marked.
- Nightly grade writes that persist to the lot, so the morning number is the number the player acts on.
- Clamp temperature and humidity controls bounded to the safe band, showing the loss multiplier against a standard store.
- A sell-now versus hold-to-target comparison with expected price and grade-drop risk, both labelled estimates.
- A sale ticket repeating grade, quantity, price per unit, deductions and the holding-loss line, with `Sell another lot` before Done.
- Outlets that reject the grade listed disabled with `does not take grade C today`, not silently hidden.
- An honest `projection unavailable for this crop` state instead of a flat decay line.
- A season recap showing a clamp counterfactual where one was actually run.
- Empty state, keyboard/360 px/axe-clean access, tabular units and no raw lot or outlet ids.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot card: holding hours, clamp, grade, projected grade | partial | partial | no | `src/_astro/src/game/lot-quality.ts:444-449,490-499`; `src/_astro/src/components/game/storage-desk.tsx:264,536-540`; no projected grade field |
| Decay profile source / projection | no | no | no | No `projectedGrade` or `decayProfile` field exists in either tree; the lot band mirrors a catalog profile (`lot-quality.ts:592-602`) |
| Night grade write posted | partial | no | no | Grade and risk flags on the lot (`storage-desk.tsx:297-306`); no Night grade line in `day-recap-dialog.tsx:26-71` |
| Clamp temp/humidity controls + multiplier | partial | no | no | Safe-band constants (`lot-quality.ts:597-602,989-1029`); only a `protect_clamp` enum (`action-fields.ts:195`), no inputs or multiplier |
| Hold vs sell with price + grade-drop risk | partial | no | no | Futures carry only (`market-desk.tsx:522-617`), labelled `Implied from engine quotes, not a promise` (`591-609`); no grade risk |
| Sale ticket grade/price/deductions/holding-loss | partial | yes | no | `sale-estimate.ts:45-121` reconciles grade, standing, moisture and dockage but no holding-loss line; `grain-sale-wizard.tsx:123-171` |
| Unavailable projection state | partial | no | no | Generic "threshold unavailable" (`storage-desk.tsx:305`) and "not reported" (`season-recap.tsx:36`) but no crop-specific projection state |
| Outlets rejecting grade listed disabled | no | no | no | `grain-sale-wizard.tsx:67-68` filters to available channels only, hiding rejected ones |
| Clamp counterfactual in recap | no | no | no | No produce enterprise (`season-recap.ts:804-817`); no counterfactual (`795-801`) |
| Empty state | yes | n/a | n/a | `storage-desk.tsx:174,650-653,896-899`; no dedicated produce empty state |
| Bounded, unit-labelled inputs / picker | partial | yes | no | `action-fields.ts:71,755-763`; `grain-sale-wizard.tsx:219-239` bounds bu by the lot |
| Picker over id | no | no | no | Raw lot/counterparty ids (`grain-sale-wizard.tsx:120,129,199,281`), remedy `manage_storage action:dry_batch` (`sale-estimate.ts:264` via `sale-gate-banner.tsx:86,118`) |

## Gaps

- **The passport has no future.** `StorageLotPassport` (`lot-quality.ts:378-406`) carries grade, clamp condition and holding days but no `holdingHours`, `projectedGrade` or `decayProfile`; the card (`storage-desk.tsx:167-226`) therefore cannot show where the grade is going.
- **The clamp is not adjustable in the UI.** Safe-band constants exist (`lot-quality.ts:592-602,989-1029`) and `protect_clamp` is an enum (`action-fields.ts:195`), but there is no temperature/humidity stepper and no loss multiplier displayed relative to a standard store.
- **Hold versus sell is a futures quote, not a decay comparison.** `market-desk.tsx:522-617` shows carrying costs against futures with an honest "not a promise" note (`591-609`), but no grade-drop risk or next-drop day is drawn.
- **The sale ticket omits holding loss.** `estimateSale` (`sale-estimate.ts:36-144`) reconciles grade, standing, moisture, dockage and haircut but never a holding-loss line, so a decayed grade is priced without naming why.
- **Unavailable outlets are hidden.** `grain-sale-wizard.tsx:67-68` filters to `available` channels, so a buyer that rejects the grade disappears instead of staying visible with a reason.
- **No Night grade post.** `nightCloseView` (`observation.ts:5223-5312`) and the day recap have no per-lot grade write; the player cannot tie the morning grade to a night.
- **No recap row.** The recap has no produce/storage enterprise (`season-recap.ts:804-817`) and declares no counterfactual (`795-801`).
- **Raw leaks.** Lot and counterparty ids (`grain-sale-wizard.tsx:120,129,199,281`), a raw remedy code (`sale-estimate.ts:264` via `sale-gate-banner.tsx:86,118`) and raw snake_case keys in previews (`src/_elysia/app/src/sessions/preview-details.ts:31-56`).

## Proposed UX

- **Lot card** on the Produce desk: crop, quantity, a grade chip with word and icon, holding hours `72 h`, clamp condition word, current grade and a projected grade with a confidence note — `Projected: A by tomorrow (estimate, low confidence)`. The projection is visually distinct from the current grade and never drawn as a flat line when unavailable.
- **Decay strip**: a simple downward line of grade over the next days with the sell-now point and the target point marked in text, plus a table equivalent reachable by Tab for screen readers.
- **Clamp card**: temperature and humidity steppers bounded to the safe band (`°C`, `%`), current condition word, and the loss multiplier relative to a standard store (`×0.6 holding loss`), with a warning when the clamp drifts warm.
- **Comparison panel** in the shared `step | preview | receipt` shell (`action-dialog.tsx:115,474-506`): sell now at the current grade beside hold N days to a target, with estimated price and the grade-drop risk stated in words. Hold days are bounded by the projection horizon and default to the next grade-drop day.
- **Sale ticket**: lot, outlet, grade at sale, quantity, price per unit, deductions, holding-loss line and net, with `Sell another lot` before Done. Outlets that reject the grade stay listed, disabled, with `does not take grade C today`; accepting outlets are enabled and the list updates as the grade changes.
- **Night line** in the journal: `Carrots held 3 days in a warm clamp lost grade A → B overnight (holding loss 4%).` with a link to the lot and the clamp condition at the time.
- **Season recap** row showing a clamp counterfactual only where the engine ran one; otherwise `Not published` in the same slot (`season-recap.ts:795-801`).
- **Per-mode:** Guided Farm gets the lot card, decay strip, clamp card, comparison and receipt; Manual keeps the schema form with the same bounds and a read-only holding readout; the AI cockpit lists the profile, holding loss, clamp condition, calls made and price delta as sober rows.

## Data and server needs

- Project `holdingHours`, a `projectedGrade` with confidence, and a bounded decay profile derived from the crop catalog into `STORAGE_LOT_KEYS` / the observation (`observation.ts:505-541`, `protocol.ts:1550-1592`); none exist today.
- Publish clamp temperature, humidity and a loss multiplier relative to a standard store, with the safe band and the source of the profile (`observation.ts:1062-1073` has `clampDays`/`clampHoldDays`; `1256` has `clampLossKg`).
- Add a per-lot Night grade write with the cause and the condition at the time to `nightCloseView` (`observation.ts:5223-5312`) and the day recap (`day-recap-dialog.tsx:26-71`).
- Add a holding-loss line to `estimateSale` (`sale-estimate.ts:36-144`) from the same engine constants as settlement, and publish each outlet's accepted grades so rejected ones can be listed disabled.
- Add a produce/storage enterprise row to the recap (`season-recap.ts:804-817`) that reconciles holding loss against clamp spend, keeping the no-counterfactual rule.
- Replace raw ids and remedy codes with `toolLabel` and pickers (`src/_astro/src/game/tool-labels.ts:51-67`) in the sale wizard and banner.
- Privacy: lot and outlet data are farm economics; no operator keys or model prompts on the desk.

## Accessibility

- Keyboard path: Produce desk → lot card → Compare or Sell → Review → Confirm, with Escape closing the dialog and focus returning to the lot card; the decay strip has a table equivalent reachable by Tab.
- Grade is a word plus chip, never colour alone; the strip's sell-now and target points are labelled in text and the accessible name includes the grade word.
- Hours, °C, %, quantity and money use tabular figures with units; the comparison's estimates carry an `estimate` label.
- Reduced motion: the projection updates without redrawing; existing rules suppress `fb-rise`/`fb-stamp` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for clamp, holding loss and grade via the glossary (`src/_astro/src/game/glossary.ts`).
- At 360 px the lot card, decay strip and comparison panel stack in one column with no horizontal overflow; the grade chip and sell/hold buttons are 44 px targets.
- Axe serious/critical clean with the comparison dialog open; accessible names match visible content and colour is never the only carrier of the grade.

## Player mental model and learnability

- **Prerequisites:** produce spoils, cold and humid slows it, and a lower grade sells for less.
- **Likely misconception:** "Holding always earns a better price." Time can cost more grade than the price gain — the comparison shows both.
- **First success:** protecting a premium grade with a good clamp and seeing the projection hold overnight.
- **Teaching order:** grade → holding hours → projection → clamp → sale → counterfactual (only if run).
- **Safe practice:** practice mode with a forgiving crop and a short hold; loss is bounded and the sale shows the grade.

## Usability risks

- **The projection is read as certain** — prevention: label it an estimate with a confidence note; recovery: the ticket reconciles the settled grade.
- **A grade drop looks like a bug** — prevention: the decay strip and Night line show the cause; recovery: the lot history keeps the overnight entries.
- **The clamp is set and forgotten** — prevention: the condition word and a drift warning stay on the card; recovery: the adjust action remains beside it.
- **Trust risk: a sale price that does not match the grade shown** — prevention: the ticket repeats the grade and its holding-loss line; recovery: the outlet comparison shows what each buyer would pay at that grade.
- **An outlet is hidden rather than shown unavailable** — prevention: rejected outlets stay listed, disabled, with `does not take grade C today`; recovery: the list updates with the grade and the ticket reconciles.
- **A missing projection is read as no decay** — prevention: `projection unavailable for this crop`, not a flat line; recovery: the card keeps holding hours and clamp condition readable.

## Emotional experience and pacing

- **Before:** satisfaction of a full store and a clock that is now visible.
- **During:** gentle tension as the grade projection slips and the clamp is tuned, on a calm level-1 decision surface.
- **After:** a good sale or a resigned one, with the loss named rather than hidden.
- **Peak and ending:** the peak is the sell-or-hold decision; the ending is the season storage recap. Remove the feeling that holding is free.

## Juice and feedback moments

- **Grade holds overnight** (level 2): the lot chip stays bright with a `held` mark; reduced motion: static mark; sound: none.
- **Clamp set cooler** (level 2): the condition dial settles and the multiplier drops; reduced motion: final value; sound: a soft cooler hum, opt-in.
- **Premium lot sells** (level 3): the ticket posts with the premium line and the cash lands; reduced motion: final ticket; sound: a warm register tone, opt-in.
- **Grade drop posts** (level 2): the chip steps down with the cause line in text, no alarm; reduced motion: final chip; sound: none.

## Open questions

- Should the player see the exact decay curve or only the next few grade-drop days?
- Is the clamp a single store or per-lot, and how is that stated on the card?
- How much price uncertainty should the comparison show when futures quotes are not promises?
- If the engine publishes no projected grade, can an honest `estimate` still be shown from the catalog profile without implying engine authority?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The lot card shows holding hours, clamp condition, current grade and a projected grade with confidence.
- [ ] The decay profile comes from the crop catalog, not a caller label, where the engine publishes it.
- [ ] Night grade writes persist to the lot and are posted in the journal with the cause.
- [ ] A cool, humid clamp visibly reduces the loss multiplier.
- [ ] The decayed grade settles at the lower price through every outlet and the ticket names the holding loss.
- [ ] A clamp counterfactual appears only where the engine ran one; otherwise `Not published` is shown.
- [ ] No raw tool name, JSON or lot id appears; lots and outlets are pickers showing crop, grade and accepted grades.
- [ ] Clamp temperature/humidity are bounded, unit-labelled and defaulted; hold days are bounded by the horizon.
- [ ] The comparison shows sell-now against hold-to-target with grade-drop risk before Confirm; the receipt repeats grade and net.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is serious/critical clean with the comparison dialog open.
- [ ] A test names the behaviour: a cooler clamp lowers the loss multiplier, the Night write persists the grade, and the decayed grade prices lower at every outlet.

## Core dependencies (out of scope)

- Decay profiles, holding loss and the clamp multiplier are engine quality models; the UI displays them and never recomputes them from a caller label.
- Night cadence and settlement are engine scheduling and market rules; weather-driven holding temperature comes from engine weather.
- No projected grade or decay profile is published today; publishing one is engine/server work, and until then the card keeps an honest `unavailable` state.
- Where the engine publishes no counterfactual, the recap shows only the actual season and labels any comparison `Not published`.
