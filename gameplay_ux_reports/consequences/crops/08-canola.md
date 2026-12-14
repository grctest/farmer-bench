# Canola - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/08-canola.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - canola plants, crusts, stresses, harvests and sells through the generic Crop desk, and the engine already models the 0.65 stand, canola pod shatter, `fs25_boosted` pollination and the two-year rotation interval, but the dashboard has no canola field page, fine-seed card, crust-break action, hive card, shatter card or explicit "no legume credit" statement - and the field card actively suggests a legume credit after soybeans.

## What the prompt asks for

- A canola field page: stand near 0.65, stage, moisture, N and weed pressure.
- A fine-seed planting card: "Seed: 5.5 lb/ac", the expected stand near 0.65, and the shallow-planting note.
- A crust card: crust severity, a break action, and the expected recovery band.
- A hive card: bloom date, hives booked and the pollination band.
- A shatter card: pod condition, wind risk and the Jul 25-Aug 15 window.
- A rotation-credit card that plainly says "No legume credit applies to canola" and names the previous crop.
- A small-seed bin page: moisture, self-heating risk and days held.
- Warnings: frost on seedlings, crust forming, no hives at bloom, pods ripe and windy, bin self-heating.
- Honest labels: projected stand and drydown are estimates; the settled ticket is not.
- A canola empty state: "No canola yet. Plant the tiny-seeded oilseed from the Crops desk; it needs a fine seedbed."
- The 5.5 lb/ac rate and 0.65 stand are shown, not replaced by row-crop defaults, and no phantom legume credit is minted.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Canola field page: stand 0.65, stage, moisture, N, weeds | partial | partial | no | `fieldStress` shows stage, GDD%, soil temp/water, compaction and rain (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`). The stand card shows emerged plants and crust loss (`src/_astro/src/components/game/field-stand-card.tsx:97-125`, `:206-237`), but the 0.65 expected stand, N and weed pressure are absent. |
| Fine-seed card: 5.5 lb/ac, expected stand, shallow note | partial | partial | no | The crop card prints the catalog seed rate and unit (`crop-desk.tsx:230-237`; `src/farmbench/catalog/data/crops/canola.json`). The 0.65 stand fraction is in the catalog but never surfaced, and no shallow-planting note exists. |
| Crust card with a break action and recovery band | partial | partial | no | Crust loss is a stress chip and a stand-card row with a "High crust loss" badge (`crop-plan.ts:90-97`; `field-stand-card.tsx:110-111`, `:187-236`). The only recovery offered is Replant (`field-stand-card.tsx:241-257`). The engine has a post-sowing roll pass that earns a crust-breaking effect (`src/farmbench/tools/registry-work-order-activation.ts:227`), but no frontend action exposes it. |
| Hive card: bloom date, hives, pollination band | no | no | no | The engine carries apiary contracts and pollination contribution (`src/farmbench/engine/bees.ts:380-495`) with a canola `fs25_boosted` band; the UI reads the apiary desk generically (`src/_astro/src/components/game/neighbours-desk.tsx:285-290`). No field-level hive card. |
| Shatter card: pod condition, wind risk, Jul 25-Aug 15 window | partial | partial | no | The engine has a bounded canola shatter curve of up to 25% (`src/farmbench/engine/crop-quality.ts:2075-2093`) and a US No. 2 grade ceiling at 20% shatter (`src/farmbench/engine/crop-completion-harvest.ts:1166-1168`). The harvest-readiness panel shows only stage, GDD% and moisture (`crop-plan.ts:292-351`; `crop-desk.tsx:1095-1142`). |
| Rotation-credit card: "no legume credit", predecessor named | no | no | no | `rotationHint` says "legume N credit possible" whenever the previous crop is a legume, without reading the current crop (`crop-plan.ts:190`, `:238-246`) - the exact misconception the prompt targets. The engine gives canola no credit (`src/farmbench/engine/crop-zones.ts:191-196`, `:1547-1549`) and sets a two-year interval (`crop-quality.ts:1648`). |
| Small-seed bin page: moisture, self-heating, days held | partial | partial | partial | The storage passport shows moisture, holding temp/RH, ventilation, held days and mycotoxin (`src/_astro/src/game/lot-quality.ts:354-452`; `src/_astro/src/components/game/storage-desk.tsx:82-141`), and guidance uses the 10% canola safe band (`lot-quality.ts:648-658`). No self-heating action or cost preview. |
| Warnings: frost, crust, no hives, ripe pods, bin heat | partial | partial | no | Alerts appear as journal text (`crop-plan.ts:365-389`) and `siloHeatingRisk` as a badge (`crop-desk.tsx:1213-1215`); the stand card has a forecast band (`field-stand-card.tsx:133-154`). No hive or shatter warning card. |
| Preview before commit for plant, hive and harvest | partial | partial | partial | `ActionDialog` previews the engine dry-run and ticket (`src/_astro/src/components/game/action-dialog.tsx:133-151`, `:251-354`). The planting preview shows seed cost but not crust risk, and hive booking is not in the catalog. |
| Estimates labelled apart from settled values | no | no | no | Stress chips and harvest reasons print raw numbers (`crop-plan.ts:71-174`, `:292-351`); only the market footer marks final settlement (`src/_astro/src/components/game/market-depth.tsx:207-212`). |
| Canola empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the canola copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- The rotation hint contradicts the crop's truth: `rotationHint` (`src/_astro/src/game/crop-plan.ts:216-247`) reads only the predecessor and prints "legume N credit possible" on a canola field after soybeans, while the engine grants canola nothing (`src/farmbench/engine/crop-zones.ts:1547-1549`).
- The 0.65 stand is unlabelled: the catalog's `typical_final_stand_fraction` never reaches the UI, so the stand card reads a low population as failure instead of the expected canola stand (`field-stand-card.tsx:206-237`).
- Crust recovery is a replant, not a crust break: the only button is Replant this field (`field-stand-card.tsx:241-257`), while the engine's roll-pass crust-breaking effect (`registry-work-order-activation.ts:227`) has no action entry.
- Shatter is invisible until the ticket shrinks: `canolaShatterPct` and its 25% cap (`crop-quality.ts:2075-2093`) and the grade ceiling (`crop-completion-harvest.ts:1166-1168`) are unread by the frontend.
- Pollination is engine-only: the `pollination` limiter and `pollinationPct` are projected (`observe-views.ts:2618-2628`, `:2726-2728`) but no canola screen shows hives or a bloom deadline.
- Self-heating is a passport flag with no action (`lot-quality.ts:444-446`; badge at `crop-desk.tsx:1213-1215`).
- The test-weight gauge is on a 60 lb/bu scale with a warning below 54 (`lot-quality.ts:282-291`), while canola's catalog weight is 50 lb/bu (`src/farmbench/catalog/data/grain-handling.json`) - a permanent false alarm.
- No canola, crust, shatter or self-heating terms in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
- `TurnContext.fields` is `readonly unknown[]` (`src/_elysia/app/src/protocol.ts:1199`), so `crop-desk.tsx:78-98` guesses keys instead of reading a typed contract.
- The Guided season wizard never names the fine seedbed or the expected stand (`src/_astro/src/components/game/crop-season-wizard.tsx:43-152`).

## Proposed UX

- **Canola field page:** header with stage, GDD of 1,100, stand against 0.65, moisture, N and weeds; tabs Home, Plant, Emergence, Pollinate, Harvest, Bin, History.
- **Fine-seed card:** "Seed 5.5 lb/ac" with the expected stand drawn as a 0.65 reference line, a shallow-planting note, and a small seed glyph that fills the tile as it is debited.
- **Crust card:** crust severity band, the expected recovery range, and two actions - Break crust (field work with cost) and Replant - with the difference in the preview. The card stays visible until the stand is settled.
- **Hive card:** bloom date with days to bloom, hives booked, the pollination band and a Book hives action; a bloom-window spray shows the bee hazard and offers Spray outside bloom.
- **Shatter card:** pod condition, wind risk from the forecast band, the Jul 25-Aug 15 window with days left, and "shatter so far: X% (cap 25%)" as an estimate until harvest.
- **Rotation card:** "Previous crop: soybean. No legume credit applies to canola." with the reason in one line ("canola is an oilseed, not a legume") and the N requirement shown in full.
- **Small-seed bin page:** moisture against the 10% line, self-heating risk, mould and days held, with an Aerate or Dry action and cost preview.
- **Primary flow:** farm map → canola tile → field page → crust or no-hives warning → enabling action → preview (seed, cost, stand band) → confirm → journal → lot → gate.

## Data and server needs

- Add a typed `FieldView` (stage, gddFraction, stand, expected stand fraction, crust loss, pollination band, shatter estimate, moisture) instead of `readonly unknown[]` (`src/_elysia/app/src/protocol.ts:1199`).
- Extend the crop catalog projection (`src/_elysia/app/src/sessions/observation.ts:1150-1167`) with the expected stand fraction, planting and harvest windows, price, GDD target and rotation interval.
- Correct `rotationHint` to read the current crop's legume-credit predicate rather than the predecessor alone (`src/_astro/src/game/crop-plan.ts:216-247`); the engine truth is `legumeNCreditForCrop` (`crop-zones.ts:1547-1549`).
- Add a crust-break action backed by the existing roll-pass effect (`registry-work-order-activation.ts:227`).
- Type and consume the canola shatter output (`crop-quality.ts:2075-2093`) and the pollination limiter (`observe-views.ts:2618-2628`).
- Expose hive bookings with bloom dates and costs from the apiary seams (`bees.ts:380-495`).
- Stamp test weight with its per-crop basis on `SaleableLotView` (`protocol.ts:647-677`) so the gauge uses 50, not 60.

## Accessibility

- Keyboard path: farm map field group (`src/_astro/src/components/game/farm-board.tsx:181-234`) → canola field page → action → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Crust, pollination and self-heating are icon plus text, never colour alone; the shatter cap is written as a number.
- Numbers in lb/ac of seed, bu/ac, %, ¢/bu and bu, tabular; the tiny seed rate is always shown in lb, not implied.
- The emergence animation freezes under `prefers-reduced-motion`; the stand finisher is a static table.
- Plain copy for crusting, shatter, self-heating and specialty oil, with first-use glossary tooltips (new entries needed).

## Player mental model and learnability

- **Prerequisites:** small seed needs a fine seedbed; canola is an oilseed, not a legume; hives improve set.
- **Likely misconception:** "following soybeans gives canola the nitrogen credit." The rotation card must say no in plain words, with the reason.
- **First success:** an even emergence from a fine seedbed despite the low 0.65 stand.
- **Teaching order:** fine seedbed → crust → hives → shatter → small-seed storage → specialty sale → rotation interval.
- **Safe practice:** Practice mode with a legume predecessor and a crust event, so both lessons can be seen without a real loss.

## Usability risks

- **A legume credit is assumed from the rotation** - prevention: the credit card reads "none" for canola and names the predecessor; recovery: the N plan shows the full requirement.
- **The 0.65 stand is read as a failure** - prevention: the card labels it the expected stand, not a loss; recovery: the comparison with other crops explains it.
- **Shatter is invisible until the lot shrinks** - prevention: the pod card shows shatter risk before harvest; recovery: the ticket itemises the loss against the 25% cap.
- **Self-heating is discovered at sale** - prevention: the bin page shows heat risk and the airflow action; recovery: dry and keep the discount visible.

## Emotional experience and pacing

- **Before:** precision anxiety - everything about this crop is small and exact.
- **During:** careful emergence checks, then bloom and pod watch.
- **After:** relief at a clean lot, or a wince at the shatter discount.
- **Peak and ending:** the peak is a perfect emergence from tiny seed; the ending is the oilseed ticket. Remove fiddliness without removing precision.

## Juice and feedback moments

- **Fine seed pours** (level 1): the seed counter ticks down 5.5 lb/ac; reduced motion: final number; sound: none.
- **Hives at bloom** (level 2): a hive marker settles at the edge and the pollination band lifts; reduced motion: static marker; sound: soft buzz, opt-in.
- **Shatter warning** (level 2): pods flicker once and the card turns amber with the harvest action; reduced motion: static amber card; sound: one dry rattle, opt-in.

## Open questions

- How can the "no legume credit" rule be taught without a lecture?
- Should crust-breaking be a distinct tool or a replant variant?
- Is the tiny seed rate better understood through the seed tile or through the planting animation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The 5.5 lb/ac seed rate and 0.65 expected stand are shown, not replaced by row-crop defaults.
- [ ] A legume predecessor grants no N credit or rotation bonus, and the card says so.
- [ ] Hives show a boost and a bloom deadline.
- [ ] Crusting and pod shatter are visible before they become a sale discount.
- [ ] A damp lot shows self-heating risk before the sale.

## Core dependencies (out of scope)

- The seed rate, stand fraction, oilseed profile and rotation interval are catalog truth (`canola.json`, `grain-handling.json`).
- Pollination sensitivity, crusting and storage-heating models are engine calibration (`bees.ts`, `crop-quality.ts`).
- The legume-credit predicate, grade discounts and settlement are engine truth (`crop-zones.ts`, `crop-completion-harvest.ts`); the UI displays them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The rotation hint contradicts the crop's truth: `rotationHint` (`src/_astro/src/game/crop-plan.ts:216-247`) reads only the predecessor and prints "legume N credit possible" on a canola field after soybeans, while the engine grants canola nothing (`src/farmbench/engine/crop-zones.ts:1547-1549`).
  - The 0.65 stand is unlabelled: the catalog's `typical_final_stand_fraction` never reaches the UI, so the stand card reads a low population as failure instead of the expected canola stand (`field-stand-card.tsx:206-237`).
  - Crust recovery is a replant, not a crust break: the only button is Replant this field (`field-stand-card.tsx:241-257`), while the engine's roll-pass crust-breaking effect (`registry-work-order-activation.ts:227`) has no action entry.
  - Shatter is invisible until the ticket shrinks: `canolaShatterPct` and its 25% cap (`crop-quality.ts:2075-2093`) and the grade ceiling (`crop-completion-harvest.ts:1166-1168`) are unread by the frontend.
  - Pollination is engine-only: the `pollination` limiter and `pollinationPct` are projected (`observe-views.ts:2618-2628`, `:2726-2728`) but no canola screen shows hives or a bloom deadline.
  - Self-heating is a passport flag with no action (`lot-quality.ts:444-446`; badge at `crop-desk.tsx:1213-1215`).
  - The test-weight gauge is on a 60 lb/bu scale with a warning below 54 (`lot-quality.ts:282-291`), while canola's catalog weight is 50 lb/bu (`src/farmbench/catalog/data/grain-handling.json`) - a permanent false alarm.
  - No canola, crust, shatter or self-heating terms in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
  - `TurnContext.fields` is `readonly unknown[]` (`src/_elysia/app/src/protocol.ts:1199`), so `crop-desk.tsx:78-98` guesses keys instead of reading a typed contract.
  - The Guided season wizard never names the fine seedbed or the expected stand (`src/_astro/src/components/game/crop-season-wizard.tsx:43-152`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
