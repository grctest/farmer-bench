# Diversified and ancillary income - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/18-diversified-ancillary-income-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - every action the persona needs is reachable, and two of the four streams have real, honest readouts: the Water & Energy desk shows energy-site capital, annual revenue, decommission liability, last settled kWh and a metered export with a Settle export button (`src/_astro/src/components/game/water-desk.tsx:1282-1428`), and the People desk shows owner hours, a season cap left and off-farm offers with a Record the job button (`src/_astro/src/components/game/people-desk.tsx:708-882`). What is absent is the portfolio *view*: there is no board, offering calendar, insurance headcount gate card, digester herd-gate card, cap meter drawn as a limit, retirement checklist or portfolio NAV strip. The server does publish `desks.ecology.diversified` (`src/_elysia/app/src/sessions/observation.ts:3829-3834`, typed `unknown` at `src/_elysia/app/src/protocol.ts:2792-2795`) but no frontend component reads it - the strongest evidence that the concept is present in data and missing in UX.

## What the prompt asks for

- A portfolio board on the farmstead map with Agritourism, Energy, Digester and Custom-work cards, each with status, estimated-versus-settled revenue, a liability chip, the next date and a one-line "what this needs".
- A survey of published offerings, sites, digesters, insurance prerequisites, capital needs and decommission liabilities before investing.
- Seasonal agritourism with headcount, coverage, labour and a weather-scaled gross clearly labelled an estimate until it settles.
- Field-to-energy conversion, a once-per-year settlement, and the decommissioning liability shown beside the revenue.
- A digester gated on herd size, biogas revenue settled once, and digestate nutrients returned to the soil.
- Custom work within phase and season caps, with owner availability and the dominance guard visible before acceptance.
- A cap meter showing an ancillary limit (not a target) with the reason a job is refused.
- Retirement of an enterprise with structures, disposal proceeds, remaining payables and both NAV bases.
- An in-dialog receipt per stream with a repeat action, and a second offering/settlement that cannot double-pay.
- Warnings: no non-crop policy above 20 heads, cap exhausted, already settled this year, decommissioning payable, metered not requested export.
- Never hide agritourism's standing/weather scaling, the retirement tail, or which of two power-export tools is canonical.
- Accessibility: calendar keyboard grid plus text list, word-only status, units, NAV as a table with a text total, reduced motion, 8th-grade copy for ancillary/decommissioning/digestate/standing.

