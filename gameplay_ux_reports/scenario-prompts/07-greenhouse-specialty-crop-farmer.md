# Greenhouse / protected high-value crop farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard covers more of the protected-cultivation loop than the earlier audit credited: field cards publish a `greenhouse` observation with climate mode, temperature/humidity drift, sticky-card counts and beneficial releases (`src/_astro/src/components/game/field-desk.tsx:288-345`, `src/_astro/src/components/game/field-desk.tsx:354-415`), the nursery card projects dated transplant batches with capacity and expiry (`src/_astro/src/components/game/nursery-card.tsx:242`), the pest desk has a beneficial catalogue, planner and comparison (`src/_astro/src/components/game/pest-desk.tsx:165-168`), and the Packhouse publishes lines with daily kg capacity, graded lots with a grade stamp and shelf-life days, plus the honest line "only the graded stage is projected" (`src/_astro/src/components/game/processing-desk.tsx:481-580`). No dedicated Protected desk exists, though: structure capital, frost buffer and nightly energy are not previewed on a single Climate panel, the establishment bonus is not shown at the moment of plant-out, and there is no season margin view with an honest "not enough settled data yet" state.

## What the prompt asks for

- Stand up a protected enterprise with capital, frost buffer, usable acres and nightly energy previewed before commit.
- Raise and place transplants with dated batches, cell capacity and a capped establishment bonus at plant-out.
- Tend the canopy from sticky-card bands, choosing beneficials over a spray reflex, with no hidden pest pressure.
- Harvest and run a lot through wash/pack/cool/grade within daily capacity, with trim loss and grade outturn visible.
- Sell high-value lots through direct or specialty channels with certification, standing and delivery windows in view.
- A season view of capital, energy, labor and revenue with an honest "not enough settled data yet" for unsupported projections.
- Guided Farm: Greenhouse card and Protected desk with Climate/Transplants/Scouting/Postharvest/Market/Season tabs.
- Accessibility: keyboard path, non-color status, tabular units, chart summaries, 360 px, 44 px targets and an axe-clean pack dialog.
- Failure recovery for an already-protected field, expired batch, full line, below-min grade, closed delivery window and a rejected caller price.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Greenhouse card / climate observation | partial | partial | no | `greenhouseHouses` reads per-field greenhouse records into houses with climate mode, temp/RH and sticky/beneficial counts (`src/_astro/src/components/game/field-desk.tsx:288-345`, `src/_astro/src/components/game/field-desk.tsx:354-415`). |
| Structure capital / frost buffer preview | no | no | no | Structure building is a generic tool form; no capital/frost-buffer line is projected (`src/_astro/src/components/forms/schema-form.tsx`). |
| Nightly energy preview + ledger line | no | no | no | No energy projection is published in the field/processing views. |
| Dated transplant batches | partial | partial | no | Nursery card projects cells, sow date and expiry with a planting-window note (`src/_astro/src/components/game/nursery-card.tsx:242`); tools exist (`src/_astro/src/game/action-catalog.ts:1573`, `src/_astro/src/game/action-catalog.ts:1584`). |
| Establishment bonus at plant-out | no | no | no | Handbook defines the establishment factor (`src/_astro/src/game/glossary.ts:80-85`), but no capped bonus appears at plant-out. |
| Sticky-card band, not false precision | partial | partial | no | Sticky count is a raw number on the house card (`src/_astro/src/components/game/field-desk.tsx:411-415`), not a band with noise text. |
| Beneficial vs spray comparison | partial | partial | no | `beneficialCatalogue`, `beneficialPlanner` and `beneficialComparison` are projected (`src/_astro/src/components/game/pest-desk.tsx:165-168`), with a triage wizard (`src/_astro/src/components/game/pest-triage-wizard.tsx:135-170`). |
| Wash/pack/cool/grade line + capacity | yes | yes | no | Packhouse lines show `used / capacity kg today`, a full-today badge and a bottleneck line (`src/_astro/src/components/game/processing-desk.tsx:495-542`). |
| Graded lots with grade + shelf life | yes | yes | no | `gradedLots` rows show grade, days left and quantity; only the graded stage is published (`src/_astro/src/components/game/processing-desk.tsx:547-580`). |
| Trim loss / grade outturn table | no | no | no | No trim-loss or outturn readout is projected; the grade ladder helper marks a rung without inventing a prior grade (`src/_astro/src/game/processing-plan.ts:320-354`). |
| Channel gates / specialty delivery window | partial | partial | no | Generic settlement path labels exist (`src/_astro/src/game/settlement-preview.ts:433-438`) and direct sale is catalogued (`src/_astro/src/game/action-catalog.ts:822`), but no channel-gate card. |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `src/_astro/src/components/game/action-dialog.tsx:492-506`). |
| Season margin with honest gap | no | no | no | `SeasonRecap` is generic (`src/_astro/src/components/game/season-recap.tsx`, `src/_astro/src/game/season-recap.ts`); no capital/energy/revenue view. |
| AI cockpit protected view | no | no | partial | Decision trace reports calls and rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); no house or batch delta. |

