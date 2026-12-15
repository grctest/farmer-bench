# Diversified and ancillary income - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/18-diversified-ancillary-income-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - agritourism, energy conversion, digester, custom work and side income all exist as actions, and the Water & Energy desk shows energy sites with capital, condition, annual revenue and decommission liability plus the export meter; but there is no portfolio board, offering calendar, insurance gate card, digester herd-gate card, cap meter, retirement checklist or portfolio NAV strip, and agritourism revenue has no estimate-versus-settled surface.

## What the prompt asks for

- A survey of the portfolio: published offerings, sites and digesters, insurance prerequisites, capital needs and decommissioning liabilities before investing.
- Seasonal agritourism with headcount, coverage, labour and a weather-scaled gross clearly marked as an estimate until settled.
- Field-to-energy conversion, the annual contract settlement, and the decommissioning liability shown beside the revenue.
- A digester built only when herd size allows, its revenue settled once, and digestate nutrients returned to the soil.
- Custom work within phase and season caps, with owner availability respected and the dominance guard explained.
- Retirement of an enterprise with structures, disposal proceeds, remaining liabilities and both NAV bases.
- A second offering and settlement without a duplicate annual payment.
- A portfolio board with four cards, an offering calendar, an insurance card, a digester card, a cap meter, a retirement checklist and a portfolio NAV strip.
- Warnings: no active non-crop policy above 20 heads, cap exhausted, settlement already posted, decommissioning payable, metered versus requested export.
- Never hide the liability a retirement leaves, that agritourism revenue is standing- and weather-scaled, or which of two power-export tools is canonical.
- Always separate the estimated seasonal gross from the settled posting.
- Accessibility: calendar keyboard grid and text list, word-only status, units, NAV as a table with a text total, reduced motion, 8th-grade copy for ancillary, decommissioning, digestate and standing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Portfolio board with four stream cards | no | partial | partial | No board exists; agritourism, energy, digester and side income are separate dock actions (`action-catalog.ts:1260-1335`), and the only standing card is the Water & Energy desk's energy panel (`water-desk.tsx:1350-1420`). |
| Survey before investing: offerings, sites, insurance, capital, liability | partial | yes | partial | Energy sites show technology, acres, capacity, capital, annual revenue, decommission liability and last settled kWh (`water-desk.tsx:1350-1405`; `water-plan.ts:1287-1335`); agritourism offerings and the insurance gate live only in engine data (`diversified-enterprises.ts:33-76`; `programs.ts:1093-1110`). |
| Host visitors honestly: heads, coverage, labour, estimated gross | partial | yes | partial | `offer_agritourism` takes `offeringId` and `heads` (`action-fields.ts:911-914`) bounded by season and daily headcount (`diversified-enterprises.ts:505-575`); no coverage check, labour line, estimate badge or settled receipt is shown. |
| Field-to-energy conversion and annual settlement | partial | yes | partial | `convert-field` and `sell-power` are catalog actions (`action-catalog.ts:1260-1273`); the energy card reads the export meter, tariff, credit and digester revenue and offers Settle export (`water-desk.tsx:1373-1420`), but the conversion preview shows no NAV or crop-stop line. |
| Digester with herd gate, revenue once, digestate return | partial | yes | partial | `digester` is a catalog action (`action-catalog.ts:1274-1280`) and digestate has a glossary entry (`glossary.ts:601-605`); the 100-head gate (`diversified-enterprises.ts:262`, `1082-1089`) is never shown, and digestate return has no card. |
| Custom work with caps and owner availability | partial | yes | partial | `quote-job`, `accept-job` and `record-side-income` are catalog actions (`action-catalog.ts:1286-1312`); the cap and dominance guard are only in the description, and the form asks for completed/daysLate (`action-fields.ts:989-992`). |
| Cap meter | partial | partial | no | The remaining cap is one text line in the custom-hire header (`people-desk.tsx:821-830`; `protocol.ts:1389-1396`); no meter, phase-versus-season split or guard reason is rendered. |
| Retirement checklist | no | yes | partial | `retire_enterprise` is a registry tool (`diversification.ts:644-710`) absent from the catalog; the structure seam names the decommission payable but no checklist UI exists. |
| Portfolio NAV strip with labelled buckets | partial | partial | partial | The Finance desk has a NAV breakdown by bucket (`finance-plan.ts:397-478`) and the HUD a net-worth line (`farm-summary.tsx:231-233`); no diversified strip separates cash, receivables, structures and liabilities. |
| Estimated versus settled revenue | partial | partial | partial | The energy card separates annual revenue, last settled kWh and digester credit (`water-desk.tsx:1397-1405`); agritourism gross is never labelled estimated because it is never shown. |
| Insurance prerequisite card | partial | partial | partial | Policies are records in the Money desk (`finance-desk.tsx:1876-1962`); the 20-head agritourism threshold (`programs.ts:1109`) is not stated anywhere in the UI. |
| Journal/inbox for each posting | partial | yes | partial | The shared journal explains codes (`language.ts`); no stream-specific receipt or duplicate-settlement notice is surfaced. |
| Accessibility | partial | partial | n/a | Units and tabular figures appear in the energy card; there is no offering calendar to navigate, and NAV buckets are values, not a table with a text total. |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- **No portfolio board.** The four streams have no common home, so "which stream is carrying the farm" cannot be answered at a glance (`action-catalog.ts:1260-1335`).
- **The whole portfolio projection is unused.** `TurnContext.desks.ecology.diversified` is typed `unknown` (`protocol.ts:2403-2411`), and no `src/_astro` file reads it; `get_enterprise_status` already reports agritourism events, energy sites, digesters and the offering catalogue (`diversification.ts:424-470`) but has no screen.
- **No offering calendar.** Agritourism weekends and settlement dates are not drawn, and policy coverage per day is not shown (`diversified-enterprises.ts:35-76`).
- **No insurance card with the headcount threshold.** The non-crop policy lives in the Money desk records (`finance-desk.tsx:1876`), so the gate that refuses agritourism above 20 heads (`programs.ts:1097-1110`) is invisible until it refuses.
- **No digester card.** The herd gate (`diversified-enterprises.ts:262`, `1082-1089`), capacity, last settlement, digestate available and nutrient return are absent, though digester revenue is one line in the energy card (`water-desk.tsx:1397-1400`).
- **No cap meter.** The phase and season caps and the dominance guard are described in one action description (`action-catalog.ts:1298-1310`) and shown as a single remaining amount (`people-desk.tsx:821-830`), never as a limit with a reason.
- **No retirement checklist.** `retire_enterprise` is a registry-only tool (`diversification.ts:644`), and the decommissioning payable is one line in the energy card (`water-desk.tsx:1355-1365`).
- **Agritourism gross is not distinguished from settled cash.** The card has no revenue line at all; the journal receipt is the only trace.
- **The energy card mixes streams.** Site revenue, export meter and digester annual revenue sit in one panel (`water-desk.tsx:1350-1420`), and the two export tools are not labelled canonical.
- **No duplicate-settlement notice.** "This energy contract has already settled this year" is an engine refusal with no receipt card.
- **Glossary gaps.** Ancillary, decommissioning and standing have no entries beyond digestate (`glossary.ts:601-605`), so the 8th-grade promise is unmet.

