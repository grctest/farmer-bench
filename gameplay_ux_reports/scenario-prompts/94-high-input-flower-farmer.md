# High-input premium flower farmer (protected, irrigated, contracted stems) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/94-high-input-flower-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current tree has real protected-structure, greenhouse, nursery, apiary and contract machinery, and it surfaces lien/covenant/lien-release facts (`src/_astro/src/components/game/finance-desk.tsx:268-336`) and apiary bloom/siting/pollination tabs with hazard and bloom-overlap factors (`src/_astro/src/components/game/apiary-desk.tsx:35-42,178-194`). But there is no Structure card with a nightly energy regime and per-night cost, no pollination factor on the flower grade, no payback drawer, and the glossary defines `covenant`/`covenant-cure` (`src/_astro/src/game/glossary.ts:370,1044-1049`) but not "pollination factor", "payback", "peak premium" or "fertigation". The high-input fantasy of "every dollar shows what it bought" is therefore only partly legible.

## What the prompt asks for

- See the protected enterprise before committing capital: covered acres, climate, humidity, bloom alerts, fitting crops, next step.
- Raise and place strong transplants: a dated batch with expiry, planted once, establishment bonus visible.
- Build protection and run the climate: a structure in NAV, a nightly vent/heat/closed regime with energy bill, visible frost buffer.
- Irrigate and feed on purpose: water and fertilizer charges that change live quality and yield factors.
- Pollinate the bloom: hives sited for bloom, a pollination factor changing stem set or grade, and a bloom-spray warning.
- Cut premium, grade, cool: repeated cuts, graded bunch, a cooler that costs energy and extends life.
- Honour florist contracts: standing, windows, documents, receivables and a settled price the player cannot type.
- Do the payback math honestly: a season summary separating "supported" from "profitable" with no payback claim without evidence.
- Warn on frost with structure off, humidity in the disease band, bloom spray near hives, a near-term delivery below spec and a full cooler.
- End climate, irrigation, hive-siting and delivery actions in an in-dialog receipt with kWh/dollars and "Do another".
- Show the deal before commitment: nightly energy, water/fert charges, factor expected to move, contract readiness and expected receivable.
- Never hide the nightly energy cost, that pollination is a band, or that a contract price is engine-settled.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Structure card: covered acres, regime, humidity, energy today | no | partial | no | No structure card; `build_protected_structure`/`manage_greenhouse` exist as schema forms; climate `get_climate` exists in engine (`weather.ts:1023`) but not projected to a card |
| Transplants: batch, cells, expiry, establishment bonus, one-time plant | partial | partial | no | Nursery card shows cells, ready window, expected establishment and reconciliation (`nursery-card.tsx:64-184`); no explicit "consumed once on planting" copy |
| Nightly climate regime with energy cost | no | partial | no | No climate dialog or per-night kWh line; finance desk shows energy only where engine records exist |
| Irrigate and fertigate with live factor | partial | partial | no | `irrigate_field`/fertigation forms exist with units; no "what this changes" line; water stress shown in `water-plan.ts:1110-1156` |
| Pollination card: factor band and bloom-spray risk | partial | partial | no | Apiary desk Bloom/Pollination/Siting tabs, siting hazard and drift factors, bloom-overlap days (`apiary-desk.tsx:35-42,178-194`); engine `pollinationFactor` (`bees.ts:688`) not shown as a flower grade multiplier |
| Premium cut, grade, cool | partial | yes | no | Grade ladder and vase-life on the Florist bench (`florist-bench.tsx:78-134,220-295`); cut number on lot passport (`lot-quality.ts:405-429`); no "premium band" ceremony |
| Contracted florist: grade, window, standing, documents, receivable | partial | partial | no | Specialty contract tools registered (`markets-specialty.ts`, `finance-credit.ts`); settlement desk shows Ticket vs posted and "Ticket net" (`settlement-desk.tsx:541-596`); no contract readiness card |
| Payback drawer: capital, energy, revenue, honest bar | no | no | no | No payback surface; finance desk has Debt/NAV and collateral gauges (`finance-desk.tsx:852-878`) but no input-to-grade payback |
| Lien/collateral honesty | yes | yes | partial | Pledged lots with lien active/released (`finance-desk.tsx:289-336`), borrowing headroom (`:1232-1255`) |
| Warnings: frost, humidity, bloom spray, near-term delivery, cooler full | partial | partial | partial | Apiary bloom-spray advisory (`bees.ts:652-663`); no frost/humidity/delivery-countdown card on a flower surface |
| In-dialog receipt with kWh and "Do another" | partial | partial | no | Generic step/preview/receipt stages (`action-dialog.tsx:115,476-506`); no kWh/factor lines or repeat verb |
| Deal visible before commitment | partial | partial | no | Preview digest and before/after hash (`action-dialog.tsx:516-546`); no energy/cash-after/factor block; some tools "cannot be previewed" (`:427-428`) |
| Empty state / first-structure teaching | no | n/a | n/a | No structure empty state; `tutorial.ts` and `hints.ts:6-51` have no climate/payback branch |
| Keyboard, icon+word, units, 360 px | partial | partial | no | Focus trap and dialog semantics (`action-dialog.tsx:166,312-315`); glossary `covenant`, `covenant-cure`, `bunch`, `vase-life` (`glossary.ts:370,856-891,1044-1049`) |

