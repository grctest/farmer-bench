# Moisture, shrink and drying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/14-moisture-shrink-drying-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the harvest-readiness card now shows moisture against the crop's safe-storage band, market band, severe gate and drydown estimate, and the post-action receipt itemizes settlement details, but there is still no dry-or-sell comparison, no dryer queue or spoilage clock, no shrink-bushel math the player can read, and the wet-sale preview uses a different moisture formula from the one the elevator ticket settles.

## What the prompt asks for

- Moisture as an understood number: a gauge, a safe-storage band and a market band.
- Plain shrink math: wet bushels become fewer dry bushels, and the ticket pays on dry bushels.
- The two real routes side by side: sell wet now versus dry and sell later, each with costs and risks.
- Honest dryer capacity and queue: waiting has a spoilage cost.
- A transparent ticket: shrink weight and drying fees as separate lines.
- A warning before a wet lot becomes a hot, moldy lot.
- Guided Farm: a Moisture card on the lot and bin, a harvest-banner reading, a "dry or sell?" suggestion and a Dryer workspace.
- Manual: drying tools, a test-moisture action, bin management forms and Records -> Crops -> Grain handling.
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
| Moisture on the lot and bin | yes | yes | no | Moisture column (`market-depth.tsx:227`, `market-depth.tsx:337`) and passport (`lot-quality.ts:431-443`); the trace names tools only (`decision-trace.ts:175-246`). |
| Gauge with safe-storage and market bands | partial | partial | no | Harvest readiness shows both bands, the severe gate and drydown days (`crop-desk.tsx:2086-2122`, `crop-plan.ts:759-940`); the lot/bin gauge is still a 25% display scale (`lot-quality.ts:290-299`) with crop-specific prose only (`lot-quality.ts:784-842`). |
| Shrink in plain math | partial | partial | no | Moisture discount in cents plus projected moisture (`harvest.ts:299-324`, `observe-views.ts:1308-1314`); shown as a discount row (`sale-estimate.ts:79-87`) but no shrink bushels or dry bushels before the sale. |
| Dry-or-sell comparison | no | no | no | The grain comparison that exists is futures carry (`market-desk.tsx:522-590`), which states it excludes storage cost, fees, shrink and interest (`market-teach.ts:83-84`, `market-teach.ts:326-351`). |
| Dryer capacity and queue | partial | partial | no | Dryer asset stats (`equipment-desk.tsx:2657-2696`); the persisted `DryingBatchQueue` (`drying.ts:78-108`) is not projected to the server or the dashboard. |
| Estimate drying before starting | partial | partial | no | `manage_storage` action `estimate` returns cost, dried bu, shrink bu, points, hours, fuel and capacity shortfall (`storage.ts:2101-2340`), through one generic form. |
| Start drying with a bounded target | partial | partial | no | `dry_batch` target 8-25, step 0.5, default 15, unit % (`action-fields.ts:753-761`); no queue position or ETA beside it. |
| Sell wet with shrink and drying preview | partial | partial | no | Moisture discount row plus net (`sale-estimate.ts:79-87`) and a haul drying sentence naming the dock (`haul-plan.ts:66-70`); no wet/shrink/dry bushel split. |
| Ticket separates shrink and drying | partial | partial | no | The engine ticket has `moisture_shrink` and `drying_charge` lines (`elevator.ts:936-960`) and the settle result publishes them (`logistics.ts:2114-2130`); the settlement desk merges them into one Discount (`settlement-desk.tsx:60-66`, `settlement-desk.tsx:115-144`). |
| Spoilage clock and aeration | partial | partial | no | Wet holding hours/limit gauge (`lot-quality.ts:159-173`, `lot-quality.ts:279-289`), heating flags (`storage-desk.tsx:297-306`) and an aerate option (`action-fields.ts:181-193`); no days-to-risk or clock. |
| Dryer batch progress card | no | no | no | No drying-batch projection or workspace; the dryer is a static asset. |
| Test-moisture action | no | no | no | No such tool in the catalog; lot moisture is read-only. |
| Receipt with final moisture, dry bushels, fuel, cost | partial | partial | no | The shared receipt now renders every settlement-key line with its basis (`action-dialog.tsx:985-1008`, `game-ui.tsx:432-478`); fuel gallons are still dropped because the key filter has no fuel/gallon term (`settlement-preview.ts:63-64`). |
| Projection marked as estimate | partial | partial | no | The sale ticket footer says `estimate - not a promise` (`game-flows.tsx:104-137`); projected moisture itself is unlabelled (`sale-estimate.ts:71-76`, `lot-quality.ts:97-102`). |
| Not-tested lot is never 0% | partial | partial | no | The sale gate says `No moisture reading is published for this lot` (`sale-estimate.ts:243-249`) and the haul wizard prints `moisture ?` (`haul-settle-wizard.tsx:176-178`); the lot table prints an em dash (`market-depth.tsx:77-81`). |

