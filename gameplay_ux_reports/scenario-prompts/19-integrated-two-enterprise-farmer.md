# Integrated two-enterprise farmer (cross-domain seams) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/19-integrated-two-enterprise-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - both halves of each pairing have real desks: the Apiary desk renders hive cards, a bloom calendar and a Pollination tab with bloom-overlap days and settlement risk (`src/_astro/src/components/game/apiary-desk.tsx:439-556`, `src/_astro/src/game/apiary-plan.ts:517-540`), the Manure desk renders storage, compost, land-return and a last-application line that credits lb N to the field (`src/_astro/src/components/game/manure-desk.tsx:648-712`), and the Field desk's companion ribbon states that the nitrogen credit settles when the cover is terminated or grazed (`src/_astro/src/components/game/field-desk.tsx:461-499`). What is missing is the seam itself: there is no loop board, flow diagram, shared-capacity strip, loop-health sentence or dual sale ticket. The two enterprises are legible side by side but the player must infer the causal arrow.

## What the prompt asks for

- A Loop board with two enterprise cards, a flow diagram between them, a shared-capacity strip, a loop-health card, dual sale tickets and a combined NAV panel.
- Orientation across both domains: fields and herd/apiary, their deadlines and shared capacity before starting.
- Closing the shared input: hay/silage into the ration, or hive placement persisted so crop quality can read it - not merely observed.
- Working the partner enterprise while seeing which side is being starved.
- Returning the flow: manure hauled, composted and applied once through the one nutrient ledger; honey graded into a saleable lot.
- Resolving competing work orders: scheduling, preemption, carry-over and overdue cancellation without losing either side's work.
- Selling both outputs through their proper outlets without bypassing withdrawal, lien or quality gates.
- A plain-language loop-health sentence ("Forage is short by 300 head-days; the herd will draw down reserves in 4 days").
- In-dialog receipts for feeding, placing, hauling and selling with one journal line per domain.
- Warnings: forage short, manure storage full, withdrawal active, pollination window narrow, an order preempted.
- Accessibility: diagram text equivalent, word-only flow states, units (head-days, tons, kg N), reduced motion, 8th-grade copy.

## Current UX support

Legend: yes = complete; partial = reachable but missing the seam, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Loop board with two cards and flow diagram | no | partial | partial | No loop surface exists. Apiary and Manure are separate office tabs (`office-dialog.tsx:103-107`, `:193-197`); `desks` slices are independent (`protocol.ts:2742`, `:2798`). |
| Read both enterprises and shared capacity | partial | yes | partial | Apiary summary and hive needs (`apiary-desk.tsx:221-251`, `apiary-plan.ts:409-431`); crew hours ring (`people-desk.tsx:708-793`); no combined strip. |
| Produce the shared input (forage / standing crop) | partial | yes | partial | Forage windrows appear in the Equipment desk with moisture, cure and quality (`equipment-desk.tsx:2728-2843`); `manage_forage` is a More tools fallback (`action-catalog.ts:2694-2717`). |
| Feed the herd / ration evaluation | partial | yes | partial | Feed verbs exist in the Animals desk and action catalog; no head-days or ration-evaluation line is rendered beside them. |
| Place hives so crop quality can read them | partial | yes | partial | Hive placement printed on cards (`apiary-desk.tsx:170`, `:550-556`); pollination rows show bloom overlap and settlement risk (`apiary-plan.ts:517-540`), but no crop-quality delta is shown. |
| Return manure through one nutrient ledger | partial | yes | partial | Last application shows kg and "lb N credited" (`manure-desk.tsx:654-662`) and a mass strip (`:678-691`); setback breach is surfaced (`:664-666`); compost credits the field (`:614-616`). |
| Loop-health sentence / short state | no | no | no | No component composes a cross-domain imbalance sentence; each desk reports only its own state. |
| Competing orders: winner, loser, resume | partial | partial | partial | Work orders desk lists orders (`GameScreen.tsx:1116-1121`); preemption/carry-over are projected in `carryover-plan.ts`/`work-orders-desk.tsx`, but not framed as a two-enterprise conflict. |
| Sell both outputs through proper outlets | partial | yes | partial | Grain sale wizard with grade/standing gates (`grain-sale-wizard.tsx:124-166`, `sale-estimate.ts:149-290`); honey sale is a generic market action, no dual-ticket view. |
| Combined NAV / shared cost line | partial | partial | partial | NAV buckets computed honestly (`finance-plan.ts:359-478`) but no enterprise-attributed split. |
| In-dialog receipt with one line per domain | partial | yes | n/a | Shared action receipt (`action-dialog.tsx:1065-1137`) names one call set, not one line per domain. |
| Empty state / progressive disclosure | partial | partial | n/a | Individual desks have empty states (`apiary-desk.tsx:385-391`, `equipment-desk.tsx:2738-2741`), no loop empty state. |
| Accessibility: text-equivalent diagram, word states | partial | partial | n/a | States carry words on each desk; there is no diagram to provide a text equivalent for. |

