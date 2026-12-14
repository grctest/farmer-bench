# Cold-start machinery - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/45-cold-start-machinery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - freezing nights really raise cold-start risk, quadruple wear and charge overnight condition loss, and a winter-diesel refuel clears the risk, but the Equipment desk has no cold watch, per-machine risk with its reason, mitigation dialog or season repair panel; the only winter signals are a winter-diesel badge in the Power panel and inbox alerts.

## What the prompt asks for

- See the fleet and the cold on one desk: condition, fuel, job and whether the freezing season is active.
- A cold-start risk read per machine derived from fuel, temperature and condition, with the reason spelled out.
- Prevent rather than repair: warm, refuel with winter blend, park under cover or avoid the start, each with a cost and an expected effect labelled an estimate.
- Honest consequences: a failed start becomes a breakdown with a repair cost and a delayed work order, and cold wear is visibly heavier.
- Learn the budget: the season panel shows repair spend and avoided failures.
- Guided Farm: Cold watch strip, machine care card, refuel and warm-up dialogs, breakdown receipt.
- Deliberately withheld: the wear multiplier until the first cold-season service shows it, then explained on the machine card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cold watch with tonight's low band and freezing-season state | no | partial | partial | `isFreezingSeason` and `daysUntilFreezingSeason` exist (`src/farmbench/engine/machinery.ts:1589-1605`); the field stand card shows a forecast band (`src/_astro/src/components/game/field-stand-card.tsx:69-150`) but no fleet surface does |
| Per-machine cold-start risk with reason | partial | partial | partial | Risk is stamped on the machine (`src/farmbench/engine/machinery-system.ts:505-531`) and alerted above 25% with the reason text (`src/farmbench/engine/observe-alerts.ts:1548-1556`); the Equipment desk shows only condition and fuel (`src/_astro/src/game/machine-dossier.ts:221-251`) |
| Refuel with winter blend | no | yes | partial | `refuel` sells winter grade and clears the risk stamp (`src/farmbench/tools/registry/machinery-logistics.ts:831-1050`, winter at `:994-1026`); it is not in the guided catalog (`src/_astro/src/game/action-catalog.ts`) |
| Warm the machine | no | no | no | No block-heater or warm-up tool exists in the registry; the prompt's warm dialog has no engine seam |
| Park under cover | no | partial | partial | Lay-up cover uses a shed (`src/farmbench/engine/machinery-system.ts:2423-2458`; `src/farmbench/tools/registry/machinery-logistics.ts:1564-1800`); no parking bay choice is exposed in Guided |
| Defer a job to avoid the cold start | partial | yes | partial | Work orders can be deferred through scheduling tools; the cold trade-off is not stated in the defer action |
| Failed start becomes a breakdown with receipt | partial | partial | partial | Breakdown rolls include `coldRisk` (`machinery-system.ts:418-428, 500-520`); the repair quote is built in the Equipment desk (`src/_astro/src/components/game/equipment-desk.tsx:404-410, 554-570`) and `repair_machine` is guided (`action-catalog.ts:520-524`); no receipt names the cold cause |
| Cold-season wear visibly heavier | no | partial | no | `COLD_WEAR_MULTIPLIER = 4` and `appliedWearMultiplier` (`src/farmbench/engine/machinery.ts:206`; `machinery-system.ts:454-456, 531`); no UI reads it |
| Overnight exposure and the laid-up comparator | partial | partial | partial | Condition loss posts a notice (`machinery-system.ts:2656-2705`) and the comparator is advisory in the observation (`src/farmbench/engine/observe-views.ts:4490-4520`); both appear as journal text |
| Season repair spend versus avoided failures | no | no | no | `buildSeasonRecap` has no machinery section (`src/_astro/src/game/season-recap.ts`) |
| Accessibility: °C, risk as icon plus word, numeric condition | partial | partial | partial | Power panel shows a winter-diesel badge (`src/_astro/src/components/game/power-panel.tsx:100-102`); the glossary has no winter-blend or cold-crank entry (`src/_astro/src/game/glossary.ts`) |
| Empty state | no | n/a | n/a | No cold surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No cold watch strip.** The freezing predicate and countdown exist (`src/farmbench/engine/machinery.ts:1589-1605`), but only the generic forecast is shown.
- **The cold-start risk has no card.** `coldStartRiskPct` is projected per machine (`src/farmbench/engine/observe-views.ts:2256-2268`; `src/farmbench/engine/observe.ts:2636-2643`), and the UI never reads it; the alert is the only mention (`observe-alerts.ts:1548-1556`).
- **The reason is in the alert only.** "Keep it in the shed or refuel with winter diesel" is one sentence; no card separates fuel grade, temperature and condition.
- **The mitigation verbs are not guided.** `refuel` is absent from `action-catalog.ts`, so a Guided player cannot buy winter blend; the Power panel merely displays the badge (`power-panel.tsx:100-102`).
- **Warm-up has no engine seam.** No tool in `src/farmbench/tools` models block heating, so the prompt's warm dialog is a core dependency, not a UI gap.
- **Cold wear is hidden.** `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:206`) and the applied multiplier stamp (`machinery-system.ts:531`) never reach the player.
- **The breakdown receipt does not name the cold.** The repair path shows a quote (`src/_astro/src/components/game/equipment-desk.tsx:404-410`) but the cold cause is not carried into it.
- **No season budget.** Repair spend and avoided failures are not summarized (`season-recap.ts`).
- **The frost suggestion is crop-only.** The weather suggestion says "protect the crop" and never mentions the fleet (`src/_astro/src/game/suggestions.ts:178-196`).