## Proposed UX

- **Enterprise portfolio board** in the Home tray: four cards - Agritourism, Energy, Digester, Custom work - each with a status word, an estimated-versus-settled revenue line, a liability chip, the next date and a one-line "what this needs". A fifth summary row carries the two NAV bases.
- **Offering calendar:** a month strip with agritourism weekends and energy settlement dates, each day marked covered or uncovered, with a text list toggle. Selecting a day opens the offering wizard.
- **Agritourism wizard:** offering picker with season and price per head, heads stepper with the 20-head insurance threshold stated inline, labour hours and wage posting, an `estimate` gross labelled weather- and standing-scaled, and a confirm that names when the settled receipt arrives.
- **Insurance card:** the active non-crop policy, coverage, expiry, and "Above 20 visitors needs this policy" - with an Enroll verb when it is missing.
- **Digester card:** herd gate ("needs 100 head, you have 64" with a link to the herd), capacity, last settlement and year covered, digestate kg available, nutrient return preview, and the annual payment marked "pays once a year".
- **Cap meter:** earned against the phase and season limit, the remaining amount as text, and the dominance guard's reason when a job is refused. A limit is drawn as a limit, never as a target.
- **Custom-work card:** engine-rate offers, owner hours available today, and the guard reason before accepting.
- **Retirement checklist:** structures to remove, disposal proceeds, decommissioning payable, contracts, inventory and the NAV effect, each row linking to its resolving action; Confirm stays disabled until acknowledged.
- **Portfolio NAV strip:** cash, receivables, structure values, liabilities and both NAV bases as a table with a text total.
- **Empty state:** "No ancillary enterprises yet. Agritourism needs insurance; energy needs an eligible field; the digester needs livestock."
- Progressive disclosure: the board always; calendar and cap meter one layer; retirement checklist inside the wizard; raw forms in Manual.

## Data and server needs

- Replace the `unknown` diversified slice (`protocol.ts:2403-2411`) with a typed view: offerings, agritourism events, energy sites, digesters, digestate inventory, settlement posted flags, decommission liabilities and condition.
- Publish the ancillary budget: owner hours used and budget, phase cap and season cap used and remaining, plus the dominance guard reason.
- Publish the agritourism insurance gate: policy id, coverage, expiry and headcount threshold.
- Publish the digester herd gate: required head, current head and the enabling herd tool.
- Add a retirement dry run returning disposal proceeds, remaining payables, contracts and the NAV delta.
- Keep the energy card's export meter slice (`water-desk.tsx:487-500`) and label which export tool is canonical.
- Preserve `redactSeeds`: revenue, caps and liabilities are player-facing; hidden settlement draws stay sealed.
- Any value the engine does not publish shows "unavailable", never a guess.

