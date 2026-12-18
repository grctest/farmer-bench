# Mineral mixes and species safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-11-mineral-mix-species-safety.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — read-only safety, no prevention at the trough.** The Animals desk publishes a detailed `Mineral safety` section: copper band, dose in mg/head, toxic threshold (or `not modelled`), margin, mineral on hand, daily need, cattle-mineral copper mg/kg, deficiency flags, a species badge, a `Copper-sensitive` badge, a withdrawal `Clock` with days remaining and an end day, and a `Sale blocked` / `Sale gate open` badge (`src/_astro/src/components/game/animals-desk.tsx:806-950`; `src/_astro/src/game/herd-plan.ts:1319-1447`). A dedicated `Assess copper risk` action reads the band before a dose and consumes no lot (`src/_astro/src/game/action-catalog.ts:533-538`), and treatments are warned to start a withdrawal (`src/_astro/src/game/action-fields.ts:1184-1186`). But there is **no trough dialog that checks species before feeding**: `manage_livestock` has only head/housing inputs (`action-fields.ts:846-856`), so a cattle-mineral-for-sheep mismatch cannot be refused at the point of choice, there is no reasoned override, no `Use sheep mineral` primary recovery and no reconstructed withdrawal/sale-block flow. The section also prints a raw `recommendedProductId` and raw `gate.code` (`animals-desk.tsx:860-870`, `:930-937`).

## What the prompt asks for