## Proposed UX

- **Cold watch strip** on the Equipment desk: `Tonight -8 °C (-11 to -5)` with an `estimate` label, a `freezing season` badge and `3 machines at risk: T-1, S-2, C-4`.
- **Machine care card** per machine: condition bar with its number, fuel type and level, risk as `Moderate` with the reason ("summer diesel at -8 °C"), and mitigation buttons with costs.
- **Mitigation dialog:** the chosen action, its cost, risk before and after labelled an estimate, and a plain line for what it does not fix ("this does not repair the existing wear").
- **Refuel dialog:** litres, winter or summer grade, price per litre, and the resulting risk change; winter blend is the default when freezing.
- **Breakdown receipt:** the failed machine, the repair quote, the work order delayed and the season repair total, with the cold cause named.
- **Season panel:** repair spend, breakdowns, avoided starts and deferred jobs, so the mitigation budget has a scoreboard.
- **Empty state:** "No machines at risk tonight. The cold watch still shows the low."
- **Primary flow:** notice the cold watch -> open a machine -> read the risk reason -> choose a mitigation -> confirm the cost and estimated reduction -> read the morning result -> adjust the plan.

## Data and server needs

- Render `coldStartRiskPct`, `freezing` and `appliedWearMultiplier` in a typed fleet view (`src/farmbench/engine/observe-views.ts:2256-2268`; `src/_elysia/app/src/protocol.ts:1040-1055`).
- Publish the cold-start reason components (fuel grade, temperature, condition) rather than only the percentage; the engine derives them in `coldStartFailureRisk` and `machineColdExposureLossPct` (`src/farmbench/engine/machinery.ts:1654-1690`).
- Add `refuel` to the guided catalog with a grade choice and the winter-risk preview (`src/farmbench/tools/registry/machinery-logistics.ts:831-1050`).
- Carry the cold cause into the repair quote and the delayed work order in the breakdown result (`machinery-system.ts:500-520`).
- A season budget needs machinery repair and avoided-failure history; the engine keeps only current condition and stamps, so history is engine work.
- Warm-up needs an engine effect (fuel or power cost, risk reduction) before any dialog can exist; none is modelled.

## Accessibility

