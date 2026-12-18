# Irrigated 120 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-04-irrigated-120.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current Water desk and irrigation wizard carry the economic and temporal spine of the fantasy: water rights publish limits, used and remaining megalitres plus curtailment (`src/_astro/src/components/game/water-desk.tsx:917-992`), the guided pass previews depth, litres, energy and cost as labelled estimates and ends in a settled receipt (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:207-213`, `:431-462`), and the frost card shows a `Winterise by day N` deadline, days left, a winterisation checklist and a burst repair estimate (`src/_astro/src/components/game/water-desk.tsx:1160-1277`). What is missing is the parcel identity the prompt opens on: no `A+ soil` or `Pivot` chip on the map or a parcel card, no stage strip with a recommended depth (depth defaults to a flat `12` mm), no `Winterize` player verb to match the countdown, and no right-status word gating the `Irrigate` control on the card itself.

## What the prompt asks for

- Present the premium irrigated parcel: 120 acres, A+ soil, pivot, high price and high rent, with the reason for the premium visible.
- Make water the central resource: right secured, irrigation scheduled by growth stage, pivot maintained.
- Show a winterisation deadline before the first freeze, with a visible countdown and a real consequence for missing it.
- Make a burst pipe a costly, repairable Inbox event rather than a silent loss.
- Guided Farm: parcel card with `A+ soil` and `Pivot` chips, an `Irrigation` card in the field drawer, a `Winterize pivot` alert with a countdown, a burst Inbox event, a water-right status card.
- Manual: `More Tools -> Water -> Irrigate / Winterize / Inspect pivot`, a water-right form and field drawer tabs.
- AI cockpit: an irrigation view with stage weights, pivot runtime, water use and the model's scheduling decisions.
- Controls: bounded depth in mm with a slider and numeric twin defaulted to the stage recommendation; a stage picker with recommended depth beside each stage; winterise and repair confirms that state cost and protection before posting.
- Feedback: before buying, why the ground is premium; before irrigating, water use, stage need, rain and wind; after, moisture/stress deltas and a journal line; at sale, price, improvements and capital gain.
- Failure copy for no right, damaged pivot, missed deadline, unplanted field; all specific and non-destructive.
- Receipts for irrigation, winterisation and repair; water used shown against the right's allowance with units.

## Current UX support

Legend: yes = the surface exists and shows the value end to end; partial = something exists but is incomplete, generic or not the value the decision needs; no = absent from that mode. Guided Farm = the `/game` Office desks; Manual = `/play` tool index + action dialog; AI cockpit = `/ai` logs and decision trace.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel card with `A+ soil` and `Pivot` chips | partial | partial | no | Land desk table prints soil class, tenure and rent (`land-desk.tsx:368-450`); the map shows fields/herds/buildings only (`farm-board.tsx:21`, `:137-187`) |
| Water-right card with status and next step | partial | partial | no | Rights show limit/used/remaining ML, curtailment, expiry and a `Renew` button (`water-desk.tsx:917-992`); status is an expiry badge, not `Active/Pending/Needs renewal` (`:933-936`) |
| Right status gates irrigation | partial | partial | no | Wizard reads the engine gate and refuses when blocked (`irrigation-pass-wizard.tsx:134-136`, `:234-239`); the catalog `Irrigate` button is disabled by availability/rejection (`:1520-1536`) but not by the right card |
| Irrigation card: stage, depth, moisture, runtime, water used | partial | partial | no | Stage window + water budget strip (`irrigation-pass-wizard.tsx:129`, `:731-755`), season used/limit/left ML (`water-desk.tsx:650-683`) |
| Stage schedule strip with `Today` and recommended depth | no | no | no | `stageWindow` returns one stage, window days and a weight note (`water-plan.ts:344-402`); depth is a flat `12` mm (`irrigation-pass-wizard.tsx:123`) |
| Pivot panel: condition, pressure, last service, uniformity | partial | partial | no | Pivot uniformity with clog hint (`water-desk.tsx:1621-1630`); condition/status only when a record carries it (`:1146-1149`) |
| Freeze countdown with deadline | yes | partial | no | `Winterise by day {deadlineDay}`, days left, freeze-risk badge (`water-desk.tsx:1160-1213`) |
| Winterise action | no | no | no | No `winteris*` entry in the action catalog (`action-catalog.ts`); the card counts down with no verb |
| Burst pipe alert and repair | partial | partial | no | Burst warning + repair button when a burst/repair action is offered (`water-desk.tsx:608-623`), burst repair estimate (`:1215-1218`) |
| Depth slider with unit + numeric twin | yes | yes | no | `type="range"` mm slider plus numeric input (`irrigation-pass-wizard.tsx:608-626`) |
| Water used against the right's allowance | partial | partial | no | Season limit/used/left shown separately (`:650-683`); per-pass water use in the receipt (`:431-462`) |
| Coverage map with table equivalent | no | no | no | Only a uniformity percentage (`water-desk.tsx:1621-1630`); no coverage grid/table |
| Purchase/sale quote for the premium parcel | partial | partial | no | Auction opening bid and reserve (`land-desk.tsx:573-632`); no itemised quote |
| AI irrigation decision trace | no | no | partial | `irrigate_` maps to water (`decision-trace.ts:67`) but the trace lists tool names/domains only (`decision-trace-panel.tsx:48-57`) |