## Gaps

- **No loop board or flow arrows.** The prompt's central object - an arrow that changes the other side - has no surface; the two domains are reached through separate office tabs (`office-dialog.tsx:76-242`).
- **Pollination is not read by crop quality in the UI.** Hive placement and bloom overlap are printed (`apiary-desk.tsx:550-556`, `apiary-plan.ts:531-539`), but the crop desk never shows a pollination-derived quality or yield line - a trust gap because the player cannot verify the seam.
- **Forage-to-ration is not composed.** Forage windrows exist (`equipment-desk.tsx:2744-2831`) but no ration/head-days line connects them to the herd card.
- **No loop-health sentence.** A low-forage or under-pollinated state is only visible as a per-desk chip, not as one plain sentence naming the starving side.
- **No shared-capacity strip.** Owner hours (`people-desk.tsx:732-776`) and work orders are separate; a booking conflict has no cross-domain view.
- **No dual sale tickets.** The grain sale wizard (`grain-sale-wizard.tsx:20-39`) names a sale family but there is no "one ticket per enterprise, combined cash below" surface.
- **Combined NAV is not enterprise-attributed.** Buckets exist (`finance-plan.ts:443-478`) but shared costs remain farm-level with no explanation.
- **Raw ids on cards.** Hive, field and lot ids print in `font-mono` as primary labels (`apiary-desk.tsx:221`, `equipment-desk.tsx:2750`, `storage-desk.tsx:190`), contrary to the "human name with context" standard.
- **Disabled reason hidden in tooltip.** Companion-ribbon action buttons set `title={action.reason}` (`field-desk.tsx:497-499`), an invisible reason on touch.
- **Generic AI surface.** The AI cockpit shows job live output and cancel (`AIScreen.tsx:633-645`), not a cross-domain call view.

## Proposed UX

- **Loop board** in the Home tray: two enterprise nodes and two labelled arrows (forage → herd → manure → field, or bees → pollination → crop → honey). Each arrow carries a quantity and a word state ("flowing", "short", "blocked"), and the diagram has a text-equivalent list in reading order. Reuse the existing `RiskBadge`/`MetricGauge` vocabulary (`equipment-desk.tsx:2772-2792`). No new desk: the board is a Home panel linking into the existing Apiary, Manure, Animals, Field and Equipment desks.
- **Enterprise cards** show field stage/stress, herd head/health or apiary hives/colony quality, each with the next enabling action drawn from the existing action views (`buildGameActions`, `action-catalog.ts:2626-2717`).
- **Loop-health card:** one sentence built only from published values - "Forage is short by N head-days; the herd will draw down reserves in M days" - with a link to the source desk; when a value is absent, say "unavailable", never infer one.
- **Shared strip:** owner hours used/limit/budget text (`people-desk.tsx:732-776`), machine hours and cash, above the arrows.
- **Feed / place / haul dialogs:** reuse ActionDialog's `step | preview | receipt` (`action-dialog.tsx:115`) and `PreviewPanel` estimate state (`irrigation-pass-wizard.tsx:326-425`). Each receipt prints quantity moved, the effect on both sides, hours, cost and one journal line per domain, with "Do another".
- **Nutrient ledger:** reuse the Manure desk's lb-N-credited line and mass strip (`manure-desk.tsx:654-691`), labelled "one ledger - no second credit".
- **Dual sale tickets:** two itemised cards from `sale-estimate.ts:44-140`, combined cash line below, each with its gate banner (`sale-gate-banner.tsx:141`).
- **Competing work orders:** show winner, loser and resume path in the Work Orders desk (`GameScreen.tsx:1116-1121`) with "will not auto-resume" printed on the loser.
- **Empty state:** "One enterprise active. Adding the partner turns a farm into a loop."
- Progressive disclosure: board and health sentence always; diagram one layer; raw tool forms in More tools.

## Data and server needs

- Type the `apiary` slice (`protocol.ts:2742` is `unknown`) to publish hive count, placement, bloom window, pollination factor and settlement risk; the server already projects hive rows (`observation.ts` apiary projection) but the wire type hides them.
- Publish cross-domain seam values as bounded projections: forage kg and head-days of cover, ration consumption (labelled "budget" vs measured with an "unavailable" state if not published), manure kg/ha applied against the one ledger, pollination quality delta with its window.
- Publish shared capacity: owner hours used/limit/budget, machine hours, cash, and preemption/carry-over decisions with winner/loser/resume.
- Publish one ticket per enterprise with its outlet, gates and combined cash; keep withdrawal/lien/quality gating engine-side.
- Preserve redaction: only RNG-seed keys are dropped (`observation.ts:255-268`); herd, field and hive identity stay visible as names with context.
- Any unrepresented cross-domain value stays "unavailable" rather than being reconstructed in the UI.

