# Moisture, shrink and drying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/14-moisture-shrink-drying-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - moisture is published on every lot and bin and the engine already computes shrink bushels, dry bushels, fuel, cost and a per-crop drying plan, but the dashboard surfaces a bare percentage and a generic dry form: there is no dry-or-sell comparison, no dryer queue or spoilage clock, no before/after grade estimate, and the drying receipt hides the shrink and dry-bushel numbers it receives.

## What the prompt asks for

- Moisture as an understood number: a gauge, a safe-storage band and a market band.
- Plain shrink math: wet bushels become fewer dry bushels, and the ticket pays on dry bushels.
- The two real routes side by side: sell wet now versus dry and sell later, each with costs and risks.
- Honest dryer capacity and queue: waiting has a spoilage cost.
- A transparent ticket: shrink weight and drying fees as separate lines.
- A warning before a wet lot becomes a hot, moldy lot.
- Guided Farm: a Moisture card on the lot and bin, a harvest-banner reading, a "dry or sell?" suggestion and a Dryer workspace.
- Manual: drying tools, a test-moisture action, bin management forms and Records → Crops → Grain handling.
- AI cockpit: a decision card that reads moisture, estimates drying and chooses a route with the cost breakdown.
- A drying dialog with a lot picker of wet lots (moisture and bushels shown), a bounded target (13-15% safe band, step 0.5, default 15), plain-word priority, and queue position plus ETA beside the target before Start.
- Screens: moisture card, dry-or-sell comparison with a break-even moisture, dryer workspace with batch cards, settlement ticket with wet/shrink/dry bushels, bin card, and an empty dryer state.
- Feedback: both nets with assumptions, dryer wait and holding risk; progress during drying; a journal line after; a hot-bin card with sell-now and dry-now; one consistent moisture discount.
- The deal before commitment, every projected figure marked "(estimate)", and a receipt with final moisture, dry bushels out, fuel, cost and the ticket's shrink and drying lines.
- Progression, failure and recovery, worker/automation hooks, accessibility, and the five lens sections.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Moisture on the lot and bin | yes | yes | no | Moisture column (`market-depth.tsx:152`) and storage passport (`lot-quality.ts:428-440`; `storage-desk.tsx:532-535`). |
| Gauge with safe-storage and market bands | partial | partial | no | Display-scale gauge max 25 (`lot-quality.ts:287-296`); per-crop safe band only as prose (`lot-quality.ts:785-831`); no market band and no days-to-risk. |
| Shrink in plain math | partial | partial | no | Moisture discount in cents (`sale-estimate.ts:78-86`) and projected moisture (`lot-quality.ts:92-105`); no shrink or dry bushels on the lot. |
| Dry-or-sell comparison | no | no | no | Only futures carry (`market-desk.tsx:479-570`), which explicitly excludes shrink and storage cost (`market-teach.ts:81-82`); one drying sentence in the haul estimate (`haul-plan.ts:64-68`). |
| Dryer capacity and queue | partial | partial | no | Dryer asset stats (`equipment-desk.tsx:2488-2530`; `protocol.ts:2912-2922`); the persisted batch queue (`drying.ts:67-90`) is not projected. |
| Estimate drying before starting | partial | partial | no | `manage_storage` action `estimate` (`action-fields.ts:181-193`; `storage.ts:2105-2265`), but through a generic form. |
| Start drying with a bounded target | partial | partial | no | `dry_batch` with target 8-25, step 0.5, default 15, unit % (`action-fields.ts:715-728`); no queue position or ETA beside it. |
| Sell wet with shrink and drying preview | partial | partial | no | Moisture discount row plus net (`sale-estimate.ts:78-86`); no wet/shrink/dry bushel split. |
| Ticket separates shrink and drying | partial | partial | no | `Shrink` and `Drying` labels exist (`settlement-preview.ts:62-92`), but the desk receipt merges to Discount (`settlement-desk.tsx:55-61`; `settlement-desk.tsx:110-134`). |
| Spoilage clock and aeration | partial | partial | no | Wet holding hours/limit (`lot-quality.ts:157-171`, `lot-quality.ts:276-286`), heating-risk flags (`storage-desk.tsx:296-305`; `lot-quality.ts:530-535`) and an aerate action (`action-fields.ts:181-193`); no clock or days-to-risk. |
| Dryer batch progress card | no | no | no | No drying batch projection or workspace; only the static dryer asset. |
| Test-moisture action | no | no | no | No such tool in the catalog; lot moisture is read-only. |
| Receipt with final moisture, dry bushels, fuel, cost | partial | partial | no | `dry_batch` returns the full estimate (`storage.ts:1446-1468`), but the generic receipt shows at most four cents lines (`action-dialog.tsx:904-912`). |
| Projection marked as estimate | partial | partial | no | The sale preview says `Estimate only` (`grain-sale-wizard.tsx:152-155`); drying plan numbers are not individually marked. |