## Gaps

- The moisture bands only reach the harvest card; the lot, bin and drying surfaces still show a bare percentage against a 25% display gauge (`lot-quality.ts:290-299`).
- There is no dry-or-sell comparison and no break-even moisture: the grain comparison that exists is futures carry, which omits shrink, fees and storage (`market-teach.ts:83-84`).
- The dryer's persisted queue is never projected, so capacity, queue position, ETA and fuel are invisible beyond the asset summary (`drying.ts:78-108`, `equipment-desk.tsx:2657-2696`).
- `manage_storage` is one generic form for twelve actions (`action-fields.ts:181-193`); the target defaults to a flat 15 even when the crop's safe band is 13 (soy) or 13.5 (wheat) (`action-fields.ts:755-761`, `lot-quality.ts:784-794`).
- The receipt is now rich, but fuel gallons (published by the dry result, `storage.ts:1468-1488`) never render: the settlement key filter has no fuel or gallon term (`settlement-preview.ts:63-64`).
- The wet-sale preview and the ticket disagree by construction: the preview applies a 2%-per-point discount on unit price (`harvest.ts:299-324`) while settlement applies scale shrink and a catalog drying fee (`logistics.ts:1646-1678`); the prompt explicitly forbids two moisture discounts.
- There is no test-moisture action, and the lot cell still prints an em dash rather than `not tested` (`market-depth.tsx:77-81`).
- There is no spoilage clock or days-to-risk; wet holding has an engine limit gauge but no time sentence, and the hot-bin guidance has no costed sell/dry pair (`lot-quality.ts:159-173`, `lot-quality.ts:837-841`).
- The harvest banner now reads moisture, but no suggestion flags a wet lot: suggestions only look at holding-window and heating flags (`suggestions.ts:200-231`).
- Records -> Crops -> Grain handling does not exist; the Records dialog is an id index (`records-dialog.tsx:36-39`).
- The storage desk's "safe moisture" advice is a hardcoded crop table in the frontend (`lot-quality.ts:784-794`) while harvest readiness uses the catalog handling profile (`crop-plan.ts:709-756`), so the same crop can be told two different safe bands.
- The guided sale preview ignores the typed quantity and always prices the full lot (`grain-sale-wizard.tsx:71`, `grain-sale-wizard.tsx:128-132`); the haul wizard's quantity is unbounded (`haul-settle-wizard.tsx:201-210`).
- The drying fee already paid by `dry_batch` is credited at settlement (`logistics.ts:1643-1658`) but that credit is never shown to the player.

## Proposed UX

- **Moisture chip** on every lot row and bin line: `22% · above safe` with a tiny gauge glyph; the chip opens one **Grain moisture drawer** shared by the market and storage desks.
- **Moisture card** in the drawer: numeric value, unit, a band bar with three zones (safe storage, drying range, market acceptance), a text status, and `about N days before spoilage risk` only when the engine publishes a basis; otherwise `days-to-risk not published`.
- **Dry-or-sell comparison**, two columns: `Sell wet` (gross, shrink bushels, drying fee, net) and `Dry first` (dry bushels out, fuel, dryer fee, queue wait, expected grade, net), with each projected figure marked `(estimate)` and a `Break-even moisture` line explaining when drying wins. Both columns must read the same shrink and drying helpers the ticket uses.
- **Dryer strip** on the storage desk: `Dryer · 500 bu/h · 3 batches queued · next 6h`, expanding into batch cards (lot, start %, target, progress, fuel used, ETA) with Start/Stop and an operator assignment.
- **Drying dialog**: wet-lot picker showing moisture and bushels, a target stepper bounded to the crop band (default the safe band, not a flat 15), plain-word priority, and `Queue position 2 · ETA 6h · fuel 41 gal · about $95` beside the target before Start.
- **Wet-sale receipt** and **drying receipt**: final moisture, wet bushels in, shrink bushels, dry bushels out, fuel, fee, net, and a `Dry another lot` action; the batch card, not a toast, is the running record.
- **Hot-bin state:** one card with the clock, `Sell now at a discount` and `Dry now` side by side, each with its net.
- **Unsampled state:** `Not tested`, no dry-bushel figure, and `Test moisture · $X` on the row when a test tool exists; never 0%.
- **Primary flow:** harvest -> moisture chip -> drawer -> read bands and shrink -> compare wet versus dry -> choose -> review estimates -> receipt -> watch the batch card -> read the settled lines.

