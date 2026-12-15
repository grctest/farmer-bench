# High-input premium flower farmer (protected, irrigated, contracted stems) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/94-high-input-flower-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Greenhouse board, nursery batches, irrigation and fertilizer tools, a pollination chip with a bee-hazard warning, specialty contract settlement and the flower enterprise budget all exist, but there is no Structure card with covered acres or today's energy, no stand-level pollination factor tied to the cut, no contracted florist panel with documents and delivery windows, and no payback drawer that separates supported from profitable.

## What the prompt asks for

- See the protected enterprise before committing capital: covered acres, climate and humidity, bloom alerts, which crops fit, and the next enabling step.
- Raise and place strong transplants: a dated batch with an expiry, planted once, with the establishment bonus visible.
- Build protection and run the climate: a structure in NAV, a nightly vent/heat/closed regime with an energy bill, and a visible frost buffer.
- Irrigate and feed on purpose: water and fertilizer charges that move live quality or yield factors, not just a log line.
- Pollinate the bloom: hives sited for the bloom, a pollination factor that changes stem set or grade, and a spray-in-bloom warning.
- Cut premium repeatedly, grade into bunches and cool them in a cooler that costs energy and extends life.
- Honour florist contracts: standing, delivery windows, identity paperwork, receivables, and a settled price the player cannot type.
- Do the payback math honestly: a season summary that separates "supported" from "profitable" and never claims payback without evidence.
- Show warnings: frost with the structure off, humidity in the disease band, bloom spray near hives, a delivery due with grade below spec, a full cooler.
- End climate, irrigation, hive and contract actions in an in-place receipt with "Do another".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Structure card: covered acres, regime, energy today, frost buffer | partial | partial | no | Greenhouse houses show mode, setpoint, humidity, disease factor, degree-hours, traps and releases (`field-desk.tsx:293-437`); storage structures show capacity, used, condition and enabling tool (`protocol.ts:1455-1471`); no covered acres, no energy today |
| Climate controls (vent / heat / closed) | partial | yes | no | `manage_greenhouse` is a specialist form with enable/disable/mode/service actions (`greenhouse.ts:44-80`, `action-catalog.ts:2674-2701`); the board renders its button only when the action is present (`field-desk.tsx:353-357`) |
| Frost buffer visible when relevant | partial | partial | no | Unmanaged structures keep a flat frost buffer (`greenhouse.ts:49`); field microclimate shows the frost-pocket offset (`field-desk.tsx:1284-1292`); no stand-level frost forecast with the structure off |
| Transplant batches: date, expiry, cells, plant once, establishment bonus | yes | yes | no | Nursery card shows batch id, plugs, health, window, tonight's low, establishment gauge and a plant button (`nursery-card.tsx:113-266`); `raise_transplants` and `plant_transplants` are curated (`action-catalog.ts:1568,1579`); stand credit reconciliation (`nursery-card.tsx:321-345`) |
| Irrigation with moisture update | yes | yes | no | `irrigate_field` (`action-catalog.ts:252-258`); field water board with soil-water band, ponding and drainage (`field-desk.tsx:1192-1300`); `schedule_irrigation` is a specialist form (`crop-animal-expansion.ts`) |
| Fertigation with a live factor and cost | partial | yes | no | `fertilise_field` with rate in lb/ac and stage (`action-catalog.ts:225`, `action-fields.ts:568-575`); nutrient plan in the Crop desk (`crop-desk.tsx:1330-1370`); no live yield-factor readout in the form |
| Pollination card with factor and bloom-spray risk | partial | partial | no | Field status publishes `pollination.factor`, `shortfallPct`, `requiredHivesPerAcre`, `bloomSprayHiveRisk` and `enablingTool` (`observe-alerts.ts:4056-4078`), rendered as a Pollination chip (`crop-plan.ts:267-290`); apiary Pollination tab shows overlap and settlement risk (`apiary-desk.tsx:659-700`); hive siting assessment is a read-only specialist tool (`quotes.ts:1164-1187`) |
| Repeat cut, grade, cool | partial | yes | no | Cut counter and stand reset (`crop-completion.ts:1413-1414,1603-1635`); Florist bench grade mix, ladder, shelf by grade and cooler strip (`florist-bench.tsx:76-134,381-456`); whole-field lot has no cut number (`crop-completion.ts:1581`) |
| Contracted florist: standing, window, documents, receivable | partial | yes | no | `settle_specialty_contract` is curated (`action-catalog.ts:775-783`); the florist programme terms, documents, slot and shortfall charge are engine text (`specialty-contracts.ts:999-1032`); receivables list in the contract book (`contract-book.tsx:254-270`) with no flower contract panel | 
| Payback drawer separating supported from profitable | partial | yes | yes | Flower enterprise panel with revenue, cost, margin, per-crop cuts and cost stack (`finance-desk.tsx:1390-1429`); no capital-versus-revenue payback view |
| In-dialog receipt with posted kWh and dollars | partial | partial | no | Generic receipt with up to four money lines and a seal (`action-dialog.tsx:884-940`); no kWh line and no factor that moved |
| Deal visible before commitment | partial | partial | no | Generic preview (`action-dialog.tsx:435-505`); no nightly energy estimate, cash after, or grade/window odds |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists.