## Gaps

- The moisture gauge has a display scale, not the storage and market bands the prompt asks for; the safe band exists as prose only (`lot-quality.ts:287-296`, `lot-quality.ts:785-831`).
- There is no dry-or-sell comparison and no break-even moisture: the only comparison is futures carry, which omits shrink, fees and storage (`market-teach.ts:81-82`).
- The dryer's persisted queue (`DryingBatchQueue`, `drying.ts:78-90`) is never projected, so capacity, queue position, ETA and fuel are invisible beyond the asset summary.
- `manage_storage` is one generic form for twelve actions; the target is a plain number with a fixed 15 default, not the crop's safe band, and no ETA or queue appears beside it (`action-fields.ts:715-728`).
- The dry action's receipt drops the engine's `shrinkBushels`, `outputQuantityBu`, `fuelGallons`, `dryingCostCents` and `dryingHours` (`drying.ts:45-56`; `storage.ts:1446-1468`) into a generic receipt with four cents lines (`action-dialog.tsx:904-912`).
- There is no test-moisture action, and there is no marked "not tested" lot state: a null moisture prints as `—` (`market-depth.tsx:152`; `pct` in `market-depth.tsx:41-45`).
- The wet sale preview has no separate shrink or dry-bushel lines; it shows one moisture discount (`sale-estimate.ts:78-86`).
- There is no spoilage clock or days-to-risk, and the hot-bin guidance has no costed sell/dry pair (`storage-desk.tsx:296-305`).
- There is no harvest banner moisture read and no "dry or sell" suggestion; suggestions read storage lots but never flag wet ones (`suggestions.ts:111`; `hints.ts:14`).
- Records → Crops → Grain handling does not exist; the Records dialog lists ids (`records-dialog.tsx:20-30`).

## Proposed UX

- **Moisture chip** on every lot row and bin line: `22% · above safe` with a tiny gauge glyph; the chip opens one **Grain moisture drawer** shared by the market and storage desks.
- **Moisture card** in the drawer: numeric value, unit, a band bar with three zones (safe storage, drying range, market-acceptance), a text status, and `about N days before spoilage risk` only when the engine publishes a basis; otherwise `days-to-risk not published`.
- **Dry-or-sell comparison**, two columns: `Sell wet` (gross, shrink bushels, drying fee, net) and `Dry first` (dry bushels out, fuel, dryer fee, queue wait, expected grade, net), with each projected figure marked `(estimate)` and a `Break-even moisture` line explaining when drying wins.
- **Dryer strip** on the storage desk: `Dryer · 500 bu/h · 3 batches queued · next 6h`, expanding into batch cards (lot, start %, target, progress, fuel used, ETA) with Start/Stop and an operator assignment.
- **Drying dialog**: wet-lot picker showing moisture and bushels, a target stepper bounded to the crop band (default the safe band, not a flat 15), plain-word priority, and `Queue position 2 · ETA 6h · fuel 41 gal · about $95` beside the target before Start.
- **Wet-sale receipt** and **drying receipt**: final moisture, wet bushels in, shrink bushels, dry bushels out, fuel, fee, net, and a `Dry another lot` action; the batch card, not a toast, is the running record.
- **Hot-bin state:** one card with the clock, `Sell now at a discount` and `Dry now` side by side, each with its net.
- **Unsampled state:** `Not tested`, no dry-bushel figure, and `Test moisture · $X` on the row when a test tool exists; never 0%.
- **Primary flow:** harvest → moisture chip → drawer → read bands and shrink → compare wet versus dry → choose → review estimates → receipt → watch the batch card → read the settled lines.

## Data and server needs

- Project `DryingBatchQueue` (`drying.ts:78-90`) and dryer marks into `TurnContext` so the workspace and ETA are real.
- Publish the per-crop safe-storage band, typical harvest band and drying rate already held in the handling profiles (`lot-quality.ts:773-783`; `storage.ts:1213-1216`).
- Project a drying estimate (shrink bushels, output bushels, fuel gallons, cost, hours, queue wait) onto the lot or a preview route (`drying.ts:45-56`; `storage.ts:1143-1468`).
- Split `shrinkPct`/`shrinkBushels` and `dryingCostCents` into named settlement lines that survive to the receipt (`settlement-preview.ts:62-92`).
- A moisture-test action or an explicit statement that lot moisture is a measured engine value, not a test the player can run.
- Consistency guarantee: the moisture on the lot equals the moisture in the sale preview (`observe-views.ts:1298-1306`).

