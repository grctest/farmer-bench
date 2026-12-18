# Apple orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/18-apple-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk lists blocks, draws wrap-around prune and thin windows with a today marker, shows bearing state, crop load against the engine target, chill when the row carries it, frost warnings, fruit lots and prune/thin/harvest shortcuts, but the training-system comparison, horizon note before establishment, biennial strip from real yield history, load meter, structure resale, lien on the lot, owner hours beside care and in-dialog care receipts are still missing, and the horizon and care stamps the server now projects are never rendered.

## Since the last report

> Static reading only this pass: no tests, build or type-check were run (compute constraint), so each classification cites the current tree rather than a fresh run.

- **Partly fixed - block card: bearing, age, load vs target, prune/thin stamps.** The block hub still shows bearing, age and a crop-load text line with the engine target (`perennial-plan.ts:207-215,260-297`, `perennial-desk.tsx:594-614`). The server now also projects `lastPruneYearIndex`, `lastThinYearIndex`, `cropLoadPct`, `targetCropLoadPct`, `horizonYears` and `bearsWithinHorizon` (`observe-alerts.ts:3908-3927`), but the desk never reads the stamps or horizon; care chips appear only in the Selected block panel (`perennial-desk.tsx:237-239,372-380`), not on the hub card.
- **Remains - wrap prune window and thin window on a timeline.** `WorkWindowStrip` still draws both windows with a today marker (`work-window-strip.tsx:43-70`), but it is a non-focusable `role="img"` with a static caption, so the wrap-around prune window cannot be stepped from the keyboard.
- **Remains - training-system comparison at establishment.** `establish_perennial_block` declares `trainingSystem` as a plain string (`src/farmbench/tools/registry/perennial-blocks.ts:148-199`), the factors are validated engine-side (`210-218`) and listed by `get_perennial_profiles` (`596-601`), yet `action-fields.ts` has no entry for it (no `trainingSystem` option anywhere in the frontend), so the form is a blind text field.
- **Partly fixed - horizon note before the cost.** The block view now computes `horizonYears`/`bearsWithinHorizon` (`perennial-blocks.ts:1541-1544,1556-1557`) and the field projection carries them (`observe-alerts.ts:3913-3914,3922-3927`), and a payback alert is merged into views (`observe-views.ts:5049-5050`), but no `_astro` surface reads them; the only horizon sentence on the block surface is still the disabled Harvest title (`perennial-desk.tsx:627-633`).
- **Remains - biennial strip from yield history.** `yieldHistory` is still engine state (`perennial-blocks.ts:451,677-690`) that the block view does not publish; the records walker drops id-less history entries (`records.ts:245-306`) and the desk's Vintage timeline reads unrelated year records (`perennial-plan.ts:402-428`, `perennial-desk.tsx:401-449`), so the 0.18 swing reads as bad luck.
- **Remains - crop-load meter with direction.** Load is still a text line plus an over-target warning (`perennial-plan.ts:269-297`); there is no meter or arrow showing the overload term's direction.
- **Remains - chill hours against 900 and frost/disease display.** The apple profile carries `chillHours: 900` (`perennial-blocks.ts:116`) and `blockPlan` can render chill (`perennial-plan.ts:217-258`), but the projection omits it (`observe-alerts.ts:3908-3927`); `perennialBlockView` also publishes `standHealthPct` and `diseasePressurePct` (`perennial-blocks.ts:1535-1536,1573-1577`) that the projection forwards neither, and no `_astro` file reads them.
- **Remains - fruit lot with lien state.** The Fruit lots panel shows id, grade, product, quantity and value only (`perennial-desk.tsx:494-528`); the lien is only discoverable from the engine refusal (`perennial-blocks.ts:1182-1185`) or the Finance desk.
- **Remains - structure resale / NAV.** There is no structure panel and no Remove button on the block hub (`perennial-desk.tsx:530-640`); salvage is only inside `get_perennial_status` (`src/farmbench/tools/registry/perennial-blocks.ts:638-641,679`) and `remove_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:508-550`).
- **Remains - prune/thin/harvest actions.** Buttons exist (`perennial-desk.tsx:624-634`) but the Harvest button resolves to the first `/harvest/` action (`551-553`), which can be the annual `harvest_field` rather than `harvest_perennial_block`; a disabled care button states its reason only in `title` (`560-580`).
- **Remains - owner hours before a care action.** `PERENNIAL_OWNER_HOURS` is `{ establish: 4, prune: 2, thin: 2, harvest: 3, remove: 2 }` (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`) and the People desk shows the day's owner-hour budget (`people-desk.tsx:735-736,766,773`), but no care button shows hours left.
- **Remains - overdue severity past 30 late days.** The engine raises severity after 30 late days (`perennial-blocks.ts:1695`) and the alert carries the window and next open day (`1691-1700`), but the desk badge only prints days to close or late (`perennial-desk.tsx:461-478`) with no severity step.
- **Remains - receipt with stamp and factor.** Prune/thin return only `{ fieldId, costCents }` (`perennial-blocks.ts:643`), so the generic receipt (`action-dialog.tsx:1043-1133`, filtered at `settlement-preview.ts:37-50,63-65`) can show the cost but not the posted stamp or the factor change.
- **Remains - refusal/lien gate named on the lot.** The engine returns `SALE_REQUIRES_LIEN_RELEASE` (`perennial-blocks.ts:1182-1185`) and the code has plain-language text (`language.ts:132-134`), but nothing on the lot card names the holder or the lien before the call.
- **Remains - the sell lot argument mismatch.** The handler accepts `lotId` or `lot_id` (`perennial-blocks.ts:433`), but the published schema has only `lot_id` with `additionalProperties: false` (`docs/reference/tools/field-work-19.json:105-168`), reproducing the `Unknown argument lotId` failure from the last run.
- **Newly found - the payback alert has no home, and the lot card prints raw identity.** `perennialPaybackAlerts` is computed with the horizon sentence and merged into the view at `observe-views.ts:5049-5050` (`observe-alerts.ts:1112-1143`), but no dashboard surface reads it; meanwhile the lot card shows the `FRUIT-…` id and raw `productId` (`perennial-desk.tsx:502,508`) although the prompt keeps lot ids in a title or drawer.

## What the prompt asks for

- A block ledger: acres, training system, age, crop load against 65%, prune and thin stamps, up to four yield records, structure resale, cash, NAV.
- Named failure paths: no dormant prune, no summer thin, load past 65%, bloom frost, an unpicked bearing year, a liened or relabelled lot, a block removed too early.
- Visible first change: the stamp, the load, a yield record, the fruit lot, structure condition, a ledger line - a notice alone is not a change.
- Accrual made legible: the x0.85 unpruned penalty, the overload term, the 0.18 biennial swing, the age term, all inside the 0.6-1.2 clamp.
- Outward reach: NAV structure, owner hours, other blocks, the `FRUIT-<fieldId>-<year>` lot, the lien holder, the next crop on the field.
- Carryover: care stamps, history capped at four, age, resale, an unharvested year.
- Early warning: overdue prune or thin with block id, expected window, next open day, a severity step after 30 late days, the enabling tool.
- Honest repair: prune, thin, harvest, sell, repair or remove once, bounded, never a free reset to full grade.
- The gate: refused grades refused, liens block sales, disposal costs money; each line posted once.
- Establish controls: training systems as named options with effects, acres bounded and defaulted, the horizon note shown before the cost is confirmed.
- Prune and thin bounded to their windows with the wrap in one control and the expected load or harvest factor visible before confirm.
- In-dialog receipts after prune, thin and harvest with the posted stamp and factor.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Block card: bearing, age, load vs target, prune/thin stamps | partial | partial | no | `blockPlan` `perennial-plan.ts:184-400`; projection `observe-alerts.ts:3908-3927`; hub `perennial-desk.tsx:530-640` |
| Wrap prune window and thin window on a timeline | yes | partial | no | `windowAlerts` `perennial-plan.ts:460-514`; `WorkWindowStrip` `perennial-desk.tsx:480-487` |
| Training-system comparison at establishment | no | partial | no | `get_perennial_profiles` `src/farmbench/tools/registry/perennial-blocks.ts:555-607`; establish schema `142-237`; no frontend option |
| Horizon note before the cost | partial | partial | no | Projected `observe-alerts.ts:3913-3914`; alert `observe-alerts.ts:1112-1143`; only title `perennial-desk.tsx:627-633` |
| Biennial strip from yield history | no | partial | no | `yieldHistory` `perennial-blocks.ts:451,1497-1505`; not projected; vintage table reads records `perennial-plan.ts:402-428` |
| Crop-load meter with direction | partial | partial | no | Text line `perennial-plan.ts:269-297`; no meter |
| Chill hours against 900 | partial | partial | no | Profile `perennial-blocks.ts:116`; reader `perennial-plan.ts:217-258`; not projected `observe-alerts.ts:3908-3927` |
| Fruit lot with lien state | partial | partial | no | Lots `perennial-desk.tsx:494-528`; lien gate `perennial-blocks.ts:1182-1185` |
| Structure resale / NAV | no | partial | no | `get_perennial_status` `src/farmbench/tools/registry/perennial-blocks.ts:638-641`; remove `508-550`; no desk panel |
| Prune / thin / harvest actions | partial | yes | partial | Buttons `perennial-desk.tsx:624-634`; tools `src/farmbench/tools/registry/perennial-blocks.ts:242-420`; trace `decision-trace-panel.tsx:48-57` |
| Owner hours before a care action | partial | partial | no | `PERENNIAL_OWNER_HOURS` `src/farmbench/tools/registry/perennial-blocks.ts:31-33`; day card `people-desk.tsx:735-736` |
| Overdue severity past 30 late days | partial | no | no | Engine `perennial-blocks.ts:1695`; badge `perennial-desk.tsx:461-478` |
| Receipt with stamp and factor | partial | partial | partial | Prune data `perennial-blocks.ts:643`; receipt `action-dialog.tsx:1043-1133` |
| Refusal / lien gate named on the lot | no | partial | partial | Engine `perennial-blocks.ts:1182-1185`; language `language.ts:132-134` |

## Gaps

- Training systems are a blind text field. `establish_perennial_block` requires `trainingSystem` (`src/farmbench/tools/registry/perennial-blocks.ts:148-199`), but `action-fields.ts` has no curated options, so the open-center / vertical-shoot / pergola trade-offs are invisible at commitment; only the read-only `get_perennial_profiles` repeats them later.
- The horizon note arrives after the decision. The projection and the payback alert now carry it, but the establish step shows none of it; the only statement that the run may end before the first harvest is the disabled Harvest tooltip after a block exists (`perennial-desk.tsx:627-633`).
- The biennial strip has no data. `yieldHistory` is not published to the desk, the vintage table reads unrelated records, and an empty table cannot explain the 0.18 swing.
- The block hub's Harvest button resolves to the first `/harvest/` action, not specifically `harvest_perennial_block` (`perennial-desk.tsx:551-553`).
- Structure resale is absent from the desk, and there is no Remove button on the block card: removal, repair and the resale basis exist only in the tool index.
- The fruit-lot card shows no lien state and has no Sell button; a liened lot's refusal is only discoverable after opening `sell_perennial_fruit`, and the tool's camelCase lot argument is not in its schema.
- Crop load is a text line with a warning, not a meter; the direction of the overload term is never shown as a bar or an arrow.
- Chill hours against 900 never render because the field projection omits chill fields.
- Care dialogs carry no window state, owner hours left or expected factor change; the prune day is a free day number and the thin target is a free percentage.
- Frost injury and disease pressure are projected by `perennialBlockView` but dropped by the field projection and displayed nowhere.
- The pruned/thinned stamps and the horizon fields are projected into the field row but rendered nowhere.

## Proposed UX

- **Entry:** Perennials desk -> Apple block card -> block sheet. The card keeps its bearing line and adds `load 72% of 65%` with a small meter, `prune due` or `pruned`, `thin due in 12 d`, and the first bearing year.
- **Block pennant:** "Juvenile - harvest in N years" or "Bearing", chill `540 of 900 h`, structure condition and resale labelled `NAV - not cash`.
- **Establish dialog:** training systems as three named cards (`open center 1.00x yield / 1.00x cost`, `vertical shoot 1.08x / 1.05x`, `pergola 1.15x / 1.18x`) with the per-acre establishment cost updating beside them, acres defaulted from the field, and the horizon note above the confirm: "This block first bears in year 4; the scored year is one crop year - it may not pay back."
- **Window ribbon:** one wrap-aware ribbon for prune day 350-70 and thin day 100-160 with a today marker, next open day, and a late band that turns amber after 30 days late, focusable and steppable by keyboard.
- **Biennial strip:** the last four yield records as bars against the running mean, an empty slot that reads "no harvest yet - juvenile" (never a zero bar), and the 0.18 penalty sentence only in the year it applies.
- **Prune / thin sheets:** bounded day inside the window, owner hours `2 h - 3 h left today`, the expected load or harvest-factor change, per-acre cost, and a receipt that stays: "pruned day 12 - factor 0.92 -> 1.00".
- **Fruit lot drawer:** grade, pounds, book value, lien chip with the holder, buyer reply, Sell and Dispose.
- **Structure panel:** condition, resale basis, "remove releases $X as cash", with the Remove confirmation.
- **Empty state:** "No apple block yet. Establish an orchard; apples bear from year four." with the Establish action.
- **Primary flow:** establish with a comparison and a horizon note -> prune in the ribbon -> thin toward 65% -> wait -> harvest -> lot -> sell or dispose.

## Data and server needs

- The field projection already carries `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`, `targetCropLoadPct`, `lastPruneYearIndex`, `lastThinYearIndex` (`observe-alerts.ts:3908-3927`); render them on the hub card and the establish/prune/thin dialogs.
- Project `yieldHistory` (bounded to four), `trainingSystem`, `chillHours`, structure resale and frost/disease pressure into the field view (`perennialBlockView` `perennial-blocks.ts:1524-1602` computes most; the projection forwards a subset).
- Publish the care windows and next open day per block in `TurnContext`, or keep the existing alert rows and add the severity field.
- Add `trainingSystem` options to the establish form through `action-fields.ts`, sourced from `TRAINING_SYSTEM_FACTORS` rather than a frontend constant.
- Surface `PERENNIAL_OWNER_HOURS` (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`) beside each care action and the remaining owner-hour budget from the People desk slice.
- Project the fruit lot's lien state from `lienSaleGuard` inputs (`perennial-blocks.ts:1182-1185`) so the drawer can name the holder, and expose `lot_id` (or accept `lotId`) in the published sell schema.
- Keep growth, biennial, age and quality factors, care windows and buyer grades engine truth; the UI never recomputes NAV.

