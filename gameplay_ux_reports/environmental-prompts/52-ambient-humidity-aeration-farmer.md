# Ambient humidity aeration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/52-ambient-humidity-aeration-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk shows lot moisture, temperature, wet-holding and heating flags, and the engine computes an aeration equilibrium from the day's air, but the dashboard never shows equilibrium, fan state, aeration cost or a drying window.

## What the prompt asks for

- A bin card with grain moisture, target moisture, ambient temperature and relative humidity, and whether the fan is running.
- The equilibrium moisture for tonight's air beside the current moisture, so the player sees whether aeration helps or hurts.
- Fan control: start, stop and schedule, with hours and cost in view.
- A dryer batch with fuel, final moisture and heat-damage risk previewed before the batch.
- Heat-damage share and its price effect made visible before over-drying.
- A settlement ticket attributing moisture and heat dockage to delivered bushels and revenue.
- A seven-day aeration window with good/marginal/poor nights and the forecast's uncertainty.
- An alert when a humid night would add moisture, naming the next dry night.
- An honest split between an estimate and the settled ticket.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin moisture and temperature | partial | partial | partial | Lot passport at `storage-desk.tsx:82-141`; hints at 152-250 |
| Target moisture | no | partial | partial | No target line anywhere in the client; the dryer tool takes a target (`storage.ts:2377-2379`) |
| Ambient temperature and RH | no | partial | partial | Weather days carry `relativeHumidityPct` (`observation.ts:1118-1135`); the Storage desk never reads weather |
| Equilibrium beside current moisture | no | no | no | Engine publishes it (`drying.ts:1192-1210`; `storage.ts:1698-1740`); no client surface |
| Fan state and hours today | no | partial | no | `aerate` action inside `manage_storage` (`storage.ts:2380-2382`); no fan-state projection |
| Fan hours and cost preview | no | partial | no | `aerateStorage` settles cost (`storage.ts:1698-1740`); no preview card |
| Aeration window strip | no | no | no | Nothing in the client rates nights |
| Dryer batch preview (fuel, heat damage) | no | partial | no | `dry_batch` (`storage.ts:2377-2379`); only a generic `Dry grain` action exists (`action-catalog.ts:582-586`) |
| Settlement ticket attributing dockage | partial | partial | partial | Generic market/settlement desks; no moisture/heat attribution from the bin path |
| Humid-night warning + next dry night | no | no | no | No warning text in the client |
| Heating suggestion | partial | no | no | `bin-heating` suggestion (`suggestions.ts:195-220`) routes to `store-grain` (`suggestions.ts:27`), not aeration |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The bin card has no moisture dial, no target line and no equilibrium marker; it is a flat list of facts (`storage-desk.tsx:152-250`).
- Ambient humidity is in the weather projection (`observation.ts:1118-1135`) but is never shown next to a bin, so the player cannot judge tonight's air.
- The aeration equilibrium the engine computes is invisible, which is the core misconception the prompt wants to fix (`drying.ts:1192-1210`).
- Fan state, hours run today and fan cost are not projected, even though the engine charges them (`storage.ts:1698-1740`).
- There is no aeration window or week strip rating nights good, marginal or poor.
- The dryer is a generic schema form with no fuel, final-moisture or heat-damage preview (`action-catalog.ts:582-586`).
- The heating suggestion points at `store-grain` instead of aeration or inspection, teaching the wrong next step (`suggestions.ts:27,213-217`).
- Moisture estimates and settled values are not visually distinguished in storage; the `Estimate` vocabulary exists in previews but is not applied here.
- The forecast's uncertainty and the time it was made are not shown anywhere in storage.
- Glossary terms cover moisture and holding windows (`glossary.ts:85-90,394-407`) but not "equilibrium" or "aeration".

## Proposed UX

- **Bin card** for the selected lot: a horizontal moisture dial with the current value, a target line and a distinct equilibrium marker for tonight (`Tonight's air: equilibrium 13.8% - drying`), all labelled with `%` and an `Estimate` tag on the equilibrium. Under it: grain temperature, ambient temperature and RH, fan `Off / On 4h`, and hours run today.
- **Aeration window card** one layer down: a seven-night strip, each night an icon + word (`Good / Marginal / Poor`) with the drying potential in points of moisture and `forecast made 6h ago - may change`. Tonight is first and selected.
- **Fan control**: `Run fan` with an hours stepper (default 4 h) and `Cost ~$6.40 (estimate)`; `Stop` while running; `Schedule for tomorrow night` when tonight is poor. The confirm repeats hours and cost.
- **Dryer batch dialog**: current and target moisture, batch size against capacity, fuel per batch, `Final moisture 13.5% (estimate)`, and a heat-damage line `Expected heat damage 0.4% - docks grade` with its price effect as an estimate.
- **Settlement ticket** on sale: delivered bushels, moisture, heat damage, dockage and net, each line attributed to the lot that caused it.
- **Alert** when a humid night would wet the bin: `Humid night: the fan would add moisture. Next dry night is Thursday.` with a `Wait` verb that pre-fills the aeration schedule.
- Hierarchy: bins list -> selected bin card -> aeration window and dryer behind one disclosure each; never all three open at once.

Primary flow: Storage desk -> bin card reads 16.1% against target 14% -> equilibrium marker shows 13.4% tonight -> `Run fan 4h` -> cost preview -> confirm -> moisture moves to 15.4% -> journal line -> next morning the equilibrium is worse -> the window says wait -> Thursday the fan runs again.