## Gaps

- **No Protected desk.** The climate facts live on field cards (`src/_astro/src/components/game/field-desk.tsx:288-345`), so the six named tabs are absent and the player must cross screens to read temperature, batches, scouting and the packhouse.
- **Capital and nightly energy are invisible.** Building a structure and changing climate go through schema forms (`src/_astro/src/components/forms/schema-form.tsx`) with no capital/frost-buffer line and no "what Night will do tonight" estimate.
- **Sticky count is a number, not a band.** The house card prints `{stickyCount} sticky traps` (`src/_astro/src/components/game/field-desk.tsx:411-415`), which invites reading a noisy sample as exact pest pressure.
- **Establishment bonus is undefined.** The handbook defines it (`src/_astro/src/game/glossary.ts:80-85`) but plant-out shows no capped bonus at the moment it applies.
- **Trim loss and grade outturn are missing.** The packhouse shows graded lots and shelf life (`src/_astro/src/components/game/processing-desk.tsx:547-580`) but no source-to-grade outturn or trim-loss line.
- **No channel gates.** Direct/spot sale exists (`src/_astro/src/game/action-catalog.ts:822`), but certification, standing and delivery-window requirements are not shown before a lot is chosen.
- **No rejected-price copy in the UI.** The engine's settled-price refusal is a rule, but no dialog restates "Settled price: 214¢/crate".
- **No season margin view** with `not enough settled data yet` — the most important honesty requirement for a fixed-seed protected run.

## Proposed UX