## Accessibility

- Diagram needs a text equivalent listing nodes, arrows, quantities and states; word-only states ("short", "blocked", "flowing").
- Units everywhere: head-days, tons, litres, kg N, dollars with tabular figures (`field-stand-card.tsx:471-492` is a good model).
- Both enterprise cards readable in sequence without the diagram.
- Reduced motion stops arrow animation; the quantity appears at once.
- 8th-grade copy; add handbook entries for head-day, ration, pollination factor and digestate (`glossary.ts:692-711` has seed terms only).
- 360 px: text equivalent leads, diagram stacks into two cards with each arrow as a labelled line, no horizontal overflow, 44 px controls, axe-clean; names match visible entity text, not ids.

## Player mental model and learnability

- **Prerequisites:** the two enterprises exchange something - feed, pollination or nutrients.
- **Likely misconception:** the loop is automatic and the two sides run independently. Each arrow must show its state and the action that moves it; the health card names the missing side.
- **First success:** seeing one arrow actually change the other side - forage consumed by the herd, or hives raising crop quality.
- **Teaching order:** one enterprise, add the partner, feed or pollinate, return the flow, resolve contention, sell both.
- **Safe practice:** practice mode with a small herd and one field; feed/placement can be changed before the day advances, and the action dialog supports discard with focus return (`action-dialog.tsx:264-285`).

## Usability risks

- **Flow assumed automatic** - prevention: each arrow shows state and the action that moves it; recovery: health card names the missing side.
- **Manure assumed free fertilizer** - prevention: ledger shows what it adds and what hauling costs; recovery: soil report reconciles (`manure-desk.tsx:678-691`).
- **Bee placement assumed to pay immediately** - prevention: crop stage and window on the card before placing; recovery: pollination line shows zero until flowering.
- **Trust risk - a forage budget alert read as measured consumption** - prevention: label "budget" and show measured consumption beside it, otherwise "unavailable"; recovery: feed log.
- **Disabled option with invisible reason** - prevention: "Apply manure" says "Storage full" or "Field within setback" on its face; recovery: manure card and picker reason.
- **Order preempted with no resume** - prevention: loser card shows waiting chip and resume time; recovery: explicit resume action.

## Emotional experience and pacing

- **Before:** curiosity about how the two halves fit.
- **During:** balancing attention - both sides have needs and only some hours.
- **After:** pride when the loop closes; a lesson when one side was starved.
- **Peak and ending:** first cycle where manure visibly feeds the crop that feeds the herd; ending is combined NAV. Remove the feeling that the second enterprise is a chore - make the seam the reward.

## Juice and feedback moments

- **Flow arrow completes** (level 2): arrow fills and both node totals update; reduced motion: numbers change at once; sound: soft connecting click, opt-in.
- **Pollination benefit posts** (level 2): crop quality line lifts with hive count named; reduced motion: final line; sound: faint buzz, opt-in.
- **Both enterprises sell** (level 3): two tickets settle in turn, then combined cash; reduced motion: final tickets; sound: two soft coins, opt-in.
- **Order preempted** (level 1): loser card shows waiting chip and resume time; reduced motion: static; sound: none.

## Open questions

- Which pair teaches the seam best first: cattle and forage, or bees and crops? The current build exposes both halves but teaches neither seam.
- How much of the loop should be a diagram before it becomes decoration?
- Should shared cost ever be allocated per enterprise, or is the farm-level line the honest lesson?

## Acceptance criteria

- [ ] A student completes the core task without JSON or tool names; ids live only in disclosures.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results appear in journal/inbox and can be inspected via Records.
- [ ] Both domains stay valid and advance in canonical order (engine authority, UI shows both).
- [ ] A shared input is consumed by the receiving domain, not merely displayed.
- [ ] Pollination placement persists and a crop-quality effect is shown when in bloom.
- [ ] Manure credits one ledger once, with the source printed.
- [ ] Competing orders show winner, loser and resume path.
- [ ] Both outputs sell through their own outlets without lot cross-contamination.
- [ ] A budget alert is labelled a budget and measured consumption is "unavailable" when absent.
- [ ] Every quantity bounded, unit-labelled and defaulted; tabular figures.
- [ ] Each dialog shows current state beside the choice and ends in a per-domain receipt with repeat.
- [ ] Loop board works at 360 px, axe-clean, word-only flow states.
- [ ] A test names one-ledger manure credit and persisted hive placement read by crop quality.

## Core dependencies (out of scope)

- Cross-domain state coexistence, canonical tick order, invariants, forage production, ration evaluation, pollination factors, manure nutrient math, shared scheduler capacity/preemption/carry-over, separate lot settlement and combined NAV are engine, catalog and scoring authority (`src/farmbench/...`). The UI displays published results and never derives a seam value itself.
- Typing `desks.apiary` (`protocol.ts:2742`) is a server projection change, listed as a data need, not an engine change.