- Present the two minerals with species badges and copper content in plain language.
- Refuse the dangerous pairing by default: cattle mineral for sheep is a mismatch, not a silent feed.
- If an override exists, make it explicit with copper toxicity risk and withdrawal consequence before confirmation.
- Make toxicity visible: copper level, herd health and a 28-day withdrawal countdown that blocks sales.
- Offer a clear recovery path - the sheep-correct mineral - without charging the toxicity twice.
- Guided Farm: `Minerals` card in the feed barn; species badges; `Copper warning` dialog at the trough; withdrawal badge on the sheep group; `Sale blocked` in the sale dialog.
- Manual: `More tools` -> `Livestock` -> `Buy feed` / `Feed herd`; mineral selector with species scope; health panel.
- AI cockpit: a herd-health trace with the mineral chosen, species check and withdrawal created.
- Amount as a bounded unit-labelled stepper defaulted at the label dose; group and product pickers showing species, head count and copper content; override behind a typed reason.
- Mineral cards; trough dialog with `Safe for sheep` / `Not for sheep - copper`; full-width copper warning; herd health gauge with symptoms; sale block with end date; recovery card; history.
- Before-feed species match/dose/health/withdrawal; on-feed expense and lot; after-mismatch toxicity alert and countdown; on-recovery no second charge; warnings; in-dialog receipt.
- Tutorials, later layers (mineral plans, vet visit, `Safe feeding` badge), failures, crew/automation and AI reasoning.
- Accessibility: text species badge, focus trapped on safe choice, days plus date, reduced motion, keyboard table, 360 px stacking and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mineral products with species badge | partial | partial | no | Species badge from `herd.species` / `speciesId` (`animals-desk.tsx:883-900`); Shop feed category lists products, no species scope (`shop-dialog.tsx:260-270`) |
| Copper content in plain language | yes | partial | no | `Cattle mineral copper N mg/kg`, dose/threshold/margin mg/head (`animals-desk.tsx:820-858`) |
| Species mismatch refused at feed | no | no | no | `manage_livestock` has no product/species input (`action-fields.ts:846-856`); no trough dialog component |
| `Assess copper risk` before dosing | yes | yes | no | Dedicated non-consuming action (`action-catalog.ts:533-538`) |
| Override behind typed reason | no | no | no | No override input exists in the feed form (`action-fields.ts:846-856`) |
| Copper toxicity / health visible | yes | partial | partial | `Copper band`, toxic threshold, margin, deficiency flags (`animals-desk.tsx:809-880`; `herd-plan.ts:1319-1447`) |
| Withdrawal countdown | yes | partial | partial | `Clock kind="withdrawal"` with `daysRemaining` and `untilDay` (`animals-desk.tsx:910-928`; `game-ui.tsx:752`) |
| Sale blocked on the sale dialog | partial | partial | no | `Sale blocked` / `Sale gate open` badge on herd card (`animals-desk.tsx:930-937`); `withdrawalBlocked` in view model (`view-model.ts:270-297`); farm board `Withdrawal hold` (`farm-board.tsx:202`) |
| Recovery with sheep-correct mineral | no | no | no | `Use instead` row prints a raw `recommendedProductId` (`animals-desk.tsx:860-870`) but no one-click recovery action |
| No second toxicity charge | no | no | no | No recovery tool represented in the feed form (`action-catalog.ts:392-400`) |
| Health gauge with symptoms | partial | partial | no | Copper band word and tone, no symptom gauge (`animals-desk.tsx:809-818`) |
| Unmeasured copper shown as `not measured` | partial | partial | no | `toxicMgPerHead === null` reads `not modelled` (`animals-desk.tsx:826-833`); no explicit `not measured` for a missing test |
| Buy mineral | partial | yes | no | Generic `order_input` (`action-fields.ts:501-515`); Shop feed category (`shop-dialog.tsx:260-270`) |
| No ids / codes on surfaces | no | partial | no | `recommendedProductId` and `gate.code` printed raw (`animals-desk.tsx:860-870`, `:930-937`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`) |

## Gaps

- **No prevention at the trough.** The dangerous pairing is observable on the health card *after* the fact, but `manage_livestock` has no product selector and no species check (`action-fields.ts:846-856`; `action-catalog.ts:392-400`), so the default refusal the prompt centres on cannot occur.
- **No override with a typed reason.** Nothing in the current form records a reason or a secondary confirm (`action-fields.ts:846-856`).
- **No recovery action.** `Use instead` is a text row with a raw product id (`animals-desk.tsx:860-870`); there is no `Feed sheep mineral` confirmation that resolves the deficiency without a second toxicity charge.
- **Raw ids and codes.** `recommendedProductId` and `gate.code` are printed directly (`animals-desk.tsx:860-870`, `:930-937`); species badge relies on `titleCase(speciesId)` (`:891-893`).
- **Unmeasured copper is ambiguous.** `toxicMgPerHead === null` reads `not modelled` (`animals-desk.tsx:826-833`) rather than `not measured` with a test action.
- **Sale gate is on a different surface from the sale dialog.** The badge is on the herd card (`:930-937`); the sale dialog itself is not wired to show the block and end date, though `view-model.ts:270-297` carries `withdrawalBlocked`.
- **AI trace has no species check.** No herd-health trace with product choice and species gate is published to the cockpit.

## Proposed UX

- **`Minerals` card in the feed barn (Guided Farm):** list cattle and sheep mineral by name with a text species badge, copper mg/kg and price; `Feed` opens a trough dialog, and `Assess copper risk` (`action-catalog.ts:533-538`) is the read-only first step.
- **Trough dialog (one shell, `action-dialog.tsx:115`):** group picker by name/species/head count, product picker by name/species/copper (`entity-options.ts:193-197`), a bounded amount stepper with a unit chip defaulted at the label dose, and a safety block that reads `Safe for sheep` or `Not for sheep - copper` with the dose against the published limit (`herd-plan.ts:1322-1328`). Focus is trapped on the safe choice; Escape returns to the trough (`action-dialog.tsx:76`, `:264`, `:284`).
- **Copper warning (level 1, as text):** full-width `role="alert"` panel stating `Cattle mineral can poison sheep. Sheep need very little copper.` with the limit and dose, `Use sheep mineral` as the primary action, and any override behind a secondary confirm with a typed reason. If the engine has no override rule, omit it and say so under **Core dependencies**.
- **Herd health card:** keep the copper band word, dose/threshold/margin and deficiency flags (`animals-desk.tsx:809-880`), add symptom text where the engine publishes it, and render `not measured` with a test action when a level is absent rather than a safe-looking gauge.
- **Withdrawal and sale block:** reuse `Clock` (`game-ui.tsx:752`) with days and `until Day N`; surface the sale block in both the herd card and the sale dialog from `view-model.ts:270-297`, with a plain-language reason instead of `gate.code`.
- **Recovery card:** `Feed sheep mineral to correct the deficiency` as a confirmed action that consumes one lot, continues the existing countdown and posts no second toxicity charge; show an `existing withdrawal` line so the countdown is not read as restarted.
- **Receipt:** group, product name, dose, copper against the limit and any withdrawal day via `ReceiptStage` (`action-dialog.tsx:1043`), with `Feed another group` beside `Done`.
- **Modes:** Guided Farm gets the trough dialog and copper warning; Manual gets `More tools` -> `Livestock` -> `Buy feed` / `Feed herd` with species-scoped schema forms (`schema-form.tsx`); AI cockpit gets a herd-health trace with product, species check and withdrawal (`decision-trace-panel.tsx`).

## Data and server needs

- Publish a species scope and copper content on each mineral product (`shop-dialog.tsx:236-255` currently has name/category/unit/price/stock only).
- Publish a feed-time species verdict (safe / mismatch with copper limit) in the action preview, and refuse by default (`src/_elysia/app/src/sessions/tools.ts` availability/reason).
- Publish whether an override is permitted and what evidence it requires; if none, the UI must not invent a vet stamp.
- Publish a `not measured` state distinct from `not modelled` for an untested copper level (`animals-desk.tsx:826-833`).
- Publish a recovery action that resolves the deficiency without a second charge, and keep the existing withdrawal countdown (`herd-plan.ts:1331-1338`).
- Surface `withdrawalBlocked` / `withdrawalTicksRemaining` (`view-model.ts:270-297`) in the sale dialog, and replace product ids with names (`animals-desk.tsx:860-870`).
- Only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`), so herd health and mineral lots are safe to show.