## Current UX support

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview, recovery or labelling; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Portfolio board with four stream cards | no | partial | partial | No board exists. Streams are separate dock verbs (`src/_astro/src/game/action-catalog.ts:1263-1337`) and the only cross-stream panel is Energy & export (`src/_astro/src/components/game/water-desk.tsx:1282-1428`). |
| Survey offerings, sites, policy, capital, liability | partial | yes | partial | Energy sites show technology, capital, annual revenue and decommission liability (`water-desk.tsx:1329-1366`); the diversified slice is published but unread (`protocol.ts:2794`, `observation.ts:3830`). |
| Host visitors: heads, coverage, labour, estimated gross | partial | yes | partial | `agritourism` takes `offeringId` + `heads` (`action-fields.ts:438`, `947`); no coverage/labour/gross line is rendered anywhere. |
| Insurance headcount gate (20 heads) | no | partial | partial | The gate exists in engine rules only; the Money desk lists policies generically (`finance-desk.tsx:1335-1379` is co-op, not non-crop) and no front-end mentions the threshold. |
| Field-to-energy conversion and annual settlement | partial | yes | partial | `energy`/`sell-power` actions (`action-catalog.ts:1263-1277`); Energy card shows capital, revenue and liability, export meter and "Settle export" (`water-desk.tsx:1342-1422`), but no crop-stop or NAV line in the preview. |
| Digester herd gate, revenue once, digestate return | partial | yes | partial | `digester` action (`action-catalog.ts:1279-1284`); one "Digester annual revenue" line (`water-desk.tsx:1397-1402`); no herd gate, capacity, last settlement year or digestate card. |
| Custom work within caps / dominance guard | partial | yes | partial | Quote/accept/income actions (`action-catalog.ts:1293-1317`); Side income card shows season cap left and offers (`people-desk.tsx:796-882`); the dominance guard is only in the action description. |
| Cap meter drawn as a limit with a reason | partial | partial | no | One text line "season cap left $X" (`people-desk.tsx:824-830`); no meter, phase/season split or guard reason. |
| Offering calendar with coverage per day | no | no | no | No calendar component consumes agritourism events; `WorkWindowStrip` exists but is only used by perennials (`work-window-strip.tsx:15-70`, `perennial-desk.tsx:480`). |
| Retirement checklist with proceeds/payables/NAV | no | partial | partial | No `retire_enterprise` action in the curated catalog; it appears only via More tools (`action-catalog.ts:2694-2717`), and the decommission liability is a read-only line (`water-desk.tsx:1354-1359`). |
| Portfolio NAV strip, two bases | partial | partial | partial | NAV buckets are computed honestly (`finance-plan.ts:359-478`) and the Money desk shows them, but no diversified strip separates cash, receivables, structures and liabilities. |
| Estimated versus settled separation | partial | partial | partial | Energy card separates "Annual revenue (engine)" and "Last settled kWh" (`water-desk.tsx:1348-1365`); agritourism gross is never shown, so it cannot be mislabelled - but also never learned. |
| In-dialog receipt with a repeat action | partial | yes | n/a | ActionDialog stages are `step | preview | receipt` with "Do another" (`action-dialog.tsx:115`, `:1065-1137`); applied to all streams through the shared dialog, not a stream-specific receipt. |
| Plain-language refusals in journal | partial | partial | partial | `explainCode` maps engine codes (`language.ts`), including a digester no-feedstock line (`language.ts:796`), but no stream-specific receipt card. |
| 8th-grade copy for domain terms | partial | partial | n/a | Handbook has digestate (`glossary.ts:602`) but no "agritourism", "ancillary", "decommissioning" or "standing" entry. |
| Accessibility of the new surfaces | n/a | partial | n/a | Existing off-farm controls are small (`h-6` buttons at `people-desk.tsx:850-879`, below 44 px); no calendar to navigate exists yet. |

## Gaps

- **No portfolio board.** The four streams have no common home, so "which stream is carrying the farm" cannot be answered at a glance (`action-catalog.ts:1263-1337`).
- **The diversified projection is unused.** `desks.ecology.diversified` is typed `unknown` (`protocol.ts:2794`) and published as a bounded slice (`observation.ts:3829-3834`), but a repo-wide read shows no `src/_astro` consumer - only `wildlife` is read (`entity-options.ts:248`).
- **No offering calendar.** Agritourism weekends and annual settlement dates are never drawn; the shared window strip is wired only to perennial windows (`work-window-strip.tsx:15-70`).
- **No insurance card with the 20-head threshold.** Policies live in generic Money records (`finance-desk.tsx`); the gate is invisible until it refuses.
- **No digester card.** Herd gate, capacity, last settlement year, digestate available and nutrient return are absent; only a revenue line exists (`water-desk.tsx:1397-1402`).
- **No cap meter with a guard reason.** One "season cap left" line (`people-desk.tsx:824-830`) cannot teach that the cap is a limit, nor explain the dominance guard.
- **No retirement checklist.** `retire_enterprise` is a specialist fallback action (`action-catalog.ts:2694-2717`) with no preview of proceeds, payables or NAV effect.
- **Agritourism revenue has no estimate surface.** Because no card shows a gross, the "estimated until settled" lesson cannot be taught.
- **Raw ids on a player surface.** Energy sites render `site.id` in `font-mono` and water-right rows render ids as the primary button label (`water-desk.tsx:1303`, `:1038`, `:469`), violating the "no raw id as a label" standard.
- **Glossary gaps.** Only digestate is defined (`glossary.ts:602`); the other three persona terms are undefined on first use.

## Proposed UX