## Gaps

- **No Structure card.** Covered acres, climate regime, indoor/outdoor temperature, humidity band, frost buffer and energy today are not projected anywhere; the greenhouse is a set of Manual tool forms and generic field houses.
- **Nightly energy is invisible.** There is no per-night kWh estimate before a regime is set and no energy bill line after; finance gauges (`finance-desk.tsx:852-878`) do not attribute an input to a grade.
- **The pollination factor never reaches the flower.** The engine computes `pollinationFactor` (`src/farmbench/engine/bees.ts:688`) and sensitivity bands (`bees.ts:589-647`), and the apiary desk shows siting/drift factors (`apiary-desk.tsx:178-194`), but nothing shows "pollination factor 1.12 for bloom" beside a flower grade.
- **No payback drawer.** Nothing separates settled revenue from capital/energy/irrigation cost for flowers; a positive claim cannot be evidenced today.
- **Contracts have no readiness surface.** The settlement desk inspects tickets (`:541-596`) and honestly says priority order and collateral recovery values are not reported until insolvency exists (`:660,687`); no contract card shows grade, window, standing, documents and expected receivable before signing.
- **Teaching gaps.** `glossary.ts` has no entries for pollination factor, payback, fertigation, peak premium or bloom window; `hints.ts:6-51` has six generic entries; `tutorial.ts` has no high-input branch.
- **The lot field is mislabeled.** `manage_storage` labels its lot field "Grain lot" even for `hold_flowers` (`action-fields.ts:751-754`).
- **Receipt/Escape limits.** The Escape handler only raises a dirty-discard prompt and returns in the receipt stage (`action-dialog.tsx:262-271`).

## Proposed UX

- **One Flower desk** with a Structure card always visible: covered acres, today's regime icon (vent/heat/closed), indoor/outdoor °C, humidity with a comfort band, frost buffer when relevant, and energy spend today. Reuse the finance chips and glossary bands; show "cost posts at night" if no estimate exists.
- **Batch cards:** crop, sown date, cells used of capacity, days to expiry and a Plant action stating the establishment bonus and that the batch is consumed once. Reuse the Nursery card rows (`nursery-card.tsx:89-184`).
- **Irrigation strip:** soil moisture, water available, last fertigation, and a one-line "what this changes" for each action or an honest "no modelled effect".
- **Pollination card:** hives placed, bloom activity, the pollination factor as a band, and a bloom-spray risk note; link to the apiary desk tabs that already exist (`apiary-desk.tsx:35-42`) rather than duplicating them.
- **Contracted florist panel and Payback drawer:** contracts with grade, quantity, window, standing, documents and receivable; a payback bar labelled "not yet demonstrated" until settled revenue exceeds cost. Reuse the settlement ticket (`settlement-desk.tsx:541-596`) for the receipt.
- **Primary flow:** Flower desk -> Structure -> Batch -> climate/irrigation/hives -> Cut -> Grade/cool -> Contract -> read payback. AI cockpit gets a read-only protected-flower job view; Manual keeps the schema forms.

## Data and server needs

- Add a `DeskViews.flowerStructure` slice: covered acres, regime, indoor/outdoor °C, humidity band, frost buffer, energy today and per-night estimate where the engine publishes it; show "cost posts at night" otherwise.
- Publish the pollination factor band for the crop-year and the bloom-spray conflict as a flower-visible fact, reusing engine `pollinationFactor`/sensitivity (`bees.ts:588-688`) without recomputing it in the client.
- Publish contract grade, window, standing, documents and expected receivable on the flower desk slice; keep the settlement ticket as the settled record.
- Publish a payback breakdown (capital, energy, irrigation, pollination, revenue) with estimate/settled markers, or say "not demonstrated" — never a fabricated positive.
- Surface the one-time batch consumption and lien/NAV facts already in `finance-desk.tsx:289-336`; keep `redactSeeds`.
- Add glossary entries for pollination factor, payback, fertigation and bloom window on first use (`glossary.ts` currently lacks them).

## Accessibility