## Accessibility

- The offering calendar needs a keyboard grid and a text list of the same events.
- No colour-only status: capped, covered, settled and retired each carry a word.
- Units everywhere: dollars, kWh, head, kg of digestate, with tabular figures.
- NAV buckets are a table with a text total, not only a stacked bar.
- Reduced motion removes the settlement count-up; the final value appears.
- 8th-grade copy; ancillary, decommissioning, digestate and standing get glossary entries on first use (`glossary.ts:601-605` has digestate only).

## Player mental model and learnability

- **Prerequisites:** a farm can earn from more than crops, and an asset can carry a liability.
- **Likely misconception:** that ancillary income is free money. The insurance gate, the cap meter and the decommissioning line correct that: every stream has a prerequisite and a tail.
- **First success:** hosting one agritourism weekend and reading the settled receipt.
- **Teaching order:** agritourism with insurance, then energy with its liability, then the digester, then custom work with caps, then retirement.
- **Safe practice:** practice mode; offerings are seasonal and previewed, and a retirement can be previewed before confirm.

## Usability risks

- **Annual settlement is expected monthly** - prevention: the card says "pays once a year, next 30 Nov"; recovery: the receipt shows the year it covered.
- **The decommissioning liability is forgotten at exit** - prevention: the liability chip is on the card and repeated in the retirement checklist; recovery: the payable remains visible in NAV.
- **The cap is read as a target** - prevention: the meter shows a limit with the guard's reason; recovery: the next phase resets it.
- **Trust risk - agritourism gross is remembered as cash** - prevention: "estimated" on the offering, "settled" only on the receipt; recovery: the journal compares both.
- **A digester is built without the herd** - prevention: the herd gate is on the Digester card before the build form; recovery: the refusal links to the herd card.
- **An enterprise action is disabled with an invisible reason** - prevention: a greyed button shows "Needs a non-crop policy above 20 heads" or "Settled this year - next 30 Nov" on its face; recovery: the insurance card or the receipt.

## Emotional experience and pacing

- **Before:** curiosity about what else the farm could be.
- **During:** the pleasure of balancing a portfolio - insurance, dates, caps, liabilities.
- **After:** satisfaction when several streams post; caution when one carries a tail.
- **Peak and ending:** the peak is the first year the ancillary streams beat the crops; the ending is the retirement checklist and the NAV. Remove spreadsheet tedium: each card must answer "what now?" in one line.

## Juice and feedback moments

- **Offering posted** (level 2): the calendar day fills and the labour posting appears; reduced motion: static; sound: a small crowd murmur, opt-in.
- **Annual settlement** (level 3): the contract line settles and the net counts to its final value; reduced motion: final receipt; sound: a soft meter stop, opt-in.
- **Digester running** (level 2): the gas and digestate meters fill together; reduced motion: final meters; sound: a low hum, opt-in.
- **Enterprise retired** (level 2): the card closes and the remaining liability stays in amber; reduced motion: static; sound: one low note, opt-in.
- Offering, custom-work and retirement forms stay at level 1.

## Open questions

- How many ancillary streams can a student hold before the board needs a filter?
- Should liabilities be netted into the headline NAV or always shown separately?
- Does agritourism teach more as a revenue line or as a labour-and-coverage puzzle?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Agritourism above 20 heads is blocked without an active non-crop policy.
- [ ] Each annual settlement posts at most once per year.
- [ ] The ancillary cap and the dominance guard are visible before accepting a job.
- [ ] Energy conversion stops crop development and enters NAV once.
- [ ] Digestate application returns nutrients within setback and capacity rules.
- [ ] Retirement shows disposal proceeds, remaining payables and the NAV effect.
- [ ] Estimated revenue is visually distinct from settled revenue everywhere.
- [ ] Any value the engine cannot publish shows "unavailable", never a guess.
- [ ] No raw tool name, JSON or enterprise/site id appears on the board; enterprise, field and site pickers show human names with their context.
- [ ] Headcount, days, units and settlement year are bounded, unit-labelled and defaulted; estimated revenue is labelled everywhere and never styled as settled.
- [ ] Each card shows current state (coverage, cap remaining, liability) next to the choice and the full deal before commitment.
- [ ] Each enterprise dialog ends in an in-dialog receipt, and the portfolio board is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: an annual settlement posting at most once per year, and the agritourism insurance gate above 20 heads.

## Core dependencies (out of scope)

- Offering definitions, standing and weather scaling are engine and catalog models (`diversified-enterprises.ts:33-76`); the UI shows the estimate and the settled receipt.
- Energy output, export metering and annual settlement are engine authority; the UI displays posted values.
- Digester herd gates, biogas revenue and digestate nutrients are engine rules (`diversified-enterprises.ts:262`, `1082-1089`); the UI explains them.
- Ancillary caps, dominance and late liability are engine authority; the UI shows the remaining cap.
- Structure values, decommissioning liabilities and NAV are engine and scoring authority; the UI shows both bases.
