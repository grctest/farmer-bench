# Grain dryer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-35-grain-dryer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has a full dryer authority (capacity-limited batch plans, metered fuel, heat-damage share, a persisted batch queue and a Night controller), but the dashboard shows the dryer as a passive label/value card with a stale "batch queue is not persisted" note and offers drying through a generic `manage_storage` form with no planner, no moisture gauge, no temperature risk readout and no commercial comparison.

## What the prompt asks for

- Make batch planning tangible: wet bushels, points to remove, hours, fuel, cost.
- Teach provisional versus calibrated fuel rate and why it matters.
- Show heat damage and safe-moisture targets before a batch starts.
- Let the player compare home drying with the elevator drying fee.
- Keep wet holding clocks and mycotoxin risk in view.
- Support the dryer's life: acquire, run, wear, repair, automate, dispose.
- Guided Farm: dryer card in Holdings, a "Dry grain" chore, a harvest unload prompt, Inbox batch report, journal and a wet-holding suggestion.
- Manual: drying tools, dryer detail, automation purchase, repair, sale.
- AI cockpit: trace of the batch plan, fuel, temperature, damage and destination.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dryer asset with capacity, fuel rate, condition | yes | yes | no | `equipment-desk.tsx:2681-2727`; `DryerAssetView` `protocol.ts:2945-2955` |
| Calibrated/provisional fuel-rate badge | no | no | no | only the raw `fuelLitresPerBu` is shown (`equipment-desk.tsx:2695-2698`); no band or badge |
| Current batch and progress | no | no | no | the queue is persisted (`state/types.ts:482-486`; `drying.ts:64-78`) and written by `dry_batch` (`storage.ts:1437,1660`) and the Night controller (`automation-effects.ts:776`), but the card says "Batch queue is not persisted yet" (`equipment-desk.tsx:2723-2725`; `observation.ts:3279`) |
| Batch planner preview: hours, fuel, cost, damage | partial | partial | no | `planDryerBatch` computes `acceptedBu`, `overflowBu`, `dryingHours`, `fuelLitres`, `heatDamageShare`, `maxDryingAirTempC` (`drying.ts:1076-1093,1105-1180`); the dialog shows only a generic dry-run diff (`action-dialog.tsx:421-510`) |
| Temperature control with a damage marker | no | no | no | drying air temperature is engine-owned (`storage.ts:1217-1223,1246-1248`; `infrastructure.ts:113-125`); caller `dryingTempC` is disclosed as ignored |
| Destination bin picker with capacity/moisture check | partial | partial | no | `structureId` is a generic field; the engine refuses `UNSAFE_STORAGE` with accepted/available bushels (`storage.ts:1264-1300`) |
| Home versus commercial drying comparison | partial | partial | no | the elevator docking appears only at sale (`markets-tool-sell-spot.ts:484-570`; `logistics.ts:1657-1690`; `haul-plan.ts:64-72`) |
| Wet holding clock | partial | partial | no | `wetHoldingHours`/limit in `StorageLotView` (`protocol.ts:1491-1492`); glossary `glossary.ts:584`; no dryer prompt |
| Mycotoxin risk | partial | partial | no | `mycotoxinRiskIndex` (`protocol.ts:1493`); not on the dryer card |
| Refuel, repair and dispose the dryer | partial | partial | no | `refuel_dryer` (`storage.ts:627-699`; `action-fields.ts:192`); repair through the structure; resale value published (`protocol.ts:2954`) but unrendered |
| Dryer controller automation | partial | partial | no | `autoGrainDrying` (`automation-effects.ts:587-780`) with honest idle notes (`automation-effects.ts:600-620`) |
| Receipt after a batch | partial | partial | no | the shared action receipt (`action-dialog.tsx:883-930`) shows the raw tool result, no moisture before/after block |
| AI replay of a batch decision and cost | no | no | partial | the domain trace lists `manage_storage` calls only (`decision-trace.ts:82`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list, log or engine text; no = absent.

## Gaps

- **The dryer card is a spec sheet, not a machine.** It prints a raw asset id, five numbers and an out-of-service line (`equipment-desk.tsx:2686-2722`); `airTemperatureC` and `fullResaleValueCents` are published (`protocol.ts:2952-2954`) and never rendered.
- **A false statement about persistence.** Both the desk and the server observation say the batch queue is not persisted (`equipment-desk.tsx:2723-2725`; `observation.ts:3279`), while `dryingBatches` is a bounded persisted queue of 24 records (`state/types.ts:482-486`; `drying.ts:86-90`).
- **No planner.** The engine can price a batch exactly, but the player sees only target moisture and a lot field (`action-fields.ts:724-740`); points removed, hours, fuel, cost, overflow and heat share are hidden until after commit.
- **No temperature agency.** The prompt asks for a slider with a damage marker, but the engine derives air temperature from the dryer and ignores the caller (`storage.ts:1217-1223`). The UI must either expose a real dryer setting or show the threshold read-only and say who controls it.
- **The commercial comparison arrives too late.** The elevator fee is priced inside the sale ticket, after drying and hauling are already sunk; nothing compares fees before a batch starts.
- **Wet holding is not a suggestion.** `suggestions.ts:201-232` only reacts to `holdingWindowExceeded` and `siloHeatingRisk`; `wetHoldingHours` can run while no prompt appears.
- **Mycotoxin risk is invisible where the decision is made.** It lives on the lot view (`protocol.ts:1493`) but not on the dryer card or the dry dialog.
- **No batch receipt.** The generic receipt shows a tool result blob; there is no "18.2% -> 13%, 144 gal, grade X, damage 0, $Y vs elevator $Z" block.
- **Dryer error codes have no plain copy.** `DRYER_BROKEN`, `ALREADY_DRY` and `UNSAFE_STORAGE` are absent from `language.ts` and fall through to the humanised fallback (`language.ts:390-391`).
- The structure picker labels destinations `Structure ${id}` (`entity-options.ts:379-388`), so a bin is chosen by opaque id.

## Proposed UX

- **Dryer card** in Holdings and the Equipment desk: name, capacity bu/h, fuel rate with a `provisional` or `calibrated 0.018-0.022` badge, air temperature, condition, fuel on hand, controller state and the current batch line (`1,200 bu · 18.2% -> 13% · 2.4 h left · 144 gal`). No raw asset id in the title.
- **Batch planner dialog** opened from "Dry stored grain": lot picker showing wet bushels and moisture, target-moisture stepper bounded to the crop safe band and defaulted to it, points removed, estimated hours, fuel, cost, a heat-risk meter that names the current air temperature and the crop ceiling, and a destination picker with free bushels plus a moisture check. A Start button disabled with each unmet reason named.
- **Comparison strip** inside the planner: "Home: 2.4 h, 144 gal, $X" beside "Elevator: drying fee $Y at Z% moisture" with the assumptions (gate, rate, shrink) shown and a note that this is cost, not revenue.
- **Batch monitor:** while a batch runs, a moisture gauge with text, fuel remaining, hours left, temperature, damage so far and a Stop button that says "Stopped lots are not dry".
- **Receipt:** moisture before/after, bushels, fuel used, grade, heat damage, cost and the commercial comparison, with "Dry another lot" and "Store".
- **Wet-holding chip** on the dryer card and the lot row: "Held 3 days - spoilage risk rising" with a Dry shortcut.
- **Refuel and repair** as first-class buttons on the dryer card; refuel quotes litres and dollars; repair goes through the construct work order.
- **Mode labels:** guided drying `Guided Farm · Human`, controller-run drying `Hybrid`, the replay `AI`.

## Data and server needs

- Extend `DryerAssetView` (`protocol.ts:2945-2955`) with the queued batches from `dryingBatches` (`drying.ts:96-107`) and with `airTemperatureC`, `fullResaleValueCents`, `maxDryingAirTempC` and the damage threshold the engine actually applies.
- Return the `DryerBatchPlan` fields (`requestedBu`, `acceptedBu`, `overflowBu`, `dryingHours`, `fuelLitres`, `heatDamageShare`, `maxDryingAirTempC`) in a `store`/`dry_batch` preview response (`drying.ts:1076-1093`).
- Expose the elevator drying fee estimate from the handling profile before a sale (`logistics.ts:473-507`; `markets-tool-sell-spot.ts:484-570`).
- Surface `wetHoldingHours`, `wetHoldingLimitHours` and `mycotoxinRiskIndex` on the dryer card (`protocol.ts:1491-1493`), and add a wet-holding suggestion (`suggestions.ts:201-232`).
- Remove the stale non-persistence comments and copy (`equipment-desk.tsx:2723-2725`; `observation.ts:3279`).
- Map `DRYER_BROKEN`, `ALREADY_DRY`, `UNSAFE_STORAGE` and `NON_GRAIN_LOT` to plain sentences in `language.ts` (`storage.ts:1172-1245`).

## Accessibility

- Keyboard: lot picker, target-moisture stepper, destination picker and Start/Stop are native controls with a visible focus ring.
- Moisture and temperature are text values beside every gauge; the heat meter says "damage begins at N °C" in words.
- Units: bu, %, °C, h, gal/L, $, kept in the line.
- Damage risk uses text plus colour, never colour alone.
- Reduced motion: gauges step in discrete values instead of animating.
- Screen readers hear the batch progress from a polite live region ("Drying 60%, 14.9% moisture, 90 gal left").
- At 360 px the planner fields, the risk meter and the comparison bars stack with no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows wet grain spoils and that drying removes moisture points per bushel.
- **Likely misconception:** a bigger temperature dries faster for free. Heat above the crop ceiling cracks grain; the planner must put the risk meter beside the temperature readout.
- **First success:** plan one 1,200 bu batch from 6 points, compare the home cost with the elevator fee, run it and store it safely.
- **Teaching order:** wet bushels and points -> fuel and cost -> temperature and damage -> destination and storage -> the commercial comparison.
- **Safe practice:** a small starter batch with a forgiving target lets the first run finish even at a clumsy setting.

## Usability risks

- **Treating the provisional fuel rate as exact** - prevention: the `provisional` badge sits beside the rate and the calibrated band is shown; recovery: the batch receipt shows actual fuel and an out-of-band label.
- **Setting a hot batch** - prevention: the risk meter names the temperature and the ceiling; recovery: lower the dryer setting (or wait for a cooler day) and restart, while the lot keeps the damage already applied.
- **Storing into a full or unsuitable bin** - prevention: the destination picker checks capacity and moisture and explains `UNSAFE_STORAGE`; recovery: pick another bin or sell, with the batch paused rather than lost.
- **Reading a stopped batch as dry** - prevention: a stopped batch shows an honest partial state; recovery: the moisture gauge and "not claimed dry" note stay on the lot.
- **A disabled Start with no reason** - prevention: each unmet precondition (no fuel, full destination, broken dryer) is named above the button with a shortcut.
- **Trust risk: the home-vs-commercial bars read as profit** - prevention: both sides list their assumptions and the comparison is labelled cost-only; recovery: the receipt shows actual cost beside the estimate.

## Emotional experience and pacing

- **Before:** urgency from the wet holding clock plus curiosity about the cost comparison.
- **During:** watchfulness as moisture falls and fuel burns, with a jolt at an overheat warning.
- **After:** relief at a safe lot; a clear ledger line whether it beat the elevator or not.
- **Peak and ending:** the moisture gauge crossing into the safe band is the peak; the cost-versus-commercial line is the ending. Remove the feeling of drying blind.

## Juice and feedback moments

- **Batch start** (level 2): the flame and fan indicators light and the moisture gauge begins to fall; reduced motion: gauge steps in discrete values; sound: burner hum, opt-in.
- **Heat-damage warning** (level 1): the risk meter turns amber with a one-line reason; reduced motion: same; sound: none.
- **Batch complete** (level 3): moisture settles to the final number and the fuel ledger line slides in; reduced motion: final values with a highlight; sound: the cooling fan winding down, opt-in.
- **Commercial comparison** (level 1): two cost bars with the assumptions listed; reduced motion: same; sound: none.

## Open questions

- Which number should a student trust first, the hourly capacity or the fuel per point, and how is the other explained?
- Is the heat-damage threshold legible as a read-only marker, or does it need a named "why" card?
- Does comparing with the commercial fee change the decision, or is wet holding the only pressure a student feels?

## Acceptance criteria

- [ ] A student can plan, run and store a batch without JSON.
- [ ] Provisional versus calibrated fuel rates are clearly distinguished.
- [ ] The planner shows hours, fuel and cost before starting.
- [ ] Heat-damage risk is visible before and after a batch, in words beside the temperature.
- [ ] Commercial drying is a real comparison with its assumptions shown.
- [ ] Wet holding and mycotoxin risk are visible where the batch decision is made.
- [ ] Out-of-fuel and overheat states are recoverable and honest.
- [ ] The fuel ledger line matches the batch receipt.
- [ ] Repair and disposal are reachable and settle once.
- [ ] The batch queue renders from persisted state, and the stale non-persistence copy is gone.
- [ ] A stopped batch never marks the lot as dry.
- [ ] A test asserts the planner's `acceptedBu` equals the amount actually dried.

## Core dependencies (out of scope)

- Drying math, equilibrium moisture and heat-damage thresholds live in the engine; the UI shows the threshold the engine applies.
- Dryer wear and breakdown on the Night tick are engine rules; the UI can only display the faults produced.
- A player-facing drying-temperature control is a core dryer-state capability; today the air temperature is engine-owned.
- The automation purchase schema may not carry dryer-specific targeting.
- Dry-matter conservation and shrink rules are engine-side.