- Keyboard path: Flower desk -> Structure card -> climate dialog -> receipt, focus trapped and restored (`action-dialog.tsx:166,282-284`); visible dismiss because Escape is gated (`:262-271`).
- No colour-only climate or risk: regime, humidity band, bloom, standing and pollination factor each carry icon + word; bands have text summaries.
- Units always: `18C`, `62% humidity`, `46 kWh`, `$62`, `1.12 factor`, `40 bunches`; "not published" where absent, never a neutral 1.0.
- At 360 px Structure card, batch cards and contract rows stack with no horizontal overflow; 44 px regime, hive-stepper and delivery controls; axe clean with the climate dialog open.

## Player mental model and learnability

- **Prerequisites:** a structure changes temperature/humidity; plants need water, nutrients and pollinators; contracts promise a grade and a date.
- **Likely misconception:** every paid input automatically raises grade. Correction: the "what this changes" line and a payback drawer that credits an input only when the engine's factor actually moved.
- **First success:** a batch planted into a structure and sold at a premium as the first bunches.
- **Teaching order:** structure and energy, transplants, irrigation, hives at bloom, premium cutting/cooling, contracts. Reuse glossary `covenant`, `covenant-cure`, `bunch`, `vase-life` (`glossary.ts:370,856-891,1044-1049`) and add the missing terms.
- **Safe practice:** practice mode; climate changes reversible; contracts inspected before signing.

## Usability risks

- **Nightly energy is a surprise** - prevention: climate dialog shows cost per night and running spend; recovery: a cheaper regime with its trade-off.
- **A pollination factor trusted as a grade promise** - prevention: show it as a band and the grade after the cut; recovery: grade distribution on the bench.
- **A contract delivery missed silently** - prevention: windows on the card with countdown and readiness check; recovery: shortfall action with standing consequence.
- **Payback claimed too early** - prevention: drawer says "not yet demonstrated" until settled revenue exceeds cost; recovery: settle/estimate markers.
- **A contract row disabled with no reason** - prevention: row stays listed with "grade below spec", "window closed", "standing too low"; recovery: reason links to the gap.
- **A missing pollination factor read as 1.0** - prevention: "no hives sited", never a neutral factor; recovery: hive-siting action on the card.

## Emotional experience and pacing

- **Before:** ambition with a little nervousness about capital.
- **During:** the controlled pleasure of tuning a climate and seeing the crop answer; tension around delivery dates.
- **After:** pride at a fulfilled contract; a sober beat when grade misses.
- **Peak and ending:** first contract delivered at grade and paid; the payback drawer finally turning positive. Remove spending blind: every dollar shows what it bought.

## Juice and feedback moments

- **Structure completed** (level 3, milestone): footprint fills on the map and the climate panel unlocks; reduced motion: static footprint; sound: low warm tone, opt-in.
- **Hives placed** (level 2): hive icon settles in the bloom zone and the pollination band moves; reduced motion: static icon; sound: soft hum, opt-in.
- **Contract delivered** (level 3, milestone): contract row closes with a seal and the receivable appears; reduced motion: static seal; sound: confident chime, opt-in.
- **Payback clears** (level 3, milestone): bar turns positive only on settled revenue; reduced motion: static bar; sound: quiet completion, opt-in.

## Open questions

- Does a student understand a pollination factor as a multiplier, or is "more bees, better grade" enough?
- Should the climate panel show a nightly energy forecast before the first night, or only the bill after?
- Is a payback drawer motivating or discouraging in season one?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Structure card shows covered acres and regime before any capital is committed.
- [ ] A transplant batch shows cells, capacity, expiry and one-time consumption.
- [ ] A climate regime shows nightly energy cost before it is set and posts to the ledger.
- [ ] Irrigation/fertigation show a charge and the live factor moved, or an honest "no modelled effect".
- [ ] Hive siting shows a pollination factor band and a bloom-spray risk before the spray.
- [ ] A cut mints a lot with provenance and the stand stays open for repeat cuts.
- [ ] A contract shows grade, quantity, window, standing and documents before signing.
- [ ] The Payback drawer never shows a positive payback while any revenue line is an estimate.
- [ ] The lot field is named "Lot" for `hold_flowers` (`action-fields.ts:754`) and a disabled contract carries its reason.
- [ ] The desk is keyboard-complete with a visible dismiss, axe-clean, and free of horizontal overflow at 360 px.
- [ ] A test names the payback honesty rule: no positive payback while any revenue line is an estimate.

## Core dependencies (out of scope)

- Heat-stress rules, pollination sensitivity, protected yield factors, energy pricing and contract settlement are engine models; the UI displays their results (`src/farmbench/engine/bees.ts:588-703`, `weather.ts:1023`).
- Whether a distinct flower pollination seam exists beyond generic crop pollination is engine/catalog truth; the apiary desk shows the nearest owner (`apiary-desk.tsx:35-42`).
- Cooler capital, shelf life and NAV buckets for flower assets are catalog/engine truth; the settlement desk honestly says recovery values are not reported (`settlement-desk.tsx:687`).
- If the engine cannot publish a per-night energy estimate, the dialog shows "cost posts at night" rather than a guess.
