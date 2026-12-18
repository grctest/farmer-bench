# Manure and nutrient-plan farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Manure desk is already a compliant-operation board: a Storage tab with facility fill gauges, days-to-full estimates and overflow fines (`src/_astro/src/components/game/manure-desk.tsx:238-468`), a Compost tab with turn intervals and "ready to apply" state (`:470-621`), a Land-return tab with N/P/K kg and a recorded setback-breach violation (`:623-720`), a Compliance tab with MMP filed/overdue state, AU-vs-threshold meter, fee/penalty rows and a "simulation only" honesty note (`:722-858`), and a Waste-board with deadlines, notices, fines and a pollution rider (`:860-1146`). A guided spread wizard exists (`:1334-1347`). Missing are a setback-ring application map with required-vs-available metres, a winter-ban violation banner, and a fee cap shown beside the amount. Thresholds, fee schedules, setback metres, winter bans and curing are engine truth.

## What the prompt asks for

- Stay permitted: hold an MMP above the animal-unit threshold, pay fees on time, never miss a deadline.
- Store safely: pits/lagoons/stockpiles with fill levels that never overflow.
- Spread legally: apply inside setbacks, weather rules and field nutrient needs; know when a spread is a violation.
- Return nutrients: apply finished compost through the soil path so herd feeds crops.
- Haul surplus at honest freight-derived prices.
- See the cost of compliance: season view of fees, penalties, haul costs and nutrient value.
- Deal visible before commitment: fee + cap, nutrients by field, setback required vs available, winter-rule status, violation risk.
- In-dialog receipt withNutrients gross/available, storage change, field pool change and fee/cash, "Spread another".
- Empty state: "No manure storage registered. Register a facility to track fill and spreading."
- Accessibility: keyboard desk→card→action→dialog, non-color compliance words, kg/lb converter, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Storage fill / inflow / days-to-full / overflow fine | yes | yes | no | Facility card with fill gauge, "Full in N days (estimate)", fine and fill word (`src/_astro/src/components/game/manure-desk.tsx:238-324`). |
| Compare storage kinds | yes | yes | no | `ComparisonTable` with capacity and overflow fine per kind (`src/_astro/src/components/game/manure-desk.tsx:326-387`). |
| MMP status / AU threshold / fees / deadlines | yes | yes | no | Compliance panel with `mmpMeter`, fee rows and deadline list (`src/_astro/src/components/game/manure-desk.tsx:722-858`, `src/_astro/src/game/manure-plan.ts`). |
| "Simulation only — nothing submitted" note | partial | partial | no | Fee quote/deadline notes exist; no explicit "simulation only" statement in the desk. |
| Spread dialog setback + winter rule + violation | partial | partial | no | Land-return shows a recorded setback breach; wizard opens but no required-vs-available ring (`src/_astro/src/components/game/manure-desk.tsx:654-670`, `:1334-1347`). |
| Nutrients gross and available in kg and lb | partial | partial | no | Land-return shows applied N lb/P lb/K lb; no gross-vs-available or kg/lb converter (`src/_astro/src/components/game/manure-desk.tsx:704-713`). |
| Application map with setback rings | no | no | no | No map; only application records (`src/_astro/src/components/game/manure-desk.tsx:623-720`). |
| Compost curing / apply when ready | yes | yes | no | Compost panel with turns, cure days and "ready to apply" (`src/_astro/src/components/game/manure-desk.tsx:470-621`). |
| Waste duties / notices / fines / pollution rider | yes | yes | no | `WasteBoard` with deadlines, notices, fines and rider (`src/_astro/src/components/game/manure-desk.tsx:860-1146`). |
| "Not published" honesty (7-day forecast, cost/kg, runoff) | yes | yes | no | `NotPublished` for forecast, cost/kg, construction review (`src/_astro/src/components/game/manure-desk.tsx:374-384`, `:795-798`). |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-506`). |
| AI cockpit manure view | no | no | partial | Decision trace lists calls/rejections only (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No application map or setback rings.** A recorded `setbackBreach` is shown after the fact (`src/_astro/src/components/game/manure-desk.tsx:664-670`) but required-vs-available metres cannot be seen before commit.
- **No winter-ban banner.** The prompt's key teaching point — a winter spread is allowed but a violation — has no dialog treatment.
- **Nutrients not gross-vs-available or kg/lb.** Land-return rows show lb N/P/K only (`src/_astro/src/components/game/manure-desk.tsx:704-713`); no converter beside the spread input.
- **Raw ids on a player surface.** Facility/windrow/application ids print `font-mono` and "Copy id" (`src/_astro/src/components/game/manure-desk.tsx:261`, `:527`, `:1382-1428`).
- **Fee cap not shown.** Compliance shows the last-charged fee and penalty but not the amount+cap required by the prompt (`:775-799`).
- **No explicit "simulation only" statement** on the MMP card.
- **No season compliance-cost summary** (fees, penalties, haul, nutrient value).

## Proposed UX

Reuse the Manure desk, `ManureSpreadWizard`, shared `ActionDialog`, `Receipt`, `MetricGauge`, farm map, plan queue and inbox — no new desk.

- **Desk header** already shows structures, stored volume, days-to-full, open duties, MMP AU and annual fee; add a covenant-like compliance light with a word.
- **Application map** reuses the farm map: fields shaded by manure history with setback rings around water/wells/dwellings; a field click shows nutrients applied and the next safe rate. The spread wizard's dialog puts setback required vs available, winter-rule status, nutrients delivered and a violation banner in one block — explicitly "allowed but a violation: reduced nutrient value and inspection exposure", not a hard block (`src/_astro/src/components/game/manure-desk.tsx:1334-1347`).
- **Spread input**: manure kg bounded by stock and field need with a kg/lb converter and the recommended rate as default; N/P/K shown gross and available with units.
- **Storage card** keeps fill gauge, days-to-full and overflow fine; haul/compost/spread buttons remain (`src/_astro/src/components/game/manure-desk.tsx:279-321`).
- **MMP card** adds the fee amount + cap, the "greater of design capacity and live herd" rule with both numbers, and a plain "simulation only — nothing is submitted to an agency" note (`src/_astro/src/components/game/manure-desk.tsx:722-799`).
- **Compost** keeps turn/cure state and applies finished compost through the soil-amendment path only when cured (`src/_astro/src/components/game/manure-desk.tsx:590-607`).
- **Receipt** repeats gross/available nutrients, storage change, field-pool change and fee/cash line with "Spread another" (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **AI cockpit strip**: `manure call · storage Δ · field · fee/violation · rejected code`.

**Mode standard.** Guided Farm treats compliance as the loop that keeps the farm running: level 2 for a filed MMP, a falling tank and compost turning ready, with no ceremony for routine deadlines and no confetti for a legal spread — the reward is the field nutrient pool rising. The application dialog and fee rows stay at level 1 so setback metres and winter rules are read calmly. Manual is level 1: a manager registers storage, files reports and spreads with focus, bounded kg and a kg/lb converter, no fill animation behind the check. The AI cockpit is level 0–1: each manure call shows storage delta, field, fee or violation and rejected code, with no inspection-theater alarm. In all three modes a winter spread is described honestly as allowed-but-a-violation rather than a hard block, the MMP card says "simulation only", and every fee shows its cap and every penalty its cause and next step.

## Data and server needs

- Project a manure desk view (mounted at `src/_elysia/app/src/sessions/observation.ts:3754`, built at `:1185`) with facilities (fill, capacity, inflow, days-to-full, fine), windrows, applications and MMP status.
- Publish setback required vs available metres per field and the winter-ban dates/status with a violation flag.
- Publish nutrients gross and available in kg and lb, with a converter; publish field nutrient need and next safe rate.
- Publish MMP AU (design capacity and live herd with which governs), fee amount and cap, deadline and penalty percentage/cap in words.
- Publish a season compliance-cost summary (fees, penalties, haul, nutrient value); mark unpublished labour/machinery/spreading costs honestly (`src/_astro/src/components/game/manure-desk.tsx:374-384`).
- Keep the AU threshold, fee schedule, penalty rates, nutrient content, volatilization, setbacks, winter ban, inflow/overflow and curing in the engine; the UI reads and labels them.
- Redaction/privacy: facility/field ids are farm-internal; lead with facility kind + location names, ids only as disambiguators (`src/_astro/src/components/game/manure-desk.tsx:261`).

## Accessibility

- Keyboard path: map → Manure desk → card → action → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- Compliance state carries words (due/late/filed/compliant/overdue) and icons, never color alone (`src/_astro/src/components/game/manure-desk.tsx:748-758`).
- Units everywhere: kg, lb, tonnes, m, kg N, `$`, with a converter next to every input; `formatValue` adds days/%/money (`src/_astro/src/components/game/manure-desk.tsx:82-88`).
- Storage tanks have a text alternative with the same numbers (`fillPct`, `levelKg/capacityKg` text alongside gauge, `:268-278`).
- Reduced motion stops fill animation; figures final.
- 8th-grade copy; animal units, setback, incorporation, P-index and MMP explained on first use.
- At 360 px storage cards/map/deadline strip stack with no horizontal overflow; converter/buttons ≥44 px, accessible names match visible rows ("MMP update, 12 days, $250"), axe clean with the application dialog open.

## Player mental model and learnability

- **Prerequisites:** manure contains nutrients; large operations need permits; spreading near water is bad; winter spreading is restricted.
- **Likely misconception:** spreading anywhere is good for the field. The map shows that too much, too close or too late is a violation and a plan is a legal document.
- **First success:** one legal spread where the setback check passes and the field nutrient pool rises.
- **Teaching order:** storage fill → legal spread → MMP filing → compost → hauling → deadlines.
- **Safe practice:** practice mode with a small pit and field; applications previewed with checks; filings confirmed with fee.

## Usability risks

- **Winter spread assumed blocked** — prevention: dialog says allowed but a violation with reduced efficacy/exposure; recovery: journal and map history.
- **AU threshold read from herd only** — prevention: MMP card shows design capacity and live herd with which governs; recovery: card note explains rule.
- **Synthetic N-plan readout mistaken for mandatory MMP** — prevention: two separate named cards; recovery: MMP card links to filing.
- **Trust risk — fee trusted without cap** — prevention: show amount and cap; recovery: linked ledger line.
- **Disabled-option risk** — Turn is disabled until the interval passes with "enabled after the 14-day interval" (`src/_astro/src/components/game/manure-desk.tsx:571-576`); recovery: wait date shown.

## Emotional experience and pacing

- **Before:** weight of a big herd and a regulatory calendar.
- **During:** purposeful work — checking levels, choosing fields, turning compost — with occasional deadline jolts.
- **After:** relief when plan filed and pit down; quiet pride when compost returns to a field.
- **Peak and ending:** a filed plan plus a legal spread in one week is the peak; season fee/penalty/haul/nutrient summary is the ending. Remove arbitrariness — penalties always have a visible cause and next step.

## Juice and feedback moments

- **Storage drops after spread** (level 2): tank falls to settled number and field chip rises; reduced motion: final values; sound: none.
- **MMP filed** (level 2): row stamps "filed" and next deadline appears; reduced motion: static; sound: warm stamp, opt-in.
- **Compost cured** (level 2): windrow turns "ready to apply"; reduced motion: static card; sound: none.
- **Deadline cleared** (level 1): strip row closes with amount paid; reduced motion: static; sound: none.

## Open questions

- Should winter spreading be a hard block in a beginner scenario and free will later?
- Does the plan feel like a chore unless the player sees fields benefit?
- How much P-index/soil-test cadence should be surfaced vs summarized by plan status?
- How should a "simulation only" note land without undermining the lesson?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Storage shows fill/inflow/days-to-full and overflow warning before charge.
- [ ] MMP separates mandatory filing from N-plan readout and states "simulation only".
- [ ] Every spread checks setback and winter rules and states violation vs block.
- [ ] Nutrients shown gross and available in kg and lb; compost applied only when cured.
- [ ] Fields/facilities/herds are pickers; no raw id or tool name on the desk.
- [ ] Manure kg bounded by stock/need with lb converter and recommended-rate default.
- [ ] A test names the winter-spread violation record.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on application dialog.

## Core dependencies (out of scope)

- The animal-unit threshold, fee schedule, penalty rates and anniversary cadence are engine/catalog truth.
- Manure nutrient content, volatilization, setback metres and winter-ban dates are engine models.
- Storage inflow, overflow accounting and compost curing are engine rules run at Night.
- Field nutrient uptake and yield response flow through the general soil engine.
