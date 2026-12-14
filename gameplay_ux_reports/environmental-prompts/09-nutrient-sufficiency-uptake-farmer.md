# Nutrient sufficiency and uptake - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/09-nutrient-sufficiency-uptake-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk draws N/P/K gauges and a pH gauge, and the engine already computes Liebig sufficiency and GDD-shaped uptake, but the dashboard never shows sufficiency, the stage demand curve, the limiting nutrient, itemized product units or a harvest export ledger, so the student cannot tell feeding from guessing.

## What the prompt asks for

- Read N, P, K and pH per field before any decision, with pH shown as an availability factor rather than a bare number.
- Convert a fertilizer product into nutrient units in the soil, with N, P and K itemized.
- Follow the crop's uptake demand over thermal time, stage by stage, with the cumulative draw visible.
- See the limits: suboptimal sufficiency or pH reduces growth and yield, and the cap is attributed to the nutrient that caused it.
- Time applications before the demand curve outruns the pool, with a preview of the sufficiency change.
- Settle the export: harvested nutrient removal reconciled against applied and remaining pools in the recap.
- Provide a Nutrition tab with three sufficiency gauges, a pH factor card, a stage demand chart, an uptake progress line, a Fertilize planner and a harvest export card.
- Keep Manual field-status and soil-report forms plus the fertilize work order usable, with field pickers, product, rate and the nutrient units the product carries.
- In the AI cockpit, show soil, uptake and fertilize calls, the sufficiency and pool deltas returned, and any rejected call with its code.
- Never hide which nutrient is limiting, the pH factor, or the gap between demanded and taken up.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| N/P/K pools and pH before a decision | partial | partial | no | Nitrate, ammonium and active organic N are published (`src/farmbench/engine/observe-views.ts:2829-2833`); pH is projected beside lime status (`src/farmbench/engine/observe-alerts.ts:3294-3295`); P/K pools are not on the field observation at all. `CropInputsCard` gauges read analytes if present (`src/_astro/src/game/input-plan.ts:204-254`; `components/game/crop-desk.tsx:344-384`) |
| pH as an availability factor | partial | partial | no | The pH gauge shows value, target and a lime lag note (`crop-desk.tsx:388-399`; `input-plan.ts:263-345`); no per-nutrient availability multiplier or plain-words effect |
| Sufficiency gauges with band and "limiting" label | partial | partial | no | Gauges show a value, a target band and one `low`/`high` badge (`crop-desk.tsx:344-380`); sufficiency itself is computed in the engine (`src/farmbench/engine/crop-nutrients.ts:221-265`) and never published, and the badge is not per-nutrient |
| Product nutrient units itemized | no | no | no | `TurnContext.products` carries only `productId`, `name`, `category` (`src/_elysia/app/src/sessions/observation.ts:1168-1175`); composition lives engine-side (`src/farmbench/engine/fertilizer.ts:8,81`) |
| Stage demand curve and cumulative uptake | partial | partial | no | `nutrientUptakeKgHa` is published (`observe-views.ts:3300-3308`) beside stage and GDD (`observe-views.ts:2748-2778`); no chart or demand shape is rendered |
| Limiting-nutrient yield attribution | no | no | no | `nutrientQuality` is the minimum sufficiency times burn factors (`crop-nutrients.ts:298-309`); the field `explain.yieldLimiters` (`src/farmbench/engine/observe.ts:850-862`) never names a nutrient and no UI reads it |
| Fertilize planner with sufficiency preview | partial | partial | no | The chore exists (`src/_astro/src/game/action-catalog.ts:96-104`); the tool already explains staged N passes and incorporation (`src/farmbench/tools/registry/field-work.ts:588-601`); the dialog preview is a generic dry-run, with no gauge movement |
| Harvest export card and ledger | partial | partial | no | Uptake is published and harvest lots are listed (`crop-desk.tsx:569-733`); no export line and no applied-versus-remaining reconciliation, and the recap has no nutrient ledger (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty state | no | no | no | `CropInputsCard` shows only "No fields reported" (`crop-desk.tsx:340-342`) |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No Nutrition tab.** `CropDesk` is one long scroll of catalog, guide, rotation, field conditions, stone planner, stand, performance, inputs, bins and records (`src/_astro/src/components/game/crop-desk.tsx:735-1343`); there is no per-field nutrition panel, so gauges sit far from the decision that uses them.
- **Sufficiency is engine-private.** The engine computes a per-nutrient sufficiency each tick (`crop-nutrients.ts:221-265`) and folds it into `nutrientQuality`, but the observation publishes only pools and uptake, so the gauge can show a number without saying "this is enough".
- **P/K are invisible.** Only the runoff kg/ha (`observe-views.ts:3004-3007`) and uptake (`3300-3308`) reach the client; the soil P/K pools the gauges would read are missing, so the P and K gauges are routinely empty.
- **The demand curve has no shape.** A student sees one cumulative uptake number, never the beta-shaped daily demand that peaks mid-season (`crop-nutrients.ts:192-265`), so "apply early and once" looks rational.
- **The limiting nutrient is never named.** `nutrientQuality` takes the minimum (`crop-nutrients.ts:298-309`), but no surface says `N is limiting`, and the pH card does not connect to it.
- **Products do not carry units.** The fertilize form asks for a product and a rate; nothing tells the player that a bag is kg of product versus kg of N, and the journal repeats only the tool message.
- **No export ledger.** Nutrient removal at harvest is not reconciled against applied and remaining pools, so the loop never closes.
- **No glossary terms** for sufficiency, uptake or nutrient units; `glossary.ts` covers GDD, moisture and grade but not nutrition (`src/_astro/src/game/glossary.ts`).

## Proposed UX

- **Crop desk gains a Nutrition tab** per field (Summary | Nutrition | Water | Light), with the field selector pinned at the top and the tab remembered per field. Only the gauges are always visible; the chart and ledger open on demand.
- **Three sufficiency gauges:** `N 62% · adequate`, `P 38% · deficient`, `K 71% · adequate`, each with a four-segment band (deficient, adequate, ample, excess) and the lowest one labelled in text - `P is limiting` - never by colour alone. A footer line explains "sufficiency is how much the crop can get of what it needs".
- **pH factor card:** `pH 5.4` on a band marker, then one plain sentence - "pH 5.4: phosphorus availability reduced" - and a `Lime` link that opens the lime order. When pH is in band the card says so in one line.
- **Stage demand chart (one layer down):** thermal time on the x-axis, daily demand as a curve, cumulative uptake as a filled area, the stage marker `you are here · V8`, and the gap between demanded and taken up shaded when the pool ran short. Axes carry units (degree-days, kg/ha).
- **Uptake progress line:** expected cumulative uptake against actual, with the gap labelled `18 kg N/ha not met` and the reason (pool empty, pH, stage).
- **Fertilize planner:** product cards itemize `Urea 46-0-0 · 100 kg product = 46 kg N`, the cost, and a preview of each gauge's expected move with an `estimate` tag; the preview warns when the product carries no K instead of silently leaving it flat.
- **Harvest export card:** `Grain removed: 92 kg N, 18 kg P, 24 kg K · Residue removed: 21 kg N ...` and the recap ledger `Applied 120 N · Uptake 96 N · Exported 92 N · Remaining pool 34 N`.
- **Warnings as chips, not dialogs:** `N below stage demand`, `pH outside availability band`, `P above ample - leaching risk`.
- **Primary flow:** Crop desk -> pick field -> Nutrition -> read which gauge is limiting -> open the planner -> pick a product -> read the unit itemization and gauge preview -> confirm -> see the journal line `Urea 100 kg on Home: +46 N. N sufficiency 62% -> 81%. pH 5.8 unchanged.` -> later read the export ledger.

## Data and server needs

- Publish per-nutrient sufficiency (`{nitrogen, phosphorus, potassium}` as 0-1) and the limiting nutrient from `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts:192-309`) on the field observation; do not recompute it in the client.
- Publish the soil P and K pools (`field.soil.phosphorusKgHa`, `field.soil.potassiumKgHa`) beside the existing N pools; they exist in the engine (`src/farmbench/engine/soil.ts`) but are not projected (`observe-views.ts:2829-2833`).
- Publish the stage demand shape and cumulative expected uptake per stage from the catalog's uptake profiles (`cropUptakeShapes`, `cropUptakeBaseline`), so the chart is engine data, not a UI curve.
- Add N-P-K composition to `TurnContext.products` - the projection at `observation.ts:1168-1175` drops it today - including the nutrient basis (elemental versus P2O5/K2O) so the planner can say `46 kg N`, not a bag weight.
- The fertilize preview already flows through `PreviewResult` (`src/_elysia/app/src/protocol.ts:1240-1248`); extend its details with `nutrientUnits`, `sufficiencyAfter` per nutrient and `phFactorAfter`.
- Add a nutrient export and pool reconciliation block to the harvest record or `CropDeskView` (`protocol.ts:964-966`) for the recap ledger.
- Keep the MRTN rate recommendation out of the client: the engine marks the P/K response and MRTN band provisional (`crop-nutrients.ts:152-188`) and the prompt deliberately excludes rate math.