- **Enterprise portfolio board** in the Home tray: four cards (Agritourism, Energy, Digester, Custom work) with a status word, estimated-versus-settled revenue, a liability chip, the next date and a one-line "what this needs". A fifth summary row carries the two NAV bases as a table with a text total, reusing the `finance-plan.ts:443-478` bucket reader.
- **Offering calendar:** month strip with agritourism weekends and annual settlement dates, each day carrying covered/uncovered as words, plus a text-list toggle (the same pattern as the contractor capacity calendar at `contractor-desk.tsx:676-704`). Selecting a day opens the existing agritourism action dialog with prefilled heads.
- **Agritourism wizard:** offering picker, heads stepper with the 20-head policy threshold stated inline, labour hours and wage posting, and a weather/standing-scaled gross shown with `state="estimate"` (the shared `PreviewPanel` already supports this at `irrigation-pass-wizard.tsx:326-425`). Confirm names the date the settled receipt arrives.
- **Insurance card:** active non-crop policy, coverage, expiry and "Above 20 visitors needs this policy", with an Enroll action from the existing policy tools.
- **Digester card:** herd gate with current head and a link to the herd card, capacity, last settlement and year, digestate available, and a nutrient-return preview marked "pays once a year".
- **Cap meter:** earned against phase and season limits, remaining as text, drawn as a limit (not a target) with the dominance-guard reason; reuse the owner-hours ring text equivalent at `people-desk.tsx:771-776` as the accessibility pattern.
- **Retirement checklist:** structures, disposal proceeds, decommissioning payable, contracts, inventory and NAV effect, each row linking to its resolving action; Confirm disabled until acknowledged with the reason printed on the row.
- **Receipts:** each enterprise dialog ends on the shared receipt stage with "Do another"/"Survey the portfolio" (`action-dialog.tsx:1129`).
- **Empty state:** "No ancillary enterprises yet. Agritourism needs insurance; energy needs an eligible field; the digester needs livestock."
- Progressive disclosure: board always; calendar and cap meter one layer down; retirement checklist inside the wizard; raw forms remain in More tools/Manual. No new desk is required - the board belongs in the existing Home tray.

## Data and server needs

- Type `desks.ecology.diversified` (`protocol.ts:2794`) instead of `unknown`: offerings, agritourism events, energy sites, digesters, digestate inventory, settlement-posted flags, decommission liabilities and condition. The server already publishes a bounded slice (`observation.ts:3829-3834`); a typed view is a wire-contract change, not an engine change.
- Publish the ancillary budget: owner hours used/budget, phase cap and season cap used/remaining, dominance-guard reason - reusing the `labour` and `customHire` slices the People desk already reads (`people-desk.tsx:805-830`).
- Publish the agritourism insurance gate: policy id, coverage, expiry, headcount threshold; publish the digester herd gate: required head, current head and enabling herd tool.
- Add a retirement dry run returning disposal proceeds, remaining payables, contracts and NAV delta, surfaced as a preview before commit.
- Keep the energy export slice and explicitly label which export tool is canonical - the desk already resolves one via `enablingTool` with a `sell_power_export` fallback (`water-desk.tsx:498-509`).
- Preserve the existing redaction boundary: RNG seeds only are dropped, player seed state stays visible (`observation.ts:255-268`); revenue, caps and liabilities are player-facing, hidden settlement draws stay sealed.
- Any value the engine does not publish keeps the existing "Not published" form (`water-desk.tsx:1311-1315`), never a guess.

## Accessibility

- Calendar needs a keyboard grid and a text list of the same events, matching the existing capacity-calendar pattern (`contractor-desk.tsx:698-704`).
- No colour-only status: capped, covered, settled, retired carry words.
- Units everywhere: dollars, kWh, head, kg of digestate, with tabular figures.
- NAV buckets are a table with a text total, not a stacked bar alone.
- Reduced motion removes the settlement count-up; the final value appears (the count-up hook already exists at `src/_astro/src/hooks/use-count-up.ts`).
- 8th-grade copy; add handbook entries for ancillary, decommissioning, agritourism and standing (`glossary.ts:602` has digestate only).
- Portfolio cards and calendar cells are 44 px targets; the current `h-6` side-income buttons (`people-desk.tsx:850-879`) model what to avoid.
- Names match visible content; cap meter's accessible name states remaining in words; 360 px stacks the four cards with no horizontal overflow; axe-clean.

## Player mental model and learnability