## Data and server needs

- A per-lot aeration projection: equilibrium moisture for today's air, projected moisture after N hours, fan cost and the air source. The engine already computes these (`drying.ts:1192-1210`; `storage.ts:1698-1740`), and the storage-risk tool already reports equilibrium from today's weather (`observability.ts:244,269`).
- `TurnContext.weather.days` already carries `relativeHumidityPct` and `tMinC/tMaxC` (`observation.ts:1118-1135`); add a seven-night drying-potential rating computed by the engine, not the client ("the UI never computes its own forecast").
- Fan state and hours-run-today on the lot or structure projection, from persisted aeration metadata (`storage-logistics.ts:93-110`).
- Target moisture per lot or crop, and a probe timestamp; if either is unpublished, the card says so.
- Dryer preview: fuel, final moisture and heat-damage share from the drying helpers (`drying.ts`), plus the batch capacity check.
- Settlement attribution for moisture and heat dockage, so the ticket can name the bin path.
- An aeration action-catalog entry so Guided Farm can run the fan without opening the Manual tool browser (`action-catalog.ts:582-586` covers only dry-grain).

## Accessibility

- The moisture dial also reads as a number with units and a text status (`16.1% - above target`); the equilibrium marker has a text row, not only a tick.
- Good, marginal and poor nights are icon + word, never colour alone.
- Fuel, power and money use tabular figures; fan hours are plain integers.
- Reduced motion: the dial snaps to the new value with no needle sweep.
- Plain-language tooltips for "equilibrium", "aeration" and "dockage" on first use.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils, air can dry or wet grain, and heat dries fast but can damage.
- **Likely misconception:** "Running the fan always dries grain" - if the air is more humid than the grain, the fan wets it, and the equilibrium marker shows that directly.
- **First success:** comparing equilibrium with bin moisture and choosing a good night.
- **Teaching order:** moisture -> equilibrium -> fan window -> cost -> dryer -> heat damage -> settlement.
- **Safe practice:** practice mode with a small bin and a cheap fan run.

## Usability risks

- **The fan is run on a humid night** - prevention: the window rating and a warning before start; recovery: stop and show the moisture rise.
- **The moisture estimate is read as final** - prevention: label estimates and distinguish them from the settled ticket; recovery: the settlement reconciles.
- **Heat damage is discovered only at sale** - prevention: show the share in the dryer preview; recovery: stop the batch.
- **A forecast flips silently** - prevention: show the band and the time the forecast was made; recovery: the morning air reading is the settled input.

## Emotional experience and pacing

- **Before:** quiet responsibility for a full bin.
- **During:** a patient, weather-watching rhythm with small satisfying decisions.
- **After:** either the calm of a bin at target or the sting of a dockage.
- **Peak and ending:** the peak is a dry night that brings the bin to target; the ending is the settlement ticket. Remove the feeling that the fan is free.

## Juice and feedback moments

- **Fan starts on a good night** (level 2): the airflow indicator turns and the equilibrium marker glows; reduced motion: static indicator; sound: a soft fan hum, opt-in.
- **Moisture reaches target** (level 3, milestone): the dial settles on target with a check; reduced motion: final number; sound: one gentle chime, opt-in.
- **Settlement ticket** (level 2): each dockage line posts in turn and the net settles; reduced motion: all lines at once; sound: a ledger click, opt-in.

## Open questions

- Should equilibrium be shown as a number, a marker, or both?
- How much forecast uncertainty is useful before the window rating feels mushy?
- Is the dryer a per-bin tool or a shared machine in this game?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The bin card shows moisture, target, ambient temperature and humidity, and the equilibrium estimate.
- [ ] Aeration on a humid night is warned against, and the moisture effect is shown.
- [ ] The dryer previews fuel, final moisture and heat-damage risk.
- [ ] The settlement ticket attributes moisture and heat dockage.
- [ ] Forecast windows show uncertainty, and unpublished values show unavailable.

## Core dependencies (out of scope)

- Equilibrium moisture, aeration effect, drying fuel and heat damage are engine models (`drying.ts`); the UI displays them.
- Daily humidity and temperature come from engine weather; the UI never computes its own forecast.
- Settlement and dockage rules remain engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The bin card has no moisture dial, no target line and no equilibrium marker; it is a flat list of facts (`storage-desk.tsx:152-250`).
  - Ambient humidity is in the weather projection (`observation.ts:1118-1135`) but is never shown next to a bin, so the player cannot judge tonight's air.
  - The aeration equilibrium the engine computes is invisible, which is the core misconception the prompt wants to fix (`drying.ts:1192-1210`).
  - Fan state, hours run today and fan cost are not projected, even though the engine charges them (`storage.ts:1698-1740`).
  - There is no aeration window or week strip rating nights good, marginal or poor.
  - The dryer is a generic schema form with no fuel, final-moisture or heat-damage preview (`action-catalog.ts:582-586`).
  - The heating suggestion points at `store-grain` instead of aeration or inspection, teaching the wrong next step (`suggestions.ts:27,213-217`).
  - Moisture estimates and settled values are not visually distinguished in storage; the `Estimate` vocabulary exists in previews but is not applied here.
  - The forecast's uncertainty and the time it was made are not shown anywhere in storage.
  - Glossary terms cover moisture and holding windows (`glossary.ts:85-90,394-407`) but not "equilibrium" or "aeration".
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