## Accessibility

- Keyboard path: Crop desk -> field selector -> Nutrition tab (arrow keys) -> gauge -> planner -> confirm; the chart is focusable and readable as a table alternative.
- Gauges use a fill, a band label and a numeric percent; the limiting nutrient is named in text, not marked by colour alone, and each gauge's `aria-valuetext` reads "phosphorus, 38 percent, deficient, limiting".
- Units are always kg/ha with the element named (`kg N/ha`, `kg P/ha`, `kg K/ha`); pH is unitless and labelled; product weight and nutrient units are never mixed in one row.
- The demand chart has a text summary and a `<table>` fallback; estimates carry a visible tag and a distinct style from settled pool values.
- Reduced motion: the uptake line draws instantly and count-ups snap to the final value; `fb-rise` stays gated by `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-219`).
- Plain copy: "sufficiency" is "how much the crop can get of what it needs", and the beta curve is "the stage shape of demand".

## Player mental model and learnability

- **Prerequisites:** the student knows plants need nutrients and that pH affects availability; the pH gauge and the moisture glossary entry already establish that soil is more than dirt.
- **Likely misconception:** that one big application at planting covers the season. The stage demand chart shows demand peaking mid-season while the pool falls, so timing becomes the visible lesson.
- **First success:** catching a limiting nutrient with an application before the uptake gap opens, and seeing the gauge recover in the journal.
- **Teaching order:** pools -> sufficiency -> pH -> product conversion -> stage demand -> uptake -> export, each taught on the crop the player already grows.
- **Safe practice:** Practice mode; every application is previewed, and an over-application shows the excess band without a hidden penalty.