## Gaps

- **The protected structure is half-visible.** The board reads climate and disease but not covered acres, capital, NAV, tonight's energy or the frost buffer it is buying (`field-desk.tsx:293-437`); the cooler's energy posts to the ledger (`market-system.ts:557`) and is summarised only as a season cost in the flower budget (`finance-desk.tsx:1390-1429`).
- **The climate form is generic.** `manage_greenhouse` renders through the specialist fallback with no current-regime default, no bounded vent or temperature control, and no per-night cost preview (`action-catalog.ts:2674-2701`).
- **Pollination is advisory, not a lever.** The factor is a settled chip (`crop-plan.ts:267-290`), the siting tool is read-only (`quotes.ts:1164-1187`), and no surface lets a player compare hive counts before committing a cut.
- **The florist contract has no home.** Settlement is a curated action, but signing, documents (`grade_certificate`, `variety_record`, `delivery_slot`, `cool_holding_log`), delivery windows and shortfall charges live only in tool text (`specialty-contracts.ts:999-1032`) and the generic contract book (`contract-book.tsx:21-23,254-270`).
- **Payback is a margin, not a payback.** Capital for the structure, cooler, lines and hives is never set against settled revenue, so "supported" and "profitable" cannot be told apart.
- **No energy preview anywhere.** The climate and cooler dialogs cannot show tonight's cost or cash after, though the cooler spec publishes energy and handling per day (`infrastructure-assets.ts:387-388`).
- **The premium cut has no flower surface of its own.** The stand card shows cuts and GDD, the bench shows the lots, and the premium grade story is split between them (`field-stand-card.tsx:573-590`, `florist-bench.tsx:76-134`).
- **Contract delivery warnings are thin.** No countdown or readiness check on a florist delivery appears in Guided; only the generic contract rows do.
- **No flower-specific hints.** `suggestions.ts`, `hints.ts` and `tutorial.ts` do not mention the protected-flower loop.

## Proposed UX

- **Structure card (always visible):** covered acres, capital and NAV chip, today's regime icon (`Vent` / `Heat` / `Closed`) with indoor and outdoor temperature, humidity against a comfort band, `Frost buffer +2 °C` when relevant, `Energy today $12.40`, and `Set climate` as the single primary. A second line reads `Next: soil test` when the structure is unmanaged.
- **Set climate dialog:** bounded vent `0-100%`, target `18 °C` with a `C` unit, three regime presets with the current one preselected, and a preview block `Tonight: 46 kWh, about $9.20; cash after $1,240` plus the frost or humidity consequence. The receipt posts `46 kWh · $9.20` and the factor that moved.
- **Batch cards:** date, cells of capacity, days to expiry, tonight's band, the establishment estimate with an `estimate` marker, and `Plant batch` with the bonus stated. An expiring batch turns amber with "Plant it or lose it".
- **Irrigation strip:** soil moisture, water available, last fertigation, and a one-line "what this changes" per action, with the charge shown before commit.
- **Pollination card:** hives placed, bloom activity, `Pollination 112% of set` or `no hives sited` (never a neutral 1.0), the bee-hazard note when a spray is planned, and `Site hives` / `Assess a site` as the enabling pair.
- **Contracted florist panel:** each contract with grade, quantity, delivery window and countdown, standing, document chips (`grade certificate`, `variety record`, `slot`, `cool log`) each filed or missing, the receivable once delivered, and a shortfall warning before a delivery is missed.
- **Payback drawer:** capital spent, nightly energy to date, irrigation and pollination cost, revenue recognised, and a payback bar that stays `not yet demonstrated` until settled revenue exceeds cost. Every row is marked `estimate` or `settled`.
- **Primary flow:** Flower desk -> Structure card -> set climate -> plant batch -> irrigate -> read the pollination chip -> cut -> grade and cool -> deliver the contract -> open Payback.
- **Progressive disclosure:** the structure card and the next enabling action stay visible; batches, irrigation, pollination, contracts and payback are drawers.

## Data and server needs

- Add covered acres, structure capital, NAV bucket, condition, energy and handling per night, and the frost buffer to the greenhouse projection (`greenhouse.ts`, `field-desk.tsx:293-437`).
- Surface `get_protected_structure_status`, `get_climate` and `manage_greenhouse` as curated actions with bounded fields, defaults from the current regime and a dry-run preview.
- Publish the pollination factor, hive count and required hives per acre on the stand card, not only the field chip (`observe-alerts.ts:4056-4078`), and the nearest-neighbour and drift factors from the siting assessment.
- Publish the florist programme's documents, delivery slots, premium, shortfall charge and grade gate from `specialty-contracts.ts:999-1032`, with document state per contract.
- Project the payback rows from the flower enterprise budget (`flower-enterprise.ts:792-966`) plus capital from structures and lines, with `estimate|settled` per row.
- Surface cooler capacity, held bunches and the refusal reason (`infrastructure-assets.ts:435-530`) next to a cut.
- Keep `redactSeeds` unchanged.

