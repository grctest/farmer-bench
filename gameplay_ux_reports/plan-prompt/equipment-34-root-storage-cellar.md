# Root storage cellar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-34-root-storage-cellar.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - root-store build, load, climate and clamp tools exist and a root lot passport shows band advice, but the cellar has no stage, day counter, unit conversion, frost status or two-zone detail, so the cure-then-hold and beet-clamp rhythms cannot be run or learned.

## What the prompt asks for

- Make the cellar a place: build it, name it, load it, cure it, hold it, empty it.
- Teach two rhythms: potatoes cure at 13-16 °C / 90-95% RH, then hold at 4-10 °C; sugar beets clamp for 10-30 days with frost protection.
- Keep weight honest across cwt, tonnes and short tons, always labelled and convertible.
- Make gradual loss (1-12% per 30 days) visible in weight and dollars as it happens.
- Treat frost, warm spells, storms and floods as concrete hazards with recovery paths.
- Support repair, grade-based sale and resale of the structure.
- Guided Farm: cellar card, "Build root storage" chore, harvest storage choice, cure/frost inbox alerts, and the suggestion "Cure is done - cool the cellar".
- Manual: build/load/draw tools, structure detail, repair and sale.
- AI cockpit: a storage-season trace covering build, fill, cure, hold, protect, draw and sale with booked losses.
- Feedback before/during/after, warnings for every failure, grade and projected value updating with real days and conditions.
- Accessibility: keyboard unit selector and stage buttons, text band labels, conversions without leaving the screen, chart summaries, reduced motion, screen-reader stage and days remaining.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build and name a cellar | partial | partial | no | `build_root_storage` is a generic tool form (`operations.ts:527-620`); the storage desk only counts structures (`storage-desk.tsx:260-274`) and has no build card |
| Cellar card: capacity, occupancy, stage, temp, RH, days, condition, frost | partial | partial | no | Structure cards show id, name, free capacity, gauge, condition and risk badges (`storage-desk.tsx:319-361`); `StorageStructureView` has no stage, temperature, RH or frost fields (`protocol.ts:867-885`) |
| Two-zone detail for potato lots and beet clamps | no | no | no | No component; records are grouped flat by kind (`storage-desk.tsx:466-490`) |
| Cure panel: thermometer strip, bands, day counter, next step | no | partial | no | Root band text lives in `storageGuidance` (`lot-quality.ts:708-753`); `curingDays` is redacted from the lot projection (`observation.ts:292-311`) |
| Clamp panel: days against 10-30, frost forecast, protect toggle | no | partial | no | `store_root_crop` accepts clamp fields (`storage.ts:2793-2900`); `protect_clamp` is a `manage_storage` action (`storage.ts:2340-2400`); no UI shows clamp days or frost |
| Load dialog with cwt / t / short-ton converter and full refusal | partial | partial | no | Generic number input (`action-dialog.tsx:501-535`); the engine converts and refuses (`storage-logistics.ts:135-155`, `storage.ts:2953-3024`) but the client never shows conversions |
| Loss-to-date and projected value per lot | partial | no | no | Passport shows storability and storage loss % (`storage-desk.tsx:114-141`; `lot-quality.ts:354-452`), not dollars or projected value |
| Frost, warm spell, storm and flood visible with recovery | partial | partial | no | `stormDamagePct` and `floodProtected` are projected (`protocol.ts:832-833`) but the card renders neither (`storage-desk.tsx:345-358`); frost arrives only as a generic weather alert |
| Repair, grade sale and resale | partial | partial | no | `repair_infrastructure_asset` (`infrastructure.ts:274`), `sell_structure` (`structures.ts:176`), `sell_spot` (`action-catalog.ts:464-470`); no cellar verbs or resale preview |
| Journal daily loss and stage transitions | no | no | no | The journal shows tool code and message; `language.ts:21-45` has no storage-stage or loss codes |
| AI cockpit storage-season replay with booked losses | no | no | no | Decision trace groups tool calls by round only (`decision-trace.ts:166-243`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No cellar identity or stage on screen. `grainStorageView` computes structures and lots (`observe-views-slices.ts:94-220`), but the Elysia whitelist keeps only id, name, capacity, used, free, condition, storm damage, flood flag and enabling tool (`observation.ts:279-291`); the published `usedCwt`, `freeCwt` and `capacityCwt` are dropped.
- The cure/hold rhythm is text-only. `storageGuidance` prints the 4-10 °C band (`lot-quality.ts:708-753`), but the player never sees "day 4 of cure", a thermometer strip or a next-step hint because `curingDays` never leaves the server.
- Units are a server truth with no client face. Conversions are `22.046226 cwt/t` and `20 cwt/short ton` (`storage-logistics.ts:135-155`); the load form is a plain number input and never repeats the chosen unit beside the capacity.
- Clamp protection is invisible. Frost protection is an argument of `store_root_crop` (`storage.ts:2793-2900`), but clamp condition, hold days and protection state are not projected, so the frost-night decision has no surface.
- Loss is never priced. `storageLossPct` appears in the passport, but no line converts it to cwt lost or dollars, so a warm cellar cannot be connected to a smaller sale.
- Structures and lots live in two places: condition in Storage, lot quality in the passport, actions in a 14-button quick-action strip (`storage-desk.tsx:294-303`), with nothing tying a lot to its cellar stage.
- Storm and flood status is projected then not rendered (`protocol.ts:832-833` against `storage-desk.tsx:345-358`); the failed-cellar spoilage multiplier exists in the engine (`storage-logistics.ts:214-223`) but is never explained.
- The suggestion engine only knows grain-style heating (`suggestions.ts:195-224`); there is no "cure complete - cool the cellar" or "frost tonight - protect the clamp" suggestion.
- No tutorial objective beyond plant/tend/harvest/sell (`tutorial.ts:70-107`), so the cellar's first-success chain is untaught.

## Proposed UX

- **Cellar card** in the Storage desk and as a Guided Farm suggestion target: name and ID, occupancy in cwt with `(≈ t · short tons)` beneath, a stage chip (`Empty / Curing / Holding / Clamping / Failed`), temperature and RH against the band, day-in-stage counter, condition, frost-protection chip, and a status sentence ("Cure day 4 of 10-14 - 14 °C, 92% RH - on target").
- **Cellar detail** with two zones: potato lots (crop, weight, stage, grade, loss to date, projected value) and beet clamps (weight, days held against 10-30, clamp condition, frost forecast, protection toggle). Each lot row opens its passport; each zone header carries its own capacity bar.
- **Cure panel**: a thermometer strip with named bands (cure 13-16 °C, hold 4-10 °C), an RH strip (90-95%), a day counter with the prescribed window, and one next-step hint at the end ("Cure complete - cool to 4-10 °C"). Setting climate is one control pair, not a form.
- **Clamp panel**: a days-held ring against the 10-30 day window, tonight's minimum temperature from the weather card, a one-click `Protect` toggle with its cost, and a receipt line ("Frost night protected - clamp stayed above 0 °C").
- **Load dialog**: lot picker, a unit segmented control (`cwt / t / short ton`), a live conversion line, free capacity in the chosen unit, and a refusal that states "Cellar full - only 60 cwt free (≈ 2.7 t)" with Draw and Expand shortcuts.
- **Build dialog**: capacity in the three units with a live quote (cash and 4 owner hours), site and name fields, and a preview of the structure ID.
- **Loss strip** under the card: "Lost 0.8% this 30 days (about 42 cwt, $X) - warm cellar", with the cause tag and a link to climate.
- **Primary flow:** harvest roots -> storage choice -> build or pick cellar -> load with unit confirmation -> set cure -> watch the day counter -> cool to hold -> protect on frost -> draw -> sale at grade -> journal review.
- **Mode labels:** cellar actions read `Guided Farm · Human`; a linked ventilation automation reads `Hybrid`; the cockpit replay reads `AI`.

## Data and server needs

- Extend `STORAGE_LOT_KEYS` (`observation.ts:292-311`) with `curingDays`, `clampCondition`, `clampHoldDays`, `frostProtected`, `projectedValueCents` and a loss figure in cwt; extend `STORAGE_STRUCTURE_KEYS` (`observation.ts:279-291`) with `usedCwt`, `freeCwt`, `capacityCwt`, `stage` and `frostProtected`.
- Publish the cellar stage and days-in-stage from the engine's lot-day arithmetic instead of making the client infer them from dates.
- Add named preview details to `build_root_storage` (`operations.ts:527-620`), `store_root_crop` and `configure_root_store` (`storage.ts:2793-3410`) so the dialog can show capacity, quote and band consequences before commit.
- Include the failed-cellar spoilage multiplier (`storage-logistics.ts:214-223`) in the structure row so the card can explain increased loss.
- Keep scheduled deliveries and cellar alerts visible: the record collector skips `scheduled` (`records.ts:46-56`), and cellar alerts only reach the inbox today.
- Read the frost forecast from the existing `weather` view rather than adding a route; the clamp panel needs no new endpoint.
- No new route: the session observation pipeline plus the existing storage tools carry the data (`sessions/observation.ts` `buildDesks`).

## Accessibility

- Keyboard: the unit segmented control, stage buttons and protect toggle are native controls with visible focus; the thermometer strip takes arrow-key steps and always shows its text value.
- Bands use text labels ("Cure 13-16 °C") and pattern, never colour alone; the stage chip pairs icon and word.
- Units stay in the line, not a tooltip, with conversions one Tab away.
- The daily loss chart has a text summary and a table fallback.
- Reduced motion: thermometer and gauge jump to the new value and the stage chip crossfade becomes instant (`global.css` reduced-motion block).
- Screen readers receive "Curing, day 4 of 10-14, 14 °C, 92% relative humidity" from a polite live region after each climate change.

## Player mental model and learnability

- **Prerequisites:** the student knows roots are harvested by weight and that cool, humid storage slows rot.
- **Likely misconception:** a cellar is just a cold room. Potatoes need a warm, humid cure (13-16 °C) before the cool hold (4-10 °C), and beets need a clamp with frost protection; the cure panel must show both stages in order, not one band.
- **First success:** build a small cellar, load one potato lot, finish the cure, cool into the hold band and sell one graded lot.
- **Teaching order:** capacity and units -> cure versus hold -> clamp and frost -> daily loss lines -> protect and repair -> draw and sale.
- **Safe practice:** a starter cellar with a forgiving loss band holds the first lot, and practice mode lets the student run a frost night without real loss.

## Usability risks

- **Leaving potatoes in the cure band** - prevention: the day counter names the 10-14 day cure window and the next-step hint appears at its end; recovery: "Cure complete - cool to 4-10 °C" keeps climate control one click away and the lot keeps its history.
- **Mixing units on a load** - prevention: the load dialog shows cwt, t and short tons together with the chosen unit highlighted and capacity in the same unit; recovery: every weight line keeps its unit and an inline conversion.
- **Missing a frost night on a beet clamp** - prevention: the clamp panel pairs the 10-30 day window with tonight's minimum and a protect toggle; recovery: one-click protection plus a receipt that says what was saved.
- **Trust risk: reading projected value as a promise** - prevention: the value is labelled "projected from grade and N real days" and shown beside the settled sale price; recovery: the journal reconciles the projection with the actual weight and dollars.

## Emotional experience and pacing

- **Before:** custodial pride - "this pile will feed the winter market".
- **During:** a daily rhythm of small readings (temperature, humidity, day counters) that feels like checking a pantry, not filling a form.
- **After:** reward when a lot comes out firm and graded; a fair, numeric explanation when it rots.
- **Peak and ending:** the first cure-complete beat is the peak; the graded sale ticket is the ending. Remove the feeling of a silent, unaccountable loss.

## Juice and feedback moments

- **Cellar build** (level 2): the card appears with its ID and the two zones draw in; reduced motion: instant card; sound: a door latch, opt-in.
- **Cure milestone** (level 2, milestone): the stage chip moves from Curing to Holding while the hold band highlights; reduced motion: instant chip; sound: none.
- **Daily loss line** (level 0): the journal prints "Lost 0.8% this 30 days (about 42 cwt)" with no flourish; reduced motion: same; sound: none.
- **Clamp frost warning** (level 1, decision surface): a frost chip appears beside the protect toggle, static under reduced motion; sound: none.

## Open questions

- Do students understand cure versus hold after one lot, or does it need two contrasting lots?
- Are three weight units too many; which one should lead the card and which should be secondary?
- What loss band makes the cellar feel worth managing rather than merely punishing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, load, cure, hold and sell without JSON.
- [ ] cwt, t and short tons are consistent and always labelled.
- [ ] Capacity is enforced before loading, and the refusal names free capacity.
- [ ] Cure and hold bands and day counters are visible and change the outcome.
- [ ] Clamp days and frost protection are real and consequential.
- [ ] Loss per 30 days is shown in weight and dollars.
- [ ] Frost, storm and flood are observable with a recovery action.
- [ ] A failed cellar raises spoilage visibly and can be repaired.
- [ ] Grade reaches the sale price at every outlet.

## Core dependencies (out of scope)

- Cure/hold timers and stage transitions are engine lot-day arithmetic.
- Failed-structure spoilage reaching root stores is an engine rule; the UI must show the multiplier it receives, not a promised one.
- Root-store capacity, overflow signals and unit-conversion authority are engine fields; the client only presents them.
- Clamp frost damage and storm/flood math live in the engine.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - structure detail
- **Still open** (this report's own Gaps):
  - No cellar identity or stage on screen. `grainStorageView` computes structures and lots (`observe-views-slices.ts:94-220`), but the Elysia whitelist keeps only id, name, capacity, used, free, condition, storm damage, flood flag and enabling tool (`observation.ts:279-291`); the published `usedCwt`, `freeCwt` and `capacityCwt` are dropped. - still open
  - The cure/hold rhythm is text-only. `storageGuidance` prints the 4-10 °C band (`lot-quality.ts:708-753`), but the player never sees "day 4 of cure", a thermometer strip or a next-step hint because `curingDays` never leaves the server. - still open
  - Units are a server truth with no client face. Conversions are `22.046226 cwt/t` and `20 cwt/short ton` (`storage-logistics.ts:135-155`); the load form is a plain number input and never repeats the chosen unit beside the capacity. - still open
  - Clamp protection is invisible. Frost protection is an argument of `store_root_crop` (`storage.ts:2793-2900`), but clamp condition, hold days and protection state are not projected, so the frost-night decision has no surface. - still open
  - Loss is never priced. `storageLossPct` appears in the passport, but no line converts it to cwt lost or dollars, so a warm cellar cannot be connected to a smaller sale. - still open
  - Structures and lots live in two places: condition in Storage, lot quality in the passport, actions in a 14-button quick-action strip (`storage-desk.tsx:294-303`), with nothing tying a lot to its cellar stage. - still open
  - Storm and flood status is projected then not rendered (`protocol.ts:832-833` against `storage-desk.tsx:345-358`); the failed-cellar spoilage multiplier exists in the engine (`storage-logistics.ts:214-223`) but is never explained. - still open
  - The suggestion engine only knows grain-style heating (`suggestions.ts:195-224`); there is no "cure complete - cool the cellar" or "frost tonight - protect the clamp" suggestion. - still open
  - No tutorial objective beyond plant/tend/harvest/sell (`tutorial.ts:70-107`), so the cellar's first-success chain is untaught. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