## Usability risks

- **The player chases the biggest gauge** - prevention: the limiting nutrient is named and the others are labelled ample or excess; recovery: the yield attribution names the actual cap.
- **pH is ignored** - prevention: the pH card states the availability effect in words whenever it limits; recovery: the lime order path is one click away.
- **Product units are confused with product weight** - prevention: the product card shows both kg of product and kg of N-P-K; recovery: the journal repeats nutrient units, not bag weight.
- **Sufficiency and yield projections look exact** - prevention: they carry an estimate tag and the measured pool they use; recovery: the recap reconciles projected and settled yield.
- **An application is booked on a field that cannot absorb it** - prevention: the planner names the next trafficable window when the field is too wet; recovery: the order can be rescheduled.

## Emotional experience and pacing

- **Before:** attention - the crop is growing and the gauges are moving.
- **During:** a satisfying puzzle while matching product, rate and stage, with the chart keeping the answer visible.
- **After:** either the relief of an adequate gauge at the right stage, or a useful lesson from a gap that the export ledger explains.
- **Peak and ending:** the peak is the demand chart and the uptake line converging at the reproductive stage; the ending is the export ledger. Remove the sense that nutrients are a slot machine: every gauge has a cause.

## Juice and feedback moments

- **Uptake line advances** (level 2): the filled area grows to the stage marker and the limiting gauge ticks; reduced motion: final line and gauge; sound: none.
- **Application settles** (level 2): the three gauges move to their new values and the planner's preview collapses into the receipt; reduced motion: final gauges; sound: one spreader pass, opt-in.
- **pH response returns** (level 3, milestone): the pH band marker slides into the availability zone and the phosphorus note clears; reduced motion: final marker; sound: a soft lime spread, opt-in.

