# High-input premium flower farmer (protected, irrigated, contracted stems) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/94-high-input-flower-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - protected structures, greenhouse climate, transplant batches, irrigation scheduling, hive siting and specialty contracts all exist as Manual tools or engine state, but Guided Farm has no Structure card, batch cards, irrigation strip, pollination card, contracted florist panel or payback drawer.

## What the prompt asks for

- See the protected enterprise before committing capital: covered acres, climate and humidity, bloom alerts, fitting crops and the next enabling step.
- Raise and place strong transplants with a date, an expiry and a visible establishment bonus.
- Build protection, run a nightly vent/heat/closed climate with an energy bill, and see a frost buffer working.
- Irrigate and fertigate on purpose, with charges that change live quality and yield factors rather than only a log line.
- Pollinate the bloom with sited hives, a pollination factor that changes stem set or grade, and a spray-in-bloom warning.
- Cut premium, grade and cool repeatedly.
- Honour florist contracts with standing, delivery windows, paperwork, receivables and a settled price.
- Do the payback math honestly: supported versus profitable, with no claimed payback without evidence.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Structure read: covered acres, climate, humidity, energy | partial | partial | partial | `get_protected_structure_status` (`src/farmbench/tools/registry/crop-animal-expansion.ts:233-250`); greenhouse observation on the field (`src/farmbench/engine/observe.ts:1208-1220`) is flattened into the generic field detail (`src/_astro/src/components/game/field-desk.tsx:120-135`); no Structure card |
| Set climate regime and see the nightly energy cost | partial | partial | no | `manage_greenhouse` climate action (`src/farmbench/tools/registry/greenhouse.ts:44-120`); energy factor and nightly settlement (`src/farmbench/engine/greenhouse-climate.ts:291-300,460`); no regime dialog, cost-per-night preview or running spend |
| Raise and plant transplant batches | no | partial | no | `raise_transplants` and `plant_transplants` (`src/farmbench/tools/registry/crop-animal-expansion.ts:845-920`); batch state (`src/farmbench/engine/transplants.ts:69-193`); no batch card, cells, expiry or establishment bonus in the UI |
| Build protection and post capital to NAV | partial | partial | no | `build_structure` (`src/farmbench/tools/registry/structures.ts:345`); protected structures and profiles (`src/farmbench/engine/protected-cultivation.ts:16-73`); no structure build flow from the flower desk |
| Irrigate and fertigate with a live factor delta | partial | partial | partial | Generic `irrigate` (`src/_astro/src/game/action-catalog.ts:125-134`); `schedule_irrigation` (`src/farmbench/tools/registry/crop-animal-expansion.ts:293`); no "what this changes" line for water, nutrient or quality factors |
| Site hives and see the pollination factor | no | partial | no | `assess_hive_siting` (`src/farmbench/tools/registry/quotes.ts:1167`); pollination factor and hive need (`src/farmbench/engine/observe.ts:860-861,1132-1135`); no pollination card |
| Premium cut, grade and cool | no | partial | partial | Flower gate and `FL-` lot (`src/farmbench/tools/registry-work-order-harvest.ts:279-298`, `src/farmbench/engine/crop-completion.ts:1535`); grade ladder (`src/farmbench/engine/flower-quality.ts:55-79`); cooler gate (`src/farmbench/engine/infrastructure-assets.ts:435-475`); no cut panel |
| Florist contracts: grade, window, standing, receivable | partial | yes | partial | `sign_specialty_contract` and `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:372,811`); generic contract rows on the market desk (`src/_astro/src/components/game/market-desk.tsx:39-45`); no contracted-florist panel |
| Payback drawer | no | no | no | No capital-to-date, energy-to-date or revenue-recognition aggregation for a structure; the flower budget only totals the enterprise (`src/_astro/src/components/game/finance-desk.tsx:727-766`) |
| Warnings: frost, humidity disease band, bloom spray, delivery, cooler | partial | partial | partial | Greenhouse alerts (`src/farmbench/engine/greenhouse-climate.ts:399-460`); flower cooler alerts (`src/farmbench/engine/observe-alerts.ts:2448-2477`); generic contract deadlines; no combined premium-flower warning card |
| Keyboard path, units, no colour-only, reduced motion, plain copy | partial | partial | no | Generic focus-trapped dialog (`src/_astro/src/components/game/action-dialog.tsx:52`); no greenhouse, pollination, fertigation or payback glossary terms (`src/_astro/src/game/glossary.ts:12-480`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- No Flower desk and no Structure card: protected acres, regime, indoor/outdoor temperature, humidity band, frost buffer and energy today are scattered across a generic field detail and a Manual tool.
- The climate dialog does not exist; a player cannot see `heat 18C, vents closed - 46 kWh` before setting it, and no running energy spend is shown.
- Transplant batches have no card: cells used, capacity, expiry and establishment bonus are engine data (`src/farmbench/engine/transplants.ts:69-193`) with no UI.
- Irrigation and fertigation show no "what this changes" factor delta; the charge appears only in the result or ledger.
- There is no pollination card; hive placement and the pollination band (`src/farmbench/engine/observe.ts:1132-1135`) are invisible, and the bloom-spray hive warning lives only in pest triage (`src/_astro/src/components/game/pest-triage-wizard.tsx:27,194-199`).
- Contract terms, delivery countdown and receivables have no flower-specific panel; the generic contract row does not state grade spec or readiness.
- No payback drawer exists, so the prompt's central honesty rule ("never claim payback without evidence") has nothing to render.
- No glossary entries for fertigation, pollination factor, standing or payback, and no flower codes in `language.ts` (`src/_astro/src/game/language.ts:3-40`).

## Proposed UX

- **Flower desk, Structure tab:** one card with `Covered 2.4 ac`, a regime chip `Heat 18C - vents closed`, indoor/outdoor temperature, humidity with a comfort band, frost buffer when relevant, and `Energy today $18`. A secondary `Change regime` opens a small dialog with a per-night cost estimate and a `cheaper regime` link.
- **Batch shelf:** horizontal cards, one per transplant batch: crop, sown date, `38 of 50 cells`, `expires in 2 days`, and a `Plant` primary that states `+8% establishment`. Expired batches turn amber with `Plant now` or `Discard`.
- **Irrigation strip:** soil moisture, water available, last fertigation, and one line per action: `Irrigate 0.4 ac-in -> moisture +6%, $22` or `Fertigate 40 lb/ac -> nitrogen factor up, $62`; an honest `No modeled effect` when the engine publishes none.
- **Pollination card:** hives placed, bloom activity, `Pollination factor 1.12 (band: 1.05-1.18)`, and a red-worded `Spray in bloom - hives active` note with the wait date.
- **Contracted florist panel:** one row per contract with grade spec, quantity, delivery window countdown, standing, documents and the receivable after delivery; a `Not ready: grade B, contract asks A` state with the gap and options.
- **Payback drawer:** capital spent, energy to date, irrigation and pollination cost, revenue recognized, and a bar labeled `Not yet demonstrated` until settled revenue exceeds cost; estimate rows are visually distinct from settled rows.
- **Empty state:** "No protected structure yet. Building one costs capital and posts to NAV; the climate runs at night."
- **Primary flow:** Structure tab -> read the card -> set a regime with its nightly cost -> plant a batch -> irrigate with the factor delta -> site hives at bloom -> cut and cool -> open the contract -> read readiness -> deliver -> open Payback and read settled versus estimate.

## Data and server needs

- A `protected` slice in `DeskViews` with covered acres, structure kind, climate mode, setpoints, humidity, frost buffer, energy today and condition, built from `protectedStructures` (`src/farmbench/engine/protected-cultivation.ts:150-216`) and the field greenhouse observation.
- A per-night energy estimate before a regime is set; if the engine cannot publish it, the dialog shows `cost posts at night` (`src/farmbench/engine/greenhouse-climate.ts:291-300`).
- Transplant batch rows: crop, cells used and capacity, sown date, expiry and establishment bonus (`src/farmbench/engine/transplants.ts:69-193`).
- Pollination factor as a band plus hives placed and bloom-spray risk, from the field observation (`src/farmbench/engine/observe.ts:860-861,1132-1135`).
- Contract terms: grade spec, quantity, delivery window, standing, documents and receivable, from the specialty-contract state behind `sign_specialty_contract`/`settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:372,811`).
- Payback math: capital, energy, water, pollination and recognized revenue per structure, with estimate and settled tags.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`); contract odds must be published as a band, not a seed.

## Accessibility

- Keyboard path: Flower desk -> Structure tab -> Change regime -> Review -> Confirm, with focus trapped and restored (`useFocusTrap`, `src/_astro/src/components/game/action-dialog.tsx:52`).
- No colour-only climate or risk: regime, humidity band, bloom, standing and contract readiness each carry an icon and a word.
- Units always: `18C`, `62% humidity`, `46 kWh`, `$62`, `1.12 factor`, `40 bunches`, `14 days`.
- The payback drawer has a text summary and a table toggle; the batch shelf is a list, not a strip of unlabeled tiles.
- Reduced motion stops structure and count-up animations; numbers are final.
- 8th-grade copy; glossary entries for fertigation, pollination factor, standing, receivable and payback on first use.

## Player mental model and learnability

- **Prerequisites:** a structure changes temperature and humidity; plants need water, nutrients and pollinators; contracts promise a grade and a date.
- **Likely misconception:** that every paid input automatically raises the grade. The correction is the "what this changes" line and the payback drawer, which credit an input only when the engine's factor actually moved.
- **First success:** a batch planted into a structure and then sold at a premium as the first bunches.
- **Teaching order:** the structure and its energy bill, then transplants, then irrigation, then hives at bloom, then premium cutting and cooling, then contracts.
- **Safe practice:** practice mode; climate changes are reversible; contracts are inspected before signing.

## Usability risks

- **Nightly energy is a surprise** - prevention: the climate dialog shows cost per night and running spend; recovery: a cheaper regime with its trade-off.
- **A pollination factor is trusted as a grade promise** - prevention: the factor is a band and the grade is shown after the cut; recovery: the grade distribution.
- **A contract delivery is missed silently** - prevention: delivery windows sit on the card with a countdown and a readiness check; recovery: a shortfall action with standing consequences.
- **Payback is claimed too early** - prevention: the drawer says `Not yet demonstrated` until settled revenue exceeds cost; recovery: settled-versus-estimate markers.

## Emotional experience and pacing

- **Before:** ambition and a little nervousness about capital.
- **During:** the controlled pleasure of tuning a climate and seeing the crop answer; tension around delivery dates.
- **After:** pride at a fulfilled contract; a sober beat when a grade misses.
- **Peak and ending:** the peak is the first contract delivered at grade and paid; the ending is the payback drawer finally turning positive. Remove the feeling of spending blind: every dollar shows what it bought.

## Juice and feedback moments

- **Structure completed** (level 3): the structure footprint fills on the map and the climate panel unlocks; reduced motion: static footprint; sound: a low warm tone, opt-in.
- **Hives placed** (level 2): a small hive icon settles in the bloom zone and the pollination band moves; reduced motion: static icon; sound: a soft hum, opt-in.
- **Premium cut graded** (level 2): the grade bar settles into the premium band with the bunch count; reduced motion: final numbers; sound: a snip, opt-in.
- **Contract delivered** (level 3): the contract row closes with a seal and the receivable appears; reduced motion: static seal; sound: a confident chime, opt-in.

## Open questions

- Does a student understand a pollination factor as a multiplier on stem set, or is a simple "more bees, better grade" story enough?
- Should the climate panel show a nightly energy forecast before the first night, or only the bill after?
- Is a payback drawer motivating or discouraging in season one?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The structure card shows covered acres and today's climate regime before any capital is committed.
- [ ] A transplant batch shows its cells, capacity and expiry, and is consumed once on planting.
- [ ] A climate regime shows its nightly energy cost before it is set, and the cost posts to the ledger.
- [ ] Irrigation and fertigation show a charge and the live factor they change, or an honest "no modeled effect".
- [ ] Hive siting shows the pollination factor and a bloom-spray risk before the spray.
- [ ] A cut mints a lot with provenance and the stand stays open for repeat cuts.
- [ ] A contract shows grade, quantity, delivery window, standing and documents before signing.
- [ ] The payback drawer separates settled revenue from estimates and never claims payback without evidence.
- [ ] Each stage (orientation, transplants, protection, irrigation, pollination, cutting, contracts) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Heat-stress rules for bloom, pollination sensitivity, protected yield factors, energy pricing and contract settlement are engine models; the UI displays their results.
- Whether a flower pollination seam exists beyond generic crop pollination is engine/catalog truth; the UI shows the nearest owner and an honest gap note.
- Cooler capital, shelf life and NAV buckets for flower assets are catalog/engine truth.
- If the engine cannot publish a per-night energy estimate, the dialog shows "cost posts at night" instead of a guess.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; workspace tabs; ~75 code sentences.
- **Still open:**
  - No Flower desk and no Structure card: protected acres, regime, indoor/outdoor temperature, humidity band, frost buffer and energy today are scattered across a generic field detail and a Manual tool.
  - The climate dialog does not exist; a player cannot see `heat 18C, vents closed - 46 kWh` before setting it, and no running energy spend is shown.
  - Transplant batches have no card: cells used, capacity, expiry and establishment bonus are engine data (`src/farmbench/engine/transplants.ts:69-193`) with no UI.
  - Irrigation and fertigation show no "what this changes" factor delta; the charge appears only in the result or ledger.
  - There is no pollination card; hive placement and the pollination band (`src/farmbench/engine/observe.ts:1132-1135`) are invisible, and the bloom-spray hive warning lives only in pest triage (`src/_astro/src/components/game/pest-triage-wizard.tsx:27,194-199`).
  - Contract terms, delivery countdown and receivables have no flower-specific panel; the generic contract row does not state grade spec or readiness.
  - No payback drawer exists, so the prompt's central honesty rule ("never claim payback without evidence") has nothing to render.
  - No glossary entries for fertigation, pollination factor, standing or payback, and no flower codes in `language.ts` (`src/_astro/src/game/language.ts:3-40`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