## Accessibility

- Keyboard path: Flower desk -> Structure card -> `Set climate` -> preview -> confirm, focus trapped and restored (`action-dialog.tsx:217`).
- Regime, humidity band, bloom, grade and standing each carry an icon and a word, never colour alone.
- Units always with tabular figures: `18 °C`, `62% humidity`, `46 kWh`, `$9.20`, `1.12 factor`, `40 bunches`.
- The payback drawer has a text summary and a table toggle; the pollination chip spells out its percentage.
- Reduced motion stops the structure fill and count-ups; numbers are final.
- 8th-grade copy; "fertigation", "pollination factor", "standing" and "payback" are explained on first use.
- At 360 px the structure card, batch cards and contract rows stack with no horizontal overflow, and climate buttons, hive steppers and delivery actions keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a structure changes temperature and humidity; plants need water, nutrients and pollinators; a contract promises a grade and a date.
- **Likely misconception:** that every paid input automatically raises the grade. The correction is the "what this changes" line and the payback drawer, which credit an input only when the engine's factor actually moved.
- **First success:** a batch planted into a structure and sold as premium bunches.
- **Teaching order:** the structure and its energy bill, then transplants, then irrigation, then hives at bloom, then premium cutting and cooling, then contracts.
- **Safe practice:** practice mode; climate changes are reversible; contracts are inspected before signing.

## Usability risks

- **Nightly energy is a surprise** - prevention: the climate dialog shows cost per night and the running spend; recovery: a cheaper regime with its trade-off.
- **A pollination factor is trusted as a grade promise** - prevention: the factor is a band and the grade is shown after the cut; recovery: the grade distribution.
- **A contract delivery is missed silently** - prevention: windows with a countdown and a readiness check on the panel; recovery: a shortfall action with its standing consequence.
- **Payback is claimed too early** - prevention: the drawer says `not yet demonstrated` until settled revenue exceeds cost; recovery: settled-versus-estimate markers.
- **A contract row is disabled with no reason** - prevention: the row stays listed with its reason in text (`grade below spec`, `window closed`, `standing too low`); recovery: the reason links to the grade gap or the standing line.
- **A missing pollination factor reads as 1.0** - prevention: no hives shows `no hives sited`; recovery: the hive-siting action on the card.

## Emotional experience and pacing

- **Before:** ambition and a little nervousness about capital.
- **During:** the controlled pleasure of tuning a climate and seeing the crop answer, with tension around delivery dates.
- **After:** pride at a fulfilled contract; a sober beat when a grade misses.
- **Peak and ending:** the peak is the first contract delivered at grade and paid; the ending is the payback drawer finally turning positive. Remove the feeling of spending blind: every dollar shows what it bought.

## Juice and feedback moments

- **Structure completed** (level 3, milestone): the footprint fills on the map and the climate panel unlocks; reduced motion: static footprint; sound: a low warm tone, opt-in.
- **Hives placed** (level 2): a hive icon settles in the bloom zone and the pollination band moves; reduced motion: static icon; sound: a soft hum, opt-in.
- **Premium cut graded** (level 2): the grade bar settles into the premium band with the bunch count; reduced motion: final numbers; sound: a snip, opt-in.
- **Contract delivered** (level 3, milestone): the contract row closes with a seal and the receivable appears; reduced motion: static seal; sound: a confident chime, opt-in.

## Open questions

- Does a student understand a pollination factor as a multiplier on stem set, or is "more bees, better grade" enough?
- Should the climate panel show a nightly energy forecast before the first night, or only the bill after?
- Is a payback drawer motivating or discouraging in season one?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The structure card shows covered acres and today's climate regime before capital is committed.
- [ ] A transplant batch shows cells, capacity and expiry, and is consumed once on planting.
- [ ] A climate regime shows its nightly energy cost before it is set, and the cost posts to the ledger.
- [ ] Irrigation and fertigation show a charge and the live factor they change, or an honest "no modelled effect".
- [ ] Hive siting shows the pollination factor and a bloom-spray risk before the spray.
- [ ] A cut mints a lot with provenance and the stand stays open for repeat cuts.
- [ ] A contract shows grade, quantity, window, standing and documents before signing.
- [ ] The payback drawer separates settled revenue from estimates and never claims payback without evidence.
- [ ] No raw tool name, JSON or id appears on the structure card, batch cards or contract panel; batches, fields, hives and contracts are picked from named lists.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the payback honesty rule: the drawer never shows a positive payback while any revenue line is still an estimate.

## Core dependencies (out of scope)

- Heat-stress rules for bloom, pollination sensitivity, protected yield factors, energy pricing and contract settlement are engine models; the UI displays their results.
- Whether a flower pollination seam exists beyond generic crop pollination is engine/catalog truth (`agronomy.ts:1400-1420,2055-2075`); the UI shows the nearest owner and an honest gap note.
- Cooler capital, shelf life and NAV buckets for flower assets are catalog/engine truth (`infrastructure-assets.ts:370-390`).
- If the engine cannot publish a per-night energy estimate, the dialog shows "cost posts at night" instead of a guess.