## Gaps

- **Premium identity is invisible where the player stands.** The Land desk prints soil class as a raw value and no pivot feature (`land-desk.tsx:428-435`); the farm map renders fields only (`farm-board.tsx:21`, `:137-187`). There is no `A+` or `Pivot` chip to explain the $6,800/ac price.
- **No stage strip or recommended depth.** `stageWindow` exposes the current stage, window days and a peak-weight note (`water-plan.ts:344-402`), and the wizard's depth is a constant `12` mm (`irrigation-pass-wizard.tsx:123`). The prompt's per-stage recommended depth has no data projection to default from.
- **The deadline has no verb.** No `winteris*` action exists in `action-catalog.ts`; the Frost watch card counts down (`water-desk.tsx:1171-1182`) with nothing to press, and the only repair path is the opportunistic burst action (`:525-533`, `:614-620`).
- **Right status is not a word.** The rights list uses `RightExpiryBadge` and ML balances (`water-desk.tsx:933-966`) rather than `Active / Pending / Needs renewal` with a next step, so a pending right cannot visibly gate the card.
- **Coverage is a single number.** Pivot uniformity is a `MetricGauge` (`water-desk.tsx:1621-1630`); no wet/dry arc grid and no table equivalent exist.
- **Weather inputs are split.** The wizard shows a stage window but explicitly says the closing day is not published (`irrigation-pass-wizard.tsx:753-756`); rain and wind guidance live in the generic weather strip (`weather-strip.tsx:71-89`), not beside the depth decision.
- **Receipt is generic.** `ReceiptStage` renders `ToolReceipt` lines filtered to settlement keys (`action-dialog.tsx:1082-1094`, `settlement-preview.ts:63-65`); stress before→after and water-against-allowance are not restated in a domain receipt.
- **AI view does not carry the decision.** `buildDecisionTrace` groups by tool and domain (`decision-trace.ts:175-246`); no stage weights, pivot runtime or water-use readout is projected for the cockpit.

## Proposed UX

- **Irrigated parcel card** (Land desk + map inspector): `Irrigated quarter · 120 ac`, chips `A+ soil`, `Pivot`, right status word, market value, rent or mortgage, tenure. Open the field drawer from it.
- **Water-right card** (field drawer): right by field name, status word plus chip, acres and `Used X of Y ML` against the allowance, curtailment, expiry, and `Secure / Renew` verbs prefilling the real catalog action; a pending right shows `Irrigate unavailable until the right is active` with a link.
- **Irrigation card + stage strip:** stage name, `Recommended depth 25 mm`, days since last pass, soil moisture, pivot runtime. The stage strip is a labelled list with a `Today` marker and a suggested depth per stage; at 360 px it scrolls as a list, not a clipped bar.
- **Depth control:** the existing mm slider + numeric twin (`irrigation-pass-wizard.tsx:608-626`) defaulted from the stage recommendation; water use, litres, energy and cost remain marked `estimate`.
- **Pivot panel:** condition, pressure, last service, uniformity with clog hint, and a `Winterize` verb showing `Due day 280 · N days left` and its cost; when no verb exists, the card says `No winterise action is offered yet` rather than showing a dead countdown.
- **Freeze countdown:** `First freeze expected day 290 (forecast) - winterise by day 280 (deadline)`, red state after the deadline, and `Emergency winterise` at a stated cost.
- **Burst pipe:** Inbox event `Pivot pipe burst on 20 ac - repair $X` with `Repair`; a stress warning stays if ignored.
- **Coverage table:** wet/dry arcs with acres and depth, reachable without the map.
- **Primary flow:** read the right -> irrigate one stage -> inspect the pivot -> winterise -> repair if burst -> compare the harvest with a dry-land field.
- Reuse the existing **Office desk shell**, **action dialog** (preview -> receipt), **plan queue**, **inbox**, **farm map**, **holdings**, **weather strip** and **AI cockpit**; add no new desk.

## Data and server needs

- Project a parcel view that carries soil class as a word, the pivot feature, tenure, rent and the right status together; today soil class is a raw field value (`land-desk.tsx:428-435`).
- Expose a `winterise` catalog action with cost and protected state on the preview, or state explicitly that the verb is unavailable.
- Carry the stage weights and per-stage recommended depth into the irrigation preview; `stageWindow` (`water-plan.ts:344-402`) publishes only the current stage.
- Publish `daysSinceLastIrrigation` and water used against the right's allowance from the water budget (`water-desk.tsx:650-683`).
- Project pivot pressure, condition and last service as typed fields, or state their absence with a reason.
- Distinguish the fixed deadline day from the forecast freeze date; the server already publishes `basis: 'advisory-forecast'` and `settlementInput` for winterisation (`observation.ts:2576-2587`) — surface that label.
- Carry burst repair cost and affected acres into an Inbox event with an enabling action; redaction: never show a water-right id or machine id where a field name works.
- A coverage grid per pivot field with a table projection beside it.

