# Grain dry-down and moisture farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/31-drydown-moisture-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk already shows moisture, wet-holding hours, heating and mycotoxin risk per lot, the lot passport and settlement ticket are honest, and a dry-grain action exists; but there is no Grain desk, no dryer batch queue with accepted versus overflow bushels, no aeration action or equilibrium verdict, no field-moisture dry-down card, and the season never reconciles what wet handling cost.

## What the prompt asks for

- A Grain desk with Field, Lots, Dryer, Aeration, Risk and Sell tabs, the storage card, the weather strip and suggestion cards.
- A grain header with lots, moisture, temperature risk, the wet-holding clock, the safe-storage target and dryer status.
- A field moisture card with dry-down, days to target, shatter risk for soybeans and the forecast band.
- A lot passport with moisture, quantity, origin, grade, risk badges and days in storage.
- A dryer with the batch queue, capacity, accepted versus overflow bushels, target, fuel gauge and heat-damage warning.
- Aeration that names the outside humidity it used (or an honest unavailable state), the equilibrium moisture, the fan cost per hour and a safe-to-aerate verdict.
- A risk panel with mycotoxin index, silo heating, holding clock and bin prep or mixing state.
- A sale ticket separating gross bushels, moisture shrink, drying charge, grade and net.
- A season view reconciling fuel, shrink, dockage, spoilage and sales.
- Cut timing, a dryer estimate, and a preview before every expensive action.
- Warnings for the wet clock, rising mycotoxin, silo heating, dryer overflow, moisture above safe storage and elevator rejection.
- An in-dialog receipt for a dry batch (accepted/overflow, moisture before -> after, fuel, cost, grade change, repeat) and for a sale.
- A deal visible before commitment: capacity, accepted versus overflow, fuel and cost range, expected shrink marked estimate; aeration's verdict and fan cost.
- Night shrink posted once with a cause.
- Full keyboard path, non-colour risk states, units, chart text alternatives, reduced motion, 8th-grade copy, 360 px and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grain desk with six tabs | partial | partial | no | Storage desk `storage-desk.tsx:550-990`; Market lots `market-depth.tsx:55-220`; no tabs, dryer or aeration panel |
| Grain header: lots, moisture, temp risk, wet clock, safe target, dryer status | partial | partial | no | Badges `storage-desk.tsx:640-644`; risky-lot table `812-890`; no clock aggregate, safe target or dryer status |
| Field moisture card: dry-down, days to target, shatter risk, forecast band | partial | partial | no | Handling profile carries `drydownPctPerDay` and bands `crop-plan.ts:633-742`; harvest readiness `crop-plan.ts:743-918`; projected lot moisture `lot-quality.ts:92-100`; no field card, days-to-target or shatter risk |
| Lot passport: moisture, quantity, origin, grade, badges, days held | yes | yes | no | Lot passport `storage-desk.tsx:168-240`; rows `lot-quality.ts:367-540` |
| Dryer: queue, capacity, accepted vs overflow, target, fuel gauge, heat warning | no | partial | no | Only the "Dry stored grain" form `action-catalog.ts:830-835` (`manage_storage` action `dry_batch`); no queue, capacity or overflow UI |
| Aeration: humidity used, equilibrium, fan cost, safe verdict | no | no | no | Engine action exists `storage.ts:2106,2380` and equilibrium is computed server-side `observability.ts:270`; no frontend aeration entry |
| Risk panel: mycotoxin, heating, holding clock, bin prep/mixing | partial | partial | no | Risky-lot table `storage-desk.tsx:812-890`; Storage hints `storage-desk.tsx:241-372`; guidance `lot-quality.ts:785-835`; prep/repair actions `storage-desk.tsx:514-545` |
| Sale ticket: gross, shrink, drying, grade, net | partial | partial | no | `estimateSale` rows `sale-estimate.ts:35-140`; settlement groups `market-depth.tsx:421-530`; grain sale wizard `grain-sale-wizard.tsx:38-286` |
| Season view: fuel, shrink, dockage, spoilage, sales | no | no | no | No storage season block in the season recap |
| Cut a field | yes | yes | no | Harvest action; harvest readiness `crop-plan.ts:743-918` |
| Estimate drying | no | partial | no | No dedicated estimate; the dry form is the only surface |
| Store grain | yes | yes | no | Catalog `action-catalog.ts:744-748`; storage structures `storage-desk.tsx:649-900` |
| Prep or mix a bin | partial | partial | no | Prep action `storage-desk.tsx:514-545`, `626-628` |
| Sell / settle elevator | yes | yes | no | Sale wizard `grain-sale-wizard.tsx:38-286`; settle `action-catalog.ts:738-742` |
| Warnings: wet clock, mycotoxin, heating, overflow, above safe, rejection | partial | partial | no | Risk flags `storage-desk.tsx:812-890`; passport flags `lot-quality.ts:520-538`; no overflow or rejection warning |
| Never hide shrink, drying, paid vs gross, estimate vs settled, humidity availability | partial | partial | no | Ticket marks estimates `market-depth.tsx:469-505`; no humidity surface and no paid-bushel line |
| In-dialog receipt for a dry batch with repeat | partial | partial | no | Shared receipt `action-dialog.tsx:883-930`; no dryer-specific receipt or repeat |
| Deal visible before commitment (dryer capacity/overflow/fuel/cost/shrink; aeration verdict) | no | partial | no | Generic preview only `action-dialog.tsx:420-460` |
| Night shrink posts once with a cause | partial | partial | no | Risk flags in storage `storage-desk.tsx:812-890`; no posting line with cause |
| Empty state ("No grain stored yet...") | no | no | n/a | No such state |
| AI moisture view with calls, risk deltas and rejection codes | no | no | partial | Decision trace by domain with rejections `decision-trace-panel.tsx:163-238,273-294` |
| Keyboard, non-colour, units, chart alternatives, 360 px, axe | partial | partial | n/a | Native controls and tables; risk carried by words `storage-desk.tsx:858-882`; shared reduced motion `global.css:216` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Grain desk. The Storage desk is structure-centric (`storage-desk.tsx:550-990`) and the Market desk is lot-centric (`market-depth.tsx:55-220`); moisture, risk and selling never share a screen.
- The dryer is a bare form. `manage_storage` with action `dry_batch` (`action-catalog.ts:830-835`) opens a generic dialog; there is no batch queue, no capacity, no accepted-versus-overflow preview, no fuel gauge and no heat-damage warning, so a partial batch cannot be understood before or after it runs.
- Aeration is unreachable from the UI even though the engine supports it (`storage.ts:2106,2380`). Equilibrium moisture and outside humidity are computed in the observation (`observability.ts:270`) but never shown, so the "safe or not" answer and the fan cost do not exist for the player.
- Field dry-down is data without a surface: `drydownPctPerDay` and the harvest band live in `crop-plan.ts:633-742`, but no card shows current moisture, days to target or shatter risk.
- The wet-holding clock is shown without its limit in the lot table (`storage-desk.tsx:876-878` prints only hours); the limit appears only after selecting a record (`storage-desk.tsx:319-330`).
- Moisture is a warning word rather than a comparison: the passport flags "above the safe storage band" at a hard-coded 15% for most grain (`lot-quality.ts:428-440`) while guidance uses per-crop safe values (`lot-quality.ts:773-783`).
- No season reconciliation of fuel, shrink, dockage, spoilage and sales.
- Night shrink and spoilage have no posting line with a cause; the player sees a risk flag, not what Night did.