## Accessibility

- The gauge always shows its numeric value and a text status; colour is secondary (`MetricGauge`, `dairy-desk.tsx:160-166` is the pattern).
- Shrink is explained with a worked example: `1,000 bu at 20% → about 940 bu at 15%`, with both quantities labelled.
- Units are labelled (`%`, `bu`, `gal`, `$/bu`, `°C`) and every stepper is bounded and keyboard operable.
- Reduced motion disables any gauge sweep; the number and band remain.
- The dry-or-sell table has headers and a keyboard path; at 360 px it stacks to one column with no horizontal overflow.
- The drying dialog's accessible names include the value and band (`22%, above safe storage`), and the receipt is a labelled region announced once.
- Escape cancels a batch that has not started and returns focus to the bin card.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a wet lot and knows moisture affects storage.
- **Likely misconception:** wet bushels sell as wet bushels at the same price. The preview must show wet bushels, shrink bushels and dry bushels, and the gauge must separate storage from market bands.
- **First success:** read a 22% lot, compare drying versus selling wet side by side, and pick a route with the net difference explained.
- **Teaching order:** moisture chip, storage band, shrink, the dry-or-sell comparison, then the dryer queue and aeration.
- **Safe practice:** the comparison is a preview, a batch is queued before it runs, and the wet-sale route is always available.

## Usability risks

- **Reading the bands as one target** - prevention: storage and market bands are labelled separately in text; recovery: the comparison explains the trade-off.
- **Selling wet without seeing the shrink** - prevention: the wet-sale preview itemizes shrink and drying deductions; recovery: the ticket keeps the same moisture number used in the preview.
- **Queueing behind a busy dryer unknowingly** - prevention: queue position and ETA are beside the target before Start; recovery: sell wet or wait, each with its cost shown.
- **Two conflicting moisture discounts** - prevention: one discount number consistent with the ticket; recovery: a discrepancy is treated as a defect, not a second line.
- **An untested lot read as dry** - prevention: `Not tested`, no dry-bushel figure; recovery: the test action sits on the same row with cost and method.
- **A drying projection dressed as settled** - prevention: final moisture and weight carry `(estimate)` and a range until the batch finishes; recovery: the batch card replaces them with measured values and states the difference.

## Emotional experience and pacing

- **Before:** the wet-harvest scramble - pressure and time.
- **During:** a clear cost comparison, not a panic.
- **After:** relief that the grain is safe, or an honest loss if it spoiled.
- **Peak and ending:** the dry-or-sell decision is the peak; the bin card settling at a safe moisture is the ending.

## Juice and feedback moments

- **Moisture gauge** (level 1): the needle and numeric value move together with the band labels; reduced motion: number only; sound: none.
- **Dryer batch progress** (level 2): the batch card fills with fuel and ETA; reduced motion: static progress text; sound: dryer hum, opt-in.
- **Hot-bin warning** (level 2): the card turns warm amber with a clock and the two costed options; reduced motion: static clock; sound: none.

## Open questions

- Do students understand shrink before selling, or does the worked example need to be on the first ticket?
- Is waiting for the dryer usually right? The comparison says it depends; is that clear?
- How loud should the spoilage clock be before it becomes nagging?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The wet-versus-dry comparison shows every cost and the break-even moisture.
- [ ] The settlement ticket separates shrink bushels, drying fees and net.
- [ ] A wet lot shows a spoilage clock and a next action.
- [ ] The moisture shown on the lot matches the one used in the sale preview.
- [ ] The dry-or-sell comparison states both nets with assumptions labelled as estimates before Review, and the receipt repeats the ticket's shrink and drying lines.
- [ ] Moisture is shown in % with safe and market bands, bushels and °C carry units, the target defaults into the safe band, and every stepper is bounded.
- [ ] A lot with no moisture test reads `not tested`, never 0%, and offers the test beside it.
- [ ] At 360 px the comparison stacks to one column with no horizontal overflow, steppers are 44 px, and axe is clean with the drying dialog open.
- [ ] A test names that the moisture on the lot card equals the moisture used in the sale preview.

## Core dependencies (out of scope)

- The harvest-moisture and drydown model, the dryer capacity and fuel economics (`harvest-moisture.ts`; `drying.ts:368-404`, `drying.ts:999-1056`).
- Whether the published moisture-discount helper reaches a sale; if it has no live caller, the UI must not show it as an applied discount (`harvest.ts:1021-1038`).
- Elevator shrink and drying fee calculation in settlement.
- Whether drying actually regrades the lot in the engine (`drying.ts:783-975`; `storage.ts:1305-1330`).
