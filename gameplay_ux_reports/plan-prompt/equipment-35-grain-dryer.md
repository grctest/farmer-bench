# Grain dryer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-35-grain-dryer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the dryer asset is projected and drying/refuelling tools exist, but there is no batch planner, moisture gauge, heat-damage meter, commercial comparison or wet-holding clock surface; the panel's own note, "Batch queue is not persisted yet", is the entire batch UX.

## What the prompt asks for

- Batch planning made tangible: wet bushels, points to remove, hours, fuel and cost.
- Teach the provisional versus calibrated fuel rate and why the difference matters.
- Make heat damage and safe-moisture targets visible before a batch starts.
- Let the player compare home drying with the commercial drying fee.
- Keep wet-holding clocks and mycotoxin risk in view.
- Support the dryer's life: acquire, run, wear, repair, automate, dispose.
- Guided Farm: Dryer card in Holdings, "Dry grain" chore, harvest unload prompt "Too wet - dry?", inbox batch report, journal, and the suggestion "Holding clock is running - start a batch".
- Manual: drying tools (plan, start, stop), dryer detail, automation purchase, repair and sale.
- AI cockpit: a trace of the batch plan, fuel, temperature, damage and destination.
- Before/during/after feedback, warnings for no fuel, overheat, full bin and broken burner, and an honest calibration label.
- Accessibility: keyboard planner and temperature control, text values beside gauges, units bu/%/°C/h/gal/L/$, damage as text plus colour, reduced motion, screen-reader batch progress.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dryer card: capacity, fuel rate, calibrated/provisional badge, condition, controller, batch | partial | partial | no | Asset panel shows throughput, fuel rate, condition, fuel available and out-of-service (`equipment-desk.tsx:1439-1485`); no badge, controller status or batch |
| Batch planner: wet bu, moisture, target, points, hours, fuel, cost, damage risk | no | partial | no | The `dry-grain` chore asks only for a lot and target moisture (`action-catalog.ts:582-587`) and opens a generic number form (`action-dialog.tsx:501-535`); planning happens server-side (`storage.ts:1217-1250`, `drying.ts:1097`) |
| Temperature control with safe zone and damage threshold | no | no | no | The dryer's air temperature is persisted; a caller `dryingTempC` is explicitly ignored (`storage.ts:1217-1224`) and no screen shows the threshold |
| Destination picker with bin capacity and a blocked reason | partial | partial | no | Structure capacity appears on the storage desk (`storage-desk.tsx:319-361`); the drying form has no destination check |
| Batch card: moisture gauge, fuel left, hours, temperature, damage, stop | no | partial | no | `dry_batch` returns data, but no batch component exists and the batch queue is not persisted (`observation.ts:746-766`) |
| Commercial comparison panel with assumptions | no | no | no | Commercial fee is computed (`drying.ts:2014`, `infrastructure-assets.ts:2601-2626`) with no surface |
| Wet holding and mycotoxin visible | partial | partial | no | Risk table shows wet-holding hours and mycotoxin index (`storage-desk.tsx:376-447`); no countdown or dryer shortcut |
| Out-of-fuel and overheat states recoverable and honest | partial | partial | no | Engine codes plus `refuel_dryer` (`storage.ts:1366,1500,2389`); no state card |
| Journal batch summary and fuel ledger line | no | no | no | Generic journal; `language.ts:21-45` has no drying codes |
| Repair, service and disposal reachable, settle once | partial | partial | no | `repair_infrastructure_asset`, dryer service (`infrastructure-assets.ts:2638-2687`), generic sale tools |
| AI cockpit replay of the batch decision and cost | no | no | no | Decision trace groups tool calls by round only (`decision-trace.ts:166-243`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The dryer is a label/value list, not a workspace. The panel even states the batch queue is not persisted (`equipment-desk.tsx:1483`), so there is nothing to watch, pause or stop.
- Provisional and calibrated rates are indistinguishable. The view carries `fuelLitresPerBu` (`protocol.ts:1000-1010`), but not the calibrated band or a badge; the provisional rate is a constant (`storage.ts:557`, `infrastructure-assets.ts:2492-2494`).
- No planner preview. The engine plans capacity, fuel, heat damage and overflow (`infrastructure-assets.ts:2523-2627`), but the action preview names none of those numbers, so the decision is made blind.
- Heat damage has no face. The batch applies heat damage from the persisted air temperature (`storage.ts:1248-1263`), and the player cannot set that temperature; the UI must show the dryer's value and the damage risk instead of offering a fake slider.
- Wet holding is a raw row in a table (`storage-desk.tsx:424-441`), not an urgency with a countdown and a "start a batch" shortcut.
- No destination check: a full or wet bin is only discovered when the tool rejects the move.
- No commercial comparison even though the fee band and overflow pricing exist (`infrastructure-assets.ts:2500-2526`).
- No batch result card: final moisture, grade, fuel cost and "safe for storage" are returned but land in the inbox as prose.
- Fuel reserve is shown only as a generic power-panel estimate (`power-panel.tsx:183-189`), not as the dryer's own fuel line.
- The dryer's condition and out-of-service state have no repair/service action attached on the same panel.

## Proposed UX

- **Dryer card** in the Storage and Equipment desks: throughput, fuel rate with a `provisional` badge and the calibrated band on hover/focus, condition, service state, current batch or "idle", and a primary `Plan a batch` button.
- **Batch planner dialog** as a small calculator: lot picker (wet lots first, with moisture), target moisture, points removed, then a preview block of hours, fuel, cost, heat-damage risk and destination. The numbers come from the server dry run, never re-derived in the client.
- **Heat-damage meter** tied to the persisted air temperature: a text scale (`none / cracking risk / damage likely`) with the threshold marker, and a plain sentence "The dryer runs at 60 °C; damage begins above the marked line" when the threshold is crossed.
- **Destination picker**: bin list with free bushels, moisture compatibility and a "bin entry blocked" reason before the batch starts.
- **Batch card** while running: moisture gauge with the safe band, fuel remaining, hours left, temperature, damage so far and a `Stop` button that keeps an honest partial state.
- **Comparison panel** behind a `Compare with the elevator` toggle: two labelled bars (home cost vs commercial fee) with the assumptions listed beneath (bushels, points, fee per bu per point).
- **Wet-holding strip**: "Held 3 days - spoilage risk rising" with the clock and a `Start a batch` shortcut.
- **Primary flow:** harvest a wet lot -> unload prompt -> planner preview -> compare -> destination -> start -> watch the gauge -> batch complete -> store or sell -> read the fuel line in the journal.
- **Mode labels:** a batch run from Guided Farm reads `Guided Farm · Human`; a controller-run batch reads `Hybrid`; the cockpit replay reads `AI`.

## Data and server needs

- Extend `DryerAssetView` (`protocol.ts:1000-1010`) with the calibrated fuel band, controller status, current batch (if any), commercial fee estimate and the wet-holding clock inputs.
- Add named preview details to `dry_batch` (`storage.ts:1143-1500`): points removed, hours, fuel litres, cost, heat-damage share, commercial fee and destination capacity.
- Keep the temperature non-editable in the form and echo `ignoredArgs` as a plain sentence when a caller tries to set it; the persisted `airTemperatureC` is the only truth.
- Do not fabricate a batch queue: either persist and project it, or present each dry call as a one-shot batch with a result card.
- Project the fuel ledger line and the bin destination in the result so the journal can show "Fuel -144 gal, $X".
- Surface the wet-holding limit and the mycotoxin index with their thresholds (`storage-desk.tsx:376-447` already receives them).
- No new route: the session context and `manage_storage`/`refuel` tools carry the data.

## Accessibility

- Keyboard: all planner fields, the comparison toggle, destination list and `Start`/`Stop` are in one tab order; the moisture gauge has a text value and an aria-valuenow.
- Units are always explicit (bu, %, °C, h, gal/L, $) and tabular.
- Damage risk is a word plus a colour plus a marker, never colour alone.
- Reduced motion: the moisture gauge steps in discrete values instead of animating.
- A polite live region announces "Batch complete - 14.8% moisture, 2.1 h, 132 gal" without stealing focus.
- The comparison bars have a text table fallback.

## Player mental model and learnability

- **Prerequisites:** the student knows wet grain spoils and that drying removes moisture points per bushel.
- **Likely misconception:** a hotter dryer dries faster for free. Heat above the damage threshold cracks grain; the planner must show the risk meter beside the actual temperature.
- **First success:** plan a 1,200 bu batch removing 6 points, compare the home cost with the commercial fee, run it and store it safely.
- **Teaching order:** wet bushels and points -> fuel and cost estimate -> temperature and damage -> destination and storage -> the commercial comparison.
- **Safe practice:** a small starter batch with a forgiving target moisture lets the first run finish even at a clumsy temperature.

## Usability risks

- **Treating the provisional fuel rate as exact** - prevention: the `provisional` badge sits beside the rate and the calibrated band; recovery: the batch report shows actual fuel and an out-of-band label.
- **Assuming the form sets the temperature** - prevention: the temperature is read-only with "set by the dryer, not this form"; recovery: the damage meter explains the current value and links to service.
- **Storing into a full or unsuitable bin** - prevention: the destination picker checks capacity and moisture and gives a blocked reason; recovery: pick another bin or sell, with the batch paused rather than lost.
- **Reading a stopped batch as dry** - prevention: a stopped batch shows an honest partial state; recovery: the moisture gauge and a "not claimed dry" note stay on the lot.

## Emotional experience and pacing

- **Before:** urgency from the wet-holding clock plus curiosity about the cost comparison.
- **During:** watchfulness as moisture falls and fuel burns, with a jolt at an overheat warning.
- **After:** relief at a safe lot and a clear ledger line whether or not it beat the elevator.
- **Peak and ending:** the moisture gauge crossing into the safe band is the peak; the cost-versus-commercial line is the ending. Remove the feeling of burning fuel with nothing to show.

## Juice and feedback moments

- **Batch start** (level 2): flame and fan indicators light and the moisture gauge starts to fall; reduced motion: gauge steps in discrete values; sound: burner hum, opt-in.
- **Heat-damage warning** (level 1, decision surface): the risk meter turns text-amber with a one-line reason; reduced motion: same; sound: none.
- **Batch complete** (level 3, milestone): moisture settles on the final number and the fuel ledger line slides in; reduced motion: final values with a highlight; sound: cooling fan winding down, opt-in.
- **Commercial comparison** (level 1): two bars with the assumptions listed; reduced motion: same; sound: none.

## Open questions

- Which number should a student trust first, hourly capacity or fuel per point, and how is the other explained?
- Is the heat-damage threshold legible as a meter marker, or does it need a named "why" card?
- Does the commercial comparison change the decision, or is wet holding the only pressure a student feels?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can plan, run and store a batch without JSON.
- [ ] Provisional versus calibrated fuel rates are clearly distinguished.
- [ ] The planner shows hours, fuel and cost before starting.
- [ ] Heat-damage risk is visible before and after a batch, tied to the real temperature.
- [ ] Commercial drying is a real comparison.
- [ ] Wet holding and mycotoxin risk are visible.
- [ ] Out-of-fuel and overheat states are recoverable and honest.
- [ ] The fuel ledger line matches the batch report.
- [ ] Repair and disposal are reachable and settle once.

## Core dependencies (out of scope)

- Drying math, equilibrium moisture and heat-damage thresholds live in the engine; the UI must show the threshold the engine applies.
- The drying air temperature is dryer state, not a caller input today; a player-set temperature would be an engine change.
- The batch queue is not persisted; a live batch card depends on that state existing.
- Dryer wear and breakdown may not run on the Night tick; the UI can only display faults the engine produces.
- The automation purchase schema may not carry dryer-specific targeting; that is a core schema dependency.
- Dry-matter conservation and shrink rules are engine-side.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - calibration state
- **Still open** (this report's own Gaps):
  - The dryer is a label/value list, not a workspace. The panel even states the batch queue is not persisted (`equipment-desk.tsx:1483`), so there is nothing to watch, pause or stop. - still open
  - Provisional and calibrated rates are indistinguishable. The view carries `fuelLitresPerBu` (`protocol.ts:1000-1010`), but not the calibrated band or a badge; the provisional rate is a constant (`storage.ts:557`, `infrastructure-assets.ts:2492-2494`). - still open
  - No planner preview. The engine plans capacity, fuel, heat damage and overflow (`infrastructure-assets.ts:2523-2627`), but the action preview names none of those numbers, so the decision is made blind. - still open
  - Heat damage has no face. The batch applies heat damage from the persisted air temperature (`storage.ts:1248-1263`), and the player cannot set that temperature; the UI must show the dryer's value and the damage risk instead of offering a fake slider. - still open
  - Wet holding is a raw row in a table (`storage-desk.tsx:424-441`), not an urgency with a countdown and a "start a batch" shortcut. - still open
  - No destination check: a full or wet bin is only discovered when the tool rejects the move. - still open
  - No commercial comparison even though the fee band and overflow pricing exist (`infrastructure-assets.ts:2500-2526`). - still open
  - No batch result card: final moisture, grade, fuel cost and "safe for storage" are returned but land in the inbox as prose. - still open
  - Fuel reserve is shown only as a generic power-panel estimate (`power-panel.tsx:183-189`), not as the dryer's own fuel line. - still open
  - The dryer's condition and out-of-service state have no repair/service action attached on the same panel. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