## Open questions

- Are three gauges readable at once, or should only the limiting nutrient lead with the others collapsed?
- Should the demand curve use thermal time or plain growth stages for a student who has not met degree-days yet?
- How much of the export ledger belongs in the guided flow versus the season recap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] N, P and K pools and pH are visible before an application.
- [ ] A product's nutrient units are itemized and visibly added to the pool.
- [ ] The stage demand curve and cumulative uptake are shown over thermal time.
- [ ] A limiting nutrient or pH factor is attributed to the growth or yield cap.
- [ ] Harvest export is reconciled against applied and remaining nutrients.
- [ ] Any uptake or sufficiency value the engine does not publish shows an honest unavailable state.

## Core dependencies (out of scope)

- Nutrient sufficiency, pH quality, uptake shapes, cumulative uptake and yield potential are engine systems (`src/farmbench/engine/crop-nutrients.ts`); the UI displays their values.
- Fertilizer product composition and nutrient application remain engine authority (`src/farmbench/engine/fertilizer.ts`).
- Harvest nutrient export and yield settlement remain engine authority.
- MRTN rate bands and price-ratio recommendations are engine economics marked provisional (`crop-nutrients.ts:152-188`); the UI must not reproduce the rate math.


## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No Nutrition tab.** `CropDesk` is one long scroll of catalog, guide, rotation, field conditions, stone planner, stand, performance, inputs, bins and records (`src/_astro/src/components/game/crop-desk.tsx:735-1343`); there is no per-field nutrition panel, so gauges sit far from the decision that uses them.
  - **Sufficiency is engine-private.** The engine computes a per-nutrient sufficiency each tick (`crop-nutrients.ts:221-265`) and folds it into `nutrientQuality`, but the observation publishes only pools and uptake, so the gauge can show a number without saying "this is enough".
  - **P/K are invisible.** Only the runoff kg/ha (`observe-views.ts:3004-3007`) and uptake (`3300-3308`) reach the client; the soil P/K pools the gauges would read are missing, so the P and K gauges are routinely empty.
  - **The demand curve has no shape.** A student sees one cumulative uptake number, never the beta-shaped daily demand that peaks mid-season (`crop-nutrients.ts:192-265`), so "apply early and once" looks rational.
  - **The limiting nutrient is never named.** `nutrientQuality` takes the minimum (`crop-nutrients.ts:298-309`), but no surface says `N is limiting`, and the pH card does not connect to it.
  - **Products do not carry units.** The fertilize form asks for a product and a rate; nothing tells the player that a bag is kg of product versus kg of N, and the journal repeats only the tool message.
  - **No export ledger.** Nutrient removal at harvest is not reconciled against applied and remaining pools, so the loop never closes.
  - **No glossary terms** for sufficiency, uptake or nutrient units; `glossary.ts` covers GDD, moisture and grade but not nutrition (`src/_astro/src/game/glossary.ts`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