- **Greenhouse card** on the Farmstead board: covered acres, climate mode, temperature/humidity with drift arrow, sticky-count band, transplant alerts, line capacity used and last night's energy. Reuse the house fact grid (`src/_astro/src/components/game/field-desk.tsx:78-95`, `src/_astro/src/components/game/field-desk.tsx:354-415`) and open a Protected desk from one button.
- **Protected desk tabs** — Climate, Transplants, Scouting, Postharvest, Market, Season — built with the shared tabs component; each tab reuses an existing building block rather than inventing a form.
- **Climate panel**: three mode cards (vent / heat / closed), each with `what Night will do tonight`, a temperature/humidity drift arrow and an expected-energy range marked `(estimate)`. Show `sensor not reporting — last reading day 180` when a reading is missing, never `0% RH`.
- **Transplants**: the existing batch table gains cells bounded by free bench space (`1,200 of 2,400 cells free`), a sow date defaulting to today with expiry previewed, and a plant-out action that names the field and the capped establishment bonus before commit.
- **Scouting**: replace the raw sticky count with a band plus a trend line and the words `estimate from sticky cards`; beneficial and spray options stay separate so the biological choice is deliberate (`src/_astro/src/components/game/pest-desk.tsx:165-168`).
- **Postharvest**: keep the Packhouse lines and graded-lot list (`src/_astro/src/components/game/processing-desk.tsx:481-580`), add a trim-loss readout and a grade-outturn table per lot, and keep the honest "only the graded stage is projected" note.
- **Market**: channel cards state certification, standing and delivery-window gates before a lot is chosen; a rejected caller price is restated with the settled price and a `Cancel` path.
- **Season view**: structure capital, line capital, nightly energy, labor and lot revenue as settled rows; any forward projection is separate, labelled and can read `not enough settled data yet` — never a payback number the engine cannot settle.
- **AI cockpit strip**: `call pack · line capacity 120/120 · graded lot B · trim 8% · rejected code`, linked to trace rows (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Data and server needs

- Project capital, frost buffer, usable acres and the nightly energy estimate into the structure/climate view; none exists in the current desk projections.
- Publish sticky counts as a band with a noise estimate and a trend, not a bare integer (`src/_astro/src/components/game/field-desk.tsx:411-415`).
- Publish the capped establishment bonus at plant-out and the batch's consumed-once state.
- Publish trim loss and grade outturn per packed lot; the graded-lot stage is already projected (`src/_astro/src/components/game/processing-desk.tsx:516-519`).
- Publish channel gates (certification, standing, delivery window) and the engine's settled price on a rejected caller price.
- Publish a season view whose projection is explicitly marked unsupported until enough settled data exists.
- Keep Night climate simulation, humidity drift, energy billing, disease factor, batch expiry, grade-table pricing and trim loss in the engine; the UI reads and labels them.
- Redaction/privacy: customer and contract terms on specialty channels are commercial data; show only the farm's own standing and public gates.

## Accessibility

- Keyboard path: map → Greenhouse card → tabs (arrows, Home/End) → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- Humidity, sticky band, disease and grade carry icon plus word; the existing chip helper is text-bearing (`src/_astro/src/components/game/apiary-desk.tsx:60-76` demonstrates the pattern).
- Units everywhere with tabular figures — `sq ft`, `crates`, `$/crate`, `kWh-equivalent`, `%RH`, `°C`; the fact grid right-aligns numeric values (`src/_astro/src/components/game/apiary-desk.tsx:78-95`).
- Humidity, sticky trend and grade-outturn charts get text summaries and table toggles, following the inspection-gauge pattern (`src/_astro/src/components/game/market-depth.tsx:376-409`).
- Reduced motion removes climate and count-up animations; settled numbers remain and the OS query is honoured (`src/_astro/src/styles/global.css:216`).
- 8th-grade copy; `sticky card`, `beneficial`, `trim loss` and `establishment bonus` resolve on first use (`src/_astro/src/game/glossary.ts:80-85`, `src/_astro/src/game/glossary.ts:293-298`).
- At 360 px climate cards stack, the grade table scrolls inside its own container, the ticket does not widen the page; every target ≥44 px, names match visible labels (`Pack and grade`, not `process_lot`), and axe is clean with the pack dialog open.

## Player mental model and learnability

- **Prerequisites:** plants grow under cover; humidity and heat affect disease; a batch is a finite input; a graded lot sells differently from a raw lot.
- **Likely misconception:** "A greenhouse means no weather." The structure buffers frost but humidity and heat drift overnight and energy is a real daily cost — the Climate panel must show drift and bill together.
- **First success:** plant the first transplant batch and watch the establishment bonus appear on the field card.
- **Teaching order:** build → climate → raise/plant transplants → scout → release a beneficial → harvest → pack and grade → sell direct → sign a specialty contract.
- **Safe practice:** practice mode with a starter greenhouse; direct sales are previewed, contracts inspected before signing, and climate changes reversible.

## Usability risks

- **Sticky count read as exact pest pressure** — prevention: band, trend and `estimate from sticky cards`; recovery: scout again after a day and compare the trend.
- **First energy bill is a surprise** — prevention: tonight's estimate appears before enabling or adjusting climate; recovery: an itemized ledger line links back to Climate.
- **A batch silently expires** — prevention: expiry countdown and an alert naming plant-out; recovery: the expired batch stays visible with a discard action (`src/_astro/src/components/game/nursery-card.tsx:242`).
- **Trust risk — a margin card shows an unsupportable payback** — prevention: only settled costs and actual revenue, with projections labelled and requiring player assumptions; recovery: the card reads `not enough settled data yet`.
- **A house with no humidity reading shows 0% RH** — prevention: `sensor not reporting` with last reading and date; recovery: service the sensor before venting blindly.
- **Disabled-option risk** — a lot below a channel's minimum grade keeps its row disabled with `Grade B below minimum A`, and the pack line at capacity keeps its row with `Next slot tomorrow` rather than disappearing.

## Emotional experience and pacing

- **Before:** curiosity and ambition — a protected farm feels like a workshop for valuable plants.
- **During:** attentiveness to a living climate, with small satisfactions when a beneficial eases a flare or a lot grades clean; decision surfaces stay at level 1.
- **After:** pride in a well-graded lot; sober acceptance when a batch expires or a delivery window closes.
- **Peak and ending:** the first specialty settlement is the peak; the season margin view is the ending. Remove the feeling of fiddling with vents that gives no visible consequence.

## Juice and feedback moments

- **Night climate settles** (level 1): the humidity arrow moves to its settled value with a neutral tone; reduced motion: static delta text; sound: none.
- **Beneficial release** (level 2): the pest band eases and a beneficial chip appears on the house; reduced motion: chip and number only; sound: soft wing flutter, opt-in.
- **Graded lot minted** (level 2): the lot passport flips from source lot to graded lot with a grade stamp; reduced motion: static stamp; sound: soft stamp, opt-in.
- **First specialty settlement** (level 3): the receivable posts and the contract row seals; reduced motion: final numbers; sound: warm chime, opt-in.

## Open questions

- How much climate granularity (per house versus per bay) can a student manage before the nightly ritual becomes a spreadsheet?
- Should beneficials and sprays share one recommendation card, or stay separate so the biological choice feels deliberate?
- Does the grade line teach trim loss better as a number or as a visual outturn pile — and does either survive reduced motion?
- What is the minimum settled history before the season view stops saying `not enough settled data yet`?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Building a structure previews capital, frost buffer and nightly energy before confirm.
- [ ] Climate changes state what Night will do and post an itemized energy line afterwards.
- [ ] A transplant batch shows cells, expiry and the establishment bonus, and is consumed exactly once.
- [ ] Sticky counts are presented as noisy estimates, never hidden pest pressure.
- [ ] A beneficial release visibly changes factors and is distinguishable from a spray.
- [ ] The line enforces daily capacity and shows trim loss and grade outturn for every graded lot (`src/_astro/src/components/game/processing-desk.tsx:495-580`).
- [ ] Every sale channel shows its gates before a lot is chosen.
- [ ] Any margin projection the engine cannot settle shows `not enough settled data yet`.
- [ ] No raw tool name, JSON or id appears on the Protected desk; pickers are labelled by crop, date and grade.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; missing readings say `not published`.
- [ ] The climate, pack and contract dialogs show their deal before confirm and end in an in-dialog receipt.
- [ ] With the pack dialog open: axe clean, keyboard path completes, 360 px no horizontal overflow.
- [ ] A test names the Night consequence: enabling climate posts one itemized energy line and updates settled humidity, and a batch cannot be planted twice.

## Core dependencies (out of scope)

- Night climate simulation, humidity drift, energy billing and the disease factor are engine models; the UI displays their results.
- Structure capital/NAV, frost buffer and protected-field bounds are engine rules.
- Transplant batch expiry and the establishment-bonus cap are engine authority.
- Grade-table pricing, trim loss and channel acceptance are engine and catalog truth.
- A fixed-seed protected-cultivation margin is unproven; the UX must not promise a payback number the engine cannot settle.