## Accessibility

- Species is a text badge (`Cattle` / `Sheep`), never a colour; copper is a number with a unit and a word (`animals-desk.tsx:809-858`).
- The warning dialog traps focus on the safe choice and restores focus to the trough (`hooks/use-focus-trap.ts`; `action-dialog.tsx:76`).
- Withdrawal is days remaining plus an end date (`animals-desk.tsx:910-919`).
- Reduced motion keeps the copper gauge static (`hooks/use-reduced-motion.ts`).
- The mineral table has `<th scope>` headers and readable prices (`components/ui/table.tsx`).
- At 360 px trough dialog, warning and recovery card stack in one column; safe-choice and override buttons keep 44 px targets.
- Axe clean with the copper warning open (`role="alert"`); the species badge is text in the product's accessible name and `Use sheep mineral` matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows different species have different needs and that a sale needs healthy animals (`glossary.ts:174-179`).
- **Likely misconception:** minerals are generic - a bucket is a bucket. The species badge and copper line must be on every card, and the trough dialog must check the group before feeding.
- **First success:** feed sheep mineral to a sheep group and see `Safe for sheep` with the dose and no withdrawal.
- **Teaching order:** read the species badge, feed the right mineral, meet a copper warning, handle a withdrawal before selling.
- **Safe practice:** `Assess copper risk` is read-only and consumes no lot (`action-catalog.ts:533-538`), so the safety block can be studied with no stake.

## Usability risks

- **Feeding cattle mineral to sheep** - prevention: refuse by default and make the safe choice primary; recovery: `Choose sheep mineral` resolves the deficiency without a second toxicity charge.
- **Trying to sell during withdrawal** - prevention: sale dialog shows the block and end date (`view-model.ts:270-297`); recovery: herd card and block both show days remaining so another group can be chosen.
- **Feeding more copper to an already toxic group** - prevention: health card shows copper high and warns `do not feed more` (`animals-desk.tsx:809-818`); recovery: recovery card offers sheep mineral and continues the countdown.
- **Override one tap from the dangerous feed** - prevention: mismatch refuses by default; override sits behind a secondary confirm with a reason field; recovery: cancelling returns to the safe feed with the group untouched.
- **Unmeasured copper shown as fine** - prevention: `not measured` and a test request, never a safe mid-gauge; recovery: after the test the gauge fills with a sourced value.

## Emotional experience and pacing

- **Before:** a near-miss - the wrong bucket in hand.
- **During:** a firm, explained stop, then a careful recovery.
- **After:** relief that the herd is safe, or an honest consequence with a path back.
- **Peak and ending:** the copper warning dialog is the peak; the sale unblocking at the end of the withdrawal is the ending.
- **Feeling to remove:** the panic of discovering toxicity only at the sale.

## Juice and feedback moments

- **Copper warning** (level 1): a full-width panel states the risk with the safe action first; reduced motion: same; sound: none.
- **Withdrawal countdown** (level 1): days and an end date on the herd card and sale dialog (`game-ui.tsx:752`); reduced motion: same; sound: none.
- **Recovery fed** (level 2): the deficiency gauge moves toward normal while the existing withdrawal keeps running; reduced motion: instant gauge; sound: none.

## Open questions

- Should the override exist at all, and if it does, what evidence should it require?
- Is a 28-day withdrawal teachable in days, or does a calendar view (`game-ui.tsx:1016`) make it stick?
- Does the copper gauge need symptom text, or is the word plus the limit enough (`animals-desk.tsx:809-818`)?

## Acceptance criteria

- [ ] A student can explain why sheep cannot have cattle mineral.
- [ ] The species mismatch is refused or warned before any feed is consumed.
- [ ] Toxicity produces a visible health effect and a withdrawal that blocks sales (`animals-desk.tsx:910-937`).
- [ ] The withdrawal countdown is visible on both the herd and the sale dialog.
- [ ] The sheep mineral recovers the deficiency without a second toxicity charge.
- [ ] Rejections are specific and non-destructive.
- [ ] No raw tool name, JSON, product or group id appears; products and groups are named with species and copper content.
- [ ] The dose is bounded, unit-labelled and defaulted, and an untested level reads `not measured`, never zero.
- [ ] The trough dialog shows species match, copper against the limit, health effect and withdrawal days before feeding, and ends in a receipt (`action-dialog.tsx:1043`).
- [ ] The mismatch refuses by default with the safe choice primary and any override behind a reasoned confirm.
- [ ] At 360 px the warning dialog has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- Copper composition, toxicity model, withdrawal days and sale gate are engine-owned (`herd-plan.ts:1319-1447`).
- Whether an override is allowed, and what it requires, is an engine rule; the UI must not invent a vet stamp the engine does not check.
- Mineral SKU composition and species scope are catalog data.
- Whether a recovery tool exists that avoids a second charge is a tool/catalog decision; the UI cannot promise it silently (`action-catalog.ts:392-400`).