## Proposed UX

- **Grain desk with six tabs:** Field, Lots, Dryer, Aeration, Risk, Sell. Header chips: worst wet-holding clock, lots above safe moisture, dryer status, outside humidity (or "unavailable"), cash.
- **Field tab:** per field - harvest moisture estimate, dry-down per day, days to the ideal band, shatter risk for soybeans, and the forecast band. One verb: "Estimate drying" for the selected lot.
- **Lots tab:** the lot passport as the primary row, with moisture, quantity, grade, days held, wet clock with limit, and risk badges. Selecting a bin opens prep, protect and repair.
- **Dryer tab:** the batch queue, dryer capacity, and a batch form: lot, batch size bounded by capacity and defaulted to what fits, target moisture shown as engine-owned (never an editable field the engine ignores). The preview shows accepted versus overflow bushels, fuel, cost range and expected shrink marked estimate. The receipt keeps accepted/overflow, moisture before -> after, fuel, cost and grade change, with "Dry the next batch".
- **Aeration tab:** lot, the outside humidity actually used or an honest "humidity unavailable - cannot advise", equilibrium moisture, fan cost per hour and a safe / not-safe verdict. Hours are bounded; the receipt shows what ran.
- **Risk tab:** mycotoxin index, silo heating, wet-holding clock with limit, next-day spoilage and bin prep or mixing state, each with a cause and one action.
- **Sell tab:** outlet comparison on moisture rejection, shrink, drying charge, grade, mycotoxin, lien, delivery and price, then the sale ticket with gross, shrink, drying, grade and net, and paid versus gross bushels.
- **Season view:** fuel, shrink, dockage, spoilage and sales with a net line.
- **Primary flow:** Grain desk -> Field (cut) -> Lots -> Dryer (preview -> batch -> receipt) -> Aeration -> Risk -> Sell -> Season.
- **Empty state:** "No grain stored yet. Harvest a field and the dryer card will show what fits."

## Data and server needs

- Project dryer capacity, target moisture, fuel use, accepted and overflow bushels, heat damage and grade change from the `dry_batch` settlement so the preview and receipt can be typed rather than guessed.
- Add a frontend aeration entry for `manage_storage` action `aerate` (`storage.ts:2106,2380`) and project the equilibrium moisture, the humidity used and the fan cost per hour from `observability.ts:245-290`.
- Project field-level dry-down, days to the ideal band and shatter risk; the catalog already carries `drydownPctPerDay` and harvest bands (`crop-plan.ts:633-742`).
- Include `wetHoldingLimitHours` in every lot row, not only the selected record (`protocol.ts:1456-1460`).
- Publish Night shrink and spoilage postings with a cause so the risk panel can show what happened, not only what might.
- Add a storage season block (fuel, shrink, dockage, spoilage, sales) from the ledger.
- Keep `redactSeeds`; moisture, grade and price survive redaction.