## Accessibility

- Keyboard path: field list -> apple card -> care action -> confirm; Escape closes each dialog and focus returns to the block card.
- The wrap-around prune window is drawn as one ribbon and announced as "open day 350 through day 70"; it must also be operable, not just announced.
- Crop load is a percent with the 65% target in text; pounds, dollars and hours are tabular.
- Overdue and juvenile states carry an icon plus words, never colour alone.
- Reduced motion: the biennial strip jumps to final bars; no flashing on a frost warning.
- At 360 px the ribbon collapses to a text range plus today marker with no horizontal overflow; stamp, load meter and Remove stay 44 px targets, and axe is clean in the establish dialog.

## Player mental model and learnability

- **Prerequisites:** fruit trees take years to bear; pruning and thinning shape future fruit; a block is an asset with resale value.
- **Likely misconception:** "an orchard should fruit every year at the same level." The biennial strip shows the 0.18 swing and why a heavy year predicts a lighter one.
- **First success:** the first dormant prune inside the wrap window, with load settled at 65%.
- **Teaching order:** establish -> window ribbon -> prune -> thin -> load -> biennial swing -> bearing year -> lot -> lien -> removal.
- **Safe practice:** practice block; the horizon note is always visible and removal is previewed.

## Usability risks

- **The wrap-around prune window is missed** - prevention: the ribbon shows both ends and the next open day; recovery: a late prune with the penalty named.
- **A load above 65% reads as more fruit** - prevention: the meter shows the overload direction; recovery: thinning brings it down with the grade effect shown.
- **The biennial swing reads as bad luck** - prevention: the strip names last year's crop as the input; recovery: thin and care show next year's factor.
- **Structure resale is read as cash** - prevention: it is labelled NAV, not cash; recovery: the removal ticket shows the resale basis.
- **A care action is disabled with an invisible reason** - prevention: Prune and Thin keep their place with "needs 2 owner hours - 1 left" or "opens day 350" under them; recovery: the message names the next open day or the cap.
- **Trust risk: the harvest estimate is dressed as settled** - prevention: the pre-harvest grade and pounds are marked "(estimate)" until the lot exists; recovery: the lot drawer shows the settled grade and pounds.