- Keyboard path: Equipment desk -> cold watch -> machine card -> mitigation dialog -> confirm -> receipt.
- Temperatures use °C with tabular figures and a text band; risk is icon plus word, never colour alone.
- The condition bar has a numeric readout, not just a bar.
- Reduced motion: the condition bar snaps to its value and the receipt appears settled.
- Plain copy explains "winter blend", "cold crank" and "wear multiplier" on first use; add them to the glossary (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** engines need fuel, batteries and maintenance, and cold makes things harder.
- **Likely misconception:** "A machine either works or is broken" - the condition bar, fuel type and risk reason teach that reliability is a slow budget cold accelerates.
- **First success:** refuelling one machine before a hard freeze and seeing it start in the morning while an untreated one struggles.
- **Teaching order:** cold watch -> fuel type -> cold-start risk -> mitigation -> breakdown receipt -> wear.
- **Safe practice:** practice mode with a guaranteed freeze where the mitigation costs nothing and the lesson is the morning result.

## Usability risks

- **Trust risk: the forecast low is read as exact** - prevention: band and estimate label on every night; recovery: the morning result.
- **Risk reduction is read as a guarantee** - prevention: "lowers the chance", never "prevents", on every mitigation; recovery: the honest morning receipt.
- **A breakdown is blamed on the machine's age** - prevention: the receipt names the cause (fuel, battery, temperature) and the wear line; recovery: the service history.
- **Deferral looks free** - prevention: the dialog shows the job delay and the window it may miss; recovery: the work-order schedule.

## Emotional experience and pacing

- **Before:** responsible worry as the first freeze appears.
- **During:** absorbed triage - which machine, which mitigation, which job can wait.
- **After:** satisfaction when the morning starts clean, and a fair, explained sting when one does not.
- **Peak and ending:** the peak is the morning start result across the fleet; the ending is the season repair total. Remove cheap drama: no engine-sputter loop, no random failure without a stated cause.

## Juice and feedback moments

- **Cold watch turns freezing** (level 1): the strip's badge appears with a text label and the machine count; reduced motion: static; sound: none.
- **Morning start result** (level 2): each machine tile settles to started or down in fleet order; reduced motion: all at once; sound: one short crank-and-catch, opt-in.
- **Mitigation pays off** (level 2): the risk chip steps down and the receipt shows "started - risk reduced"; reduced motion: final chip; sound: none.

## Open questions

- Is the risk shown per machine better as a word, a percentage, or both?
- Should the player ever be allowed to gamble a start without mitigation, and how is that gamble framed?
- How much fleet detail is fun before it becomes a spreadsheet?
- Is the wear multiplier teachable without a service-history screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The cold watch shows the freezing season state and the night low with a band and an estimate label.
- [ ] Each machine shows fuel type, condition and a cold-start risk with its reason.
- [ ] A mitigation shows its cost and an estimated risk reduction before confirmation, and the morning result is honest.
- [ ] A cold-season breakdown posts a receipt with its cause and the delayed work order.
- [ ] A machine without usable data shows an honest unavailable risk, never a fabricated low risk.

## Core dependencies (out of scope)

- Freezing detection, cold-start risk, the upset magnitude and the cold wear multiplier are engine calibration (`src/farmbench/engine/machinery.ts:200-260, 1654-1690`); the UI displays them and never recomputes them.
- Whether cold risk converts into breakdowns and whether the cold path is wired into the season are engine behaviour (`src/farmbench/engine/machinery-system.ts:379-531`); the UI reports the settled outcomes.
- Fuel pricing, repair quotes and work-order scheduling are engine systems (`src/farmbench/tools/registry/machinery-logistics.ts`; `src/farmbench/tools/registry/machinery-repair.ts`); the UI shows what they settle.
- Forecast temperatures come from the weather engine; the UI always shows the band, never a false precise low (`src/farmbench/engine/weather.ts`).
- A warm-up effect does not exist in the engine; it must be modelled before the prompt's warm dialog can be built.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No cold watch strip.** The freezing predicate and countdown exist (`src/farmbench/engine/machinery.ts:1589-1605`), but only the generic forecast is shown.
  - **The cold-start risk has no card.** `coldStartRiskPct` is projected per machine (`src/farmbench/engine/observe-views.ts:2256-2268`; `src/farmbench/engine/observe.ts:2636-2643`), and the UI never reads it; the alert is the only mention (`observe-alerts.ts:1548-1556`).
  - **The reason is in the alert only.** "Keep it in the shed or refuel with winter diesel" is one sentence; no card separates fuel grade, temperature and condition.
  - **The mitigation verbs are not guided.** `refuel` is absent from `action-catalog.ts`, so a Guided player cannot buy winter blend; the Power panel merely displays the badge (`power-panel.tsx:100-102`).
  - **Warm-up has no engine seam.** No tool in `src/farmbench/tools` models block heating, so the prompt's warm dialog is a core dependency, not a UI gap.
  - **Cold wear is hidden.** `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:206`) and the applied multiplier stamp (`machinery-system.ts:531`) never reach the player.
  - **The breakdown receipt does not name the cold.** The repair path shows a quote (`src/_astro/src/components/game/equipment-desk.tsx:404-410`) but the cold cause is not carried into it.
  - **No season budget.** Repair spend and avoided failures are not summarized (`season-recap.ts`).
  - **The frost suggestion is crop-only.** The weather suggestion says "protect the crop" and never mentions the fleet (`src/_astro/src/game/suggestions.ts:178-196`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