## Accessibility

- Keyboard path: map -> Grain desk -> tab -> lot -> dialog -> confirm, focus trapped and restored (`action-dialog.tsx:143`).
- Wet, heating, dried, safe and rejected each carry an icon and a word, never colour alone (`storage-desk.tsx:858-882` already does words).
- Units always with tabular figures: bu, %, °C, $/bu, gal, kWh.
- The moisture and equilibrium charts have text summaries and table toggles.
- Reduced motion removes gauge and count-up animation; final numbers remain (`global.css:216`).
- At 360 px tabs scroll as one row, the dryer card stacks the fuel gauge under the bushel figures, batch inputs keep 44 px targets and no table forces horizontal overflow.
- Axe-clean with the dryer dialog open; the moisture gauge carries its number as text, and lot controls are named by crop, moisture and quantity.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils; drying removes water and weight; equilibrium depends on humidity; a bin can heat.
- **Likely misconception:** "Drying is free weight loss, and drier is always better." The ticket shows shrink and fuel together, and the target is safe storage, not zero.
- **First success:** drying a batch to a safe target and watching the lot settle.
- **Teaching order:** moisture, cut timing, drying, aeration, risk, sale.
- **Safe practice:** practice mode; the dryer estimate comes before the batch; every sale is previewed.

## Usability risks

- **The dryer is assumed to take everything** - prevention: capacity and overflow are previewed; recovery: the partial-batch receipt.
- **The wet-holding clock is ignored** - prevention: a visible clock with its limit and a warning before risk rises; recovery: dry or sell.
- **Aeration is run without knowing the humidity** - prevention: the humidity source is shown, or an honest unavailable state; recovery: a clear non-advice message.
- **Trust risk: gross bushels are read as paid bushels** - prevention: the ticket shows gross, shrink, drying and net; recovery: the receipt keeps the same lines.
- **A missing humidity reading is read as dry air** - prevention: "humidity unavailable - cannot advise" instead of a verdict; recovery: the next reading or a manual check.
- **The wet-holding clock is a number with no urgency** - prevention: it turns into a warning card with the action before risk rises; recovery: dry or sell from the card.

## Emotional experience and pacing

- **Before:** alertness at the scale - the grain is in hand but not safe.
- **During:** the rhythm of cut, dry, aerate, with the weather as a partner.
- **After:** satisfaction when a lot is sound; resolve when one spoils.
- **Peak and ending:** the first safely stored lot is the peak; the season reconciliation is the ending. Remove mystery shrink.

## Juice and feedback moments

- **Batch dried** (level 2): the moisture gauge falls to the target and the bushels settle; reduced motion: final numbers; sound: a dryer hum, opt-in.
- **Risk alert** (level 2): a calm amber card with the lot, the cause and the action; reduced motion: static card; sound: one low note, opt-in.
- **Lot sealed safe** (level 3): the passport stamps "safe to store" and the season line settles; reduced motion: final stamp; sound: a warm chime, opt-in.

## Open questions

- Should moisture be shown as one number or as a range from the field estimate?
- How much of the equilibrium chart should a student ever see?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field moisture, lot moisture, equilibrium moisture and the safe-storage target are distinct numbers.
- [ ] A dryer preview shows capacity, accepted and overflow bushels, fuel and cost before the batch.
- [ ] A partial batch is reported as partial, never as full success.
- [ ] Wet-holding clocks and risk warnings appear before loss.
- [ ] Night shrink posts once with a cause.
- [ ] Aeration shows the humidity it used, or an honest unavailable state.
- [ ] The sale ticket separates gross bushels, moisture shrink, drying charge, grade and net.
- [ ] All outlets enforce the same moisture and grade gates.
- [ ] The season view reconciles fuel, shrink, dockage, spoilage and sales.
- [ ] No raw lot, bin or tool id is shown on the Grain desk; ids live only in the lot passport disclosure.
- [ ] Batch size, airflow, hours and target are bounded, unit-labelled and defaulted from the lot and dryer.
- [ ] The dryer and aeration dialogs show the current moisture and humidity state, and end on an in-dialog receipt with a repeat action.
- [ ] The Grain desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the lot card.
- [ ] A test names the behaviour: aeration with no humidity reading renders "cannot advise", never a safe verdict.

## Core dependencies (out of scope)

- Dry-down, equilibrium moisture, moisture-coupled loss, shatter, mycotoxin and silo heating are engine models.
- Dryer capacity, fuel use and safe-storage thresholds are engine authority.
- Elevator shrink and drying charges are engine and catalog truth.
- Aeration humidity resolution and dryer target controls depend on engine support; unsupported fields must not be offered in the UI.