## Emotional experience and pacing

- **Before:** long-horizon hope, with the wait made explicit.
- **During:** rhythmic seasonal care - the quiet craft of the prune and the thin.
- **After:** quiet pride in a well-kept block; a small ache after a missed window.
- **Peak and ending:** the first bearing harvest is the peak; removing or selling the block is the ending. Remove the feeling that the wait was wasted.

## Juice and feedback moments

- **First prune in the wrap window** (level 1): the ribbon marker slides and the stamp lands; reduced motion: static stamp; sound: none.
- **Biennial swing warning** (level 2): the strip shows last year's heavy crop predicting a lighter one; reduced motion: static strip; sound: one low note, opt-in.
- **First bearing harvest** (level 3): the fruit lot drawer opens with its grade and the history gains a record; reduced motion: static drawer; sound: a warm low chime, opt-in.
- **Block removed** (level 2): the structure releases to NAV at its resale basis; reduced motion: static ticket; sound: quiet, no fanfare.

## Open questions

- Should a juvenile block be removable, or is that a trap worth preventing?
- Should the biennial penalty be visible before harvest, or only in the record afterward?
- How many years should a player keep a block before keeping it feels like a mistake?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The four-year bearing wait and the run horizon are stated before establishment.
- [ ] The wrap-around prune window is usable by keyboard and readable in words.
- [ ] A skipped prune or an overload visibly lowers the harvest factor.
- [ ] The biennial swing is explained rather than appearing as random loss.
- [ ] A refused or liened fruit lot cannot be sold, and disposal posts once.
- [ ] Care stamps, yield history, structure condition and resale survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `establish_perennial_block` and lot ids stay in a title or drawer.
- [ ] Establish shows training systems as named options with their effects, acres bounded and defaulted, and the horizon note before the cost is confirmed.
- [ ] Prune and Thin days are bounded to their windows with the wrap handled in one control; the expected load or factor change is visible before confirm.
- [ ] Prune, thin and harvest end in an in-dialog receipt with the posted stamp and factor; a disabled action states its reason in text.
- [ ] The sell schema accepts the lot argument the handler reads; a test would fail if it regressed.
- [ ] At 360 px the window ribbon is readable with no horizontal overflow, and axe is clean of serious or critical violations with the establish dialog open.

## Core dependencies (out of scope)

- Block growth, biennial strength, age and quality factors are engine calibration; the UI displays them.
- Owner-hour capacity, care windows and the bearing gate are engine truth.
- Buyer grades, lien rules and structure salvage are engine truth; the UI never recomputes NAV.