- **Prerequisites:** a farm can earn from more than crops; an asset can carry a liability.
- **Likely misconception:** ancillary income is free money. The insurance gate, cap-as-limit and decommissioning line correct it: every stream has a prerequisite and a tail.
- **First success:** hosting one agritourism weekend and reading the settled receipt in the shared dialog.
- **Teaching order:** agritourism with insurance, then energy with its liability, then the digester, then custom work with caps, then retirement.
- **Safe practice:** practice mode; offerings are seasonal and previewed; the retirement checklist is a preview before confirm; the action dialog supports discard-on-Escape with focus return (`action-dialog.tsx:264-285`).

## Usability risks

- **Annual settlement expected monthly** - prevention: card says "pays once a year, next 30 Nov"; recovery: receipt shows the year covered.
- **Decommissioning forgotten at exit** - prevention: liability chip on the card and repeated in the checklist; recovery: payable stays visible in NAV.
- **Cap read as a target** - prevention: draw a limit with the guard reason, not a progress bar; recovery: next phase resets it and the meter says so.
- **Trust risk - estimated agritourism gross remembered as cash** - prevention: `state="estimate"` on the offering, "settled" only on the receipt; recovery: journal compares both.
- **Disabled option with invisible reason** - prevention: a greyed "Host event" says "Needs a non-crop policy above 20 heads" on its face (the current `title` tooltip pattern at `land-desk.tsx:665-668` is not enough); recovery: the insurance card.
- **Dialog traps focus** - prevention: reuse the existing Escape guard and focus return (`action-dialog.tsx:264-271`); recovery: draft preserved.

## Emotional experience and pacing

- **Before:** curiosity about what else the farm could be.
- **During:** the pleasure of balancing a portfolio - insurance, dates, caps, liabilities.
- **After:** satisfaction when several streams post; caution when one carries a tail.
- **Peak and ending:** first year ancillary streams beat crops; ending is the retirement checklist and NAV. Remove spreadsheet tedium: each card answers "what now?" in one line.

## Juice and feedback moments

- **Offering posted** (level 2): calendar day fills and labour posting appears; reduced motion: static; sound: light crowd murmur, opt-in and off by default.
- **Annual settlement** (level 3): contract line settles and net counts exactly to the settled value; reduced motion: final receipt; sound: soft meter stop, opt-in.
- **Digester running** (level 2): gas and digestate meters fill together; reduced motion: final meters; sound: low hum, opt-in.
- **Enterprise retired** (level 2): card closes and remaining liability stays in amber; reduced motion: static; sound: one low note, opt-in.

## Open questions

- After how many streams does the board need a filter or grouping rather than four fixed cards?
- Should liabilities be netted into the headline NAV or always shown separately, given the engine already publishes both bases?
- Does agritourism teach better as a revenue line or as a labour-and-coverage puzzle? The current build has neither surface, so this is genuinely open.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name; ids appear only in disclosures.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] The result appears in the journal/inbox and is inspectable via Records.
- [ ] Agritourism above 20 heads is blocked without an active non-crop policy.
- [ ] Each annual settlement posts at most once per year and the receipt names the year.
- [ ] Cap and dominance guard are visible before accepting a job.
- [ ] Energy conversion stops crop development and enters NAV once.
- [ ] Digestate returns nutrients within setback and capacity rules.
- [ ] Retirement shows proceeds, remaining payables and the NAV effect.
- [ ] Estimated revenue is visually distinct from settled revenue everywhere (`state="estimate"`).
- [ ] Any value the engine cannot publish shows "Not published"/"unavailable", never a guess.
- [ ] Every number is bounded, unit-labelled and defaulted; NAV is a table with a text total.
- [ ] Each dialog ends in a receipt with a repeat action; board works at 360 px and is axe-clean.
- [ ] A test names the once-per-year settlement and the 20-head insurance gate.

## Core dependencies (out of scope)

- Offering definitions, standing/weather scaling, energy output, export metering, digester herd gates, biogas revenue, digestate nutrients, ancillary caps, dominance, structure values, decommissioning liabilities and NAV are engine, catalog and scoring authority (`src/farmbench/...`). The UI only displays published values and receipts.
- A typed diversified desk view is a server projection change (`protocol.ts:2794`), not an engine change; it is included here as data needs, not as a request to alter simulation rules.