## Accessibility

- Water use carries `ML`, `mm` or `acre-ft` per the setting; money shows cents; stage and moisture states carry words as well as colour.
- The freeze countdown is text plus a date labelled `deadline` or `forecast (expected)`, never only a red bar.
- The stage strip scrolls as a labelled list at 360 px; the depth slider keeps a 44 px thumb and a numeric twin (`irrigation-pass-wizard.tsx:608-626`); focus is `fb-focus` (`global.css:183`).
- The coverage table is reachable without the map; reduced motion (`global.css:216-233`, `:263-279`) keeps the map static and value changes instant.
- Keyboard path: parcel card -> right card -> depth field and stage picker -> Review -> receipt, returning focus to the irrigation card; Escape closes the wizard with a discard guard (`action-dialog.tsx:264`).
- 360 px has no horizontal overflow; axe is clean for serious/critical; targets are at least 44 px.

## Player mental model and learnability

- **Prerequisites:** the student knows crops need water and that irrigation equipment exists.
- **Likely misconception:** the pivot makes water unlimited. The right card must show status and used/allowance before irrigation, not only on a separate ledger.
- **First success:** secure the right, irrigate one stage at the suggested depth, and see the stress indicator fall in a receipt.
- **Teaching order:** read the right -> irrigate by stage -> inspect the pivot -> winterise before the freeze -> repair a burst pipe.
- **Safe practice:** the wizard previews water use, rain and wind before the pivot runs (`irrigation-pass-wizard.tsx:326-425`), and a refused pass changes nothing.

## Usability risks

- **Irrigating with a pending right** - prevention: status word gates the card and `Irrigate` is disabled with `Secure the water right first`; recovery: the card offers to secure or renew.
- **Missing the winterisation deadline** - prevention: countdown is text plus a labelled date with a red state after day 280; recovery: an emergency winterise at a cost and burst repair stay available.
- **Trust risk: the freeze date read as certainty** - prevention: label the engine deadline versus the forecast temperature (`observation.ts:2585-2586` already carries `basis`); recovery: state the uncertainty beside the date.
- **Water used read against nothing** - prevention: show used against the allowance and stage need with units; recovery: the season line reconciles the total.
- **A countdown with no verb** - prevention: pair the deadline with a `Winterize` control or an explicit unavailability note; recovery: the burst repair path remains visible.
- **A depth slider with no recommended default** - prevention: default from the stage recommendation and show the number beside the slider; recovery: the numeric twin keeps the exact value.

## Emotional experience and pacing

- **Before:** awe at A+ ground under a pivot.
- **During:** control - stage, depth, weather, pressure.
- **After:** the satisfaction of a drought-proofed field, or the scramble of a freeze.
- **Peak and ending:** the freeze countdown before winterisation is the peak; the harvest comparison with dry land is the ending.
- **Feeling to remove:** the helplessness of watching a countdown with no action attached.

## Juice and feedback moments

- **Irrigation runs** (level 2): soil moisture rises and stress falls with the water-used line; reduced motion: instant values; sound: none.
- **Winterisation confirmed** (level 2): the pivot panel flips to protected and the countdown clears; reduced motion: instant state change; sound: none.
- **Burst pipe** (level 2): the alert shows affected acres with a repair action; reduced motion: static alert; sound: optional knock with a visual equivalent (never a klaxon).

## Open questions

- Should the water right ever be denied, or always obtainable at a price?
- How does a student learn stage-specific depths without feeling quizzed, given the engine publishes only one stage today?
- Is the freeze date fixed, forecast or both, and how much of the uncertainty should the countdown show?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why A+ irrigated ground costs more than dry land.
- [ ] The right, its status and the next step are visible before irrigation.
- [ ] Depth is bounded, unit-labelled and defaulted to the stage recommendation; water used is shown against the allowance.
- [ ] The winterisation deadline is visible and paired with a verb or an explicit unavailability note.
- [ ] A burst pipe is an actionable repair, not a silent loss.
- [ ] Purchase, sale and water costs settle exactly once.
- [ ] Rejections are specific, non-destructive and carry a visible reason.
- [ ] One dialog shell; no right id, stage code or tool name on a player surface.
- [ ] An irrigation receipt repeats water used and stress before→after; the freeze date is labelled fixed or forecast.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names "irrigation is unavailable while the water right is pending".

## Core dependencies (out of scope)

- Parcel catalog values, water-right rules, irrigation physics, soil moisture, stage weights, pivot failure and frost dates are engine-owned (`src/farmbench/engine/water-rights.ts`, `water-plan.ts` are read-only context).
- A `winterise` catalog verb, a pivot-coverage grid and per-stage recommended depths require engine/catalog additions; this report does not design around their absence.
- A+ rent multipliers, auction bids and NAV are engine scoring; the sale quote can only display settled values.
- Setback and water-permit rules around the pivot are engine/community rules.