## Data and server needs

- Project `DryingBatchQueue` (`drying.ts:78-108`) and dryer marks into `TurnContext` so the workspace and ETA are real.
- Publish the per-crop safe-storage band, typical harvest band and drying rate already held in the handling profiles (`crop-plan.ts:668-756`; `storage.ts:2174-2200`).
- Project a drying estimate (shrink bushels, output bushels, fuel gallons, cost, hours, queue wait) onto the lot or a preview route (`drying.ts:45-56`; `storage.ts:2101-2340`).
- Split `shrinkPct`/`shrinkBushels` and `dryingCostCents` into named settlement lines that survive to the receipt (`elevator.ts:936-960`; `settlement-preview.ts:63-118`).
- One moisture money number: either the preview calls the ticket's shrink and drying helpers (`logistics.ts:1646-1678`) or the ticket says why they differ.
- A moisture-test action or an explicit statement that lot moisture is a measured engine value, not a test the player can run.
- Consistency guarantee: the moisture on the lot equals the moisture in the sale preview (`observe-views.ts:1308-1314`, `observe-views.ts:1339`).

## Accessibility

- The gauge always shows its numeric value and a text status; colour is secondary (`MetricGauge` usage `lot-quality.ts:290-299`).
- Shrink is explained with a worked example: `1,000 bu at 20% -> about 940 bu at 15%`, with both quantities labelled.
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
- **Two conflicting moisture discounts** - prevention: one money formula shared by preview and ticket; recovery: a discrepancy is treated as a defect, not a second line.
- **An untested lot read as dry** - prevention: `Not tested`, no dry-bushel figure; recovery: the test action sits on the same row with cost and method.
- **A drying projection dressed as settled** - prevention: final moisture and weight carry `(estimate)` and a range until the batch finishes; recovery: the batch card replaces them with measured values and states the difference.

## Emotional experience and pacing

- **Before:** the wet-harvest scramble - pressure and time.
- **During:** a clear cost comparison, not a panic.
- **After:** relief that the grain is safe, or an honest loss if it spoiled.
- **Peak and ending:** the dry-or-sell decision is the peak; the bin card settling at a safe moisture is the ending.

## Juice and feedback moments

- **Moisture gauge** (level 1): the needle and the numeric value move together with the band labels; reduced motion: number only; sound: none.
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
- [ ] The moisture shown on the lot matches the one used in the sale preview and the ticket.
- [ ] The dry-or-sell comparison states both nets with assumptions labelled as estimates before Review, and the receipt repeats the ticket's shrink and drying lines.
- [ ] Moisture is shown in % with safe and market bands, bushels and °C carry units, the target defaults into the safe band, and every stepper is bounded.
- [ ] A lot with no moisture test reads `not tested`, never 0%, and offers the test beside it.
- [ ] At 360 px the comparison stacks to one column with no horizontal overflow, steppers are 44 px, and axe is clean with the drying dialog open.
- [ ] A test names that the moisture on the lot card equals the moisture used in the sale preview, and that the preview's money equals the ticket's shrink plus drying.

## Core dependencies (out of scope)

- The harvest-moisture and drydown model, the dryer capacity and fuel economics (`harvest-moisture.ts:30`; `drying.ts:392`, `drying.ts:1046`).
- Whether the published moisture-discount helper reaches a sale; if it has no live caller, the UI must not show it as an applied discount (`harvest.ts:299-324`).
- Elevator shrink and drying fee calculation in settlement (`logistics.ts:1646-1698`; `elevator.ts:936-960`).
- Whether drying actually regrades the lot in the engine (`drying.ts:783-975`; `tools/registry/storage.ts:1340-1345`).
