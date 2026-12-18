# Grain dryer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-35-grain-dryer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard can start a drying batch through a curated "Dry stored grain" action (`action-catalog.ts:833-840`), offers human-labelled storage actions including "Estimate drying and storage", "Dry a batch" and "Refuel the dryer" (`action-fields.ts:185-198`), and shows the wet-lot risks, crop drying gates and moisture bands that make drying necessary (`lot-quality.ts:807-839`, `crop-plan.ts:662-758`). Drying shows up as a labelled settlement line (`settlement-preview.ts:93`) and dryer faults have plain-language copy (`language.ts:553`). But there is no batch planner: no wet bushels × points × hours × fuel × cost preview, no provisional-versus-calibrated fuel-rate badge, no temperature slider with a "damage begins" marker, no commercial-drying comparison, and no batch card with a live moisture gauge. The AI trace has no drying domain.

## What the prompt asks for

- Make batch planning tangible: wet bushels, points to remove, hours, fuel, cost.
- Teach provisional versus calibrated fuel rate and why the difference matters.
- Make heat damage and safe-moisture targets visible before a batch starts.
- Let the player compare home drying with the commercial drying fee.
- Keep wet holding clocks and mycotoxin risk in view.
- Support acquire, run, wear, repair, automate and dispose.
- Guided Farm: Dryer card in Holdings, "Dry grain" chore, "Too wet — dry?" unload prompt, Inbox batch report, journal, holding-clock suggestion.
- Manual: plan batch, start, stop, dryer detail, automation purchase, repair, sale.
- AI cockpit: trace the batch plan, fuel, temperature, damage and destination.
- Bounded target moisture defaulting to the safe band; lot/bin/dryer picked by name; an in-dialog receipt and the deal visible before commitment.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Curated drying entry point | partial | partial | no | "Dry stored grain" → `manage_storage` with `action: dry_batch` (`action-catalog.ts:833-840`) |
| Human-labelled drying/estimate/refuel actions | partial | partial | no | `storageAction` enum labels (`action-fields.ts:185-198`) |
| Wet holding hours and limit | partial | partial | no | `wetHoldingHours` / `wetHoldingLimitHours` typed and shown as `h wet` (`protocol.ts:1569-1570`, `market-depth.tsx:175-177`) |
| Mycotoxin risk readout | partial | partial | no | `mycotoxinRiskIndex` on lot and labelled risk line (`protocol.ts:1571`, `lot-quality.ts:151-156`) |
| Crop drying gate and safe/market bands | yes | yes | no | `dryingGatePct` handling bands and "dry before storage" guidance (`crop-plan.ts:662-758`, `:885-908`) |
| Drying guidance by lot class (grain vs roots) | yes | yes | no | `storageGuidance` drying text (`lot-quality.ts:807-839`, `:874-877`) |
| Drying cost on a settlement ticket | partial | partial | no | `dryingCostCents` → "Drying" labelled line (`settlement-preview.ts:93`) |
| Dryer fault / repair copy | partial | partial | no | "The grain dryer is broken. Repair it or the wet lot will spoil." (`language.ts:553`); equipment repair section (`equipment-desk.tsx:1610-1656`) |
| Batch planner with hours, fuel, cost | no | partial | no | No planner symbol; generic `NumberControl` only (`action-inputs.tsx:695-808`) |
| Provisional vs calibrated fuel-rate badge | no | no | no | No fuel-rate badge in the frontend; calibration board is about due dates (`machine-dossier.ts:783-832`) |
| Temperature slider with damage threshold | no | no | no | No temperature control for drying in the tree |
| Home vs commercial drying comparison | no | no | no | Elevator comparison exists for sales, not drying (`haul-plan.ts:135` says matrix tool is not projected) |
| Live batch card / moisture gauge | no | no | no | No batch card symbol; moisture appears only as a lot readout |
| Wet holding "dry?" unload prompt and suggestion | partial | partial | no | Alerts with enabling tools (`protocol.ts:1594-1599`), `SuggestionsPanel` pattern (`suggestions-panel.tsx:13-79`) |
| AI replay of the batch decision | no | no | partial | No drying domain in `domainOfTool` (`decision-trace.ts:94-103`) |
| In-dialog receipt | partial | partial | no | Generic `ToolReceipt` stays open (`action-dialog.tsx:1043-1134`) |

## Gaps

- **No planner, no calculator.** `ActionDialog` shows a Details → Review wizard with a dry-run that reports changed sections and a state digest (`action-dialog.tsx:471-549`). Nothing in the tree derives points removed, hours, fuel or cost from wet bushels and target moisture, so the prompt's central teaching beat ("about 2.4 h, 144 gal, $X") has no surface.
- **The fuel rate is invisible.** There is no "provisional" badge and no calibrated 0.018-0.022 band. `calibrationBoard` tracks calibration *due dates* (`machine-dossier.ts:783-832`), which is a different concept and would be misleading if presented as a fuel-rate band.
- **No temperature/damage control.** No slider marks a damage threshold; the only damage-related copy is engine error text (`language.ts:553` for a broken dryer, `:401` for an already-dry lot). A player can confirm a batch without seeing heat risk.
- **No commercial comparison.** `get_elevator_matrix` is explicitly described as "not projected into the turn context" (`haul-plan.ts:135`), so the "beat the elevator" lesson cannot be shown from current data.
- **No batch state.** There is no batch card with moisture gauge, fuel remaining, hours left, temperature and damage so far; a stopped batch cannot visibly show an honest partial state.
- **Automation status is not surfaced.** The equipment desk's automation section (`equipment-desk.tsx:2254`) is generic; there is no dryer-controller status or last action.
- **Raw ids and tool names.** Lot/bin ids appear in `font-mono` (`market-depth.tsx:213`, `storage-desk.tsx:527`), enabling-tool rows print raw names (`storage-desk.tsx:443`) and the journal shows `entry.tool` raw (`journal-panel.tsx:533`).
- **No AI drying domain.** Drying tools fall through to `other` or generic market prefixes in `domainOfTool` (`decision-trace.ts:94-103`).

## Proposed UX

- **Dryer card (extend Equipment desk, no new desk):** capacity `500 bu/h` with a provisional/calibrated badge, fuel rate `0.02 gal/bu/point (provisional)` with the calibrated band, condition, controller status and current batch. Reuse the machine detail sections already present (`equipment-desk.tsx:1399-1656`).
- **Batch planner (reuse `ActionDialog`):** a lot picker showing wet bushels and moisture, a target-moisture stepper bounded to the crop's safe band (default to the safe-storage value), and a temperature slider with the "damage begins" marker drawn on the track. Points removed, estimated hours, estimated fuel and estimated cost update with units (`bu`, `%`, `h`, `gal/L`, `$`) through `NumberControl`'s live typed-field/slider sync (`action-inputs.tsx:695-808`). Show the heat-damage risk in words beside the slider before `Start`.
- **Destination picker:** bin by name with free capacity and a moisture check; blocked bins stay listed with a "bin entry blocked" reason, following `SaleGateBanner`'s status-word pattern (`sale-gate-banner.tsx:23-38`).
- **Comparison panel:** two labelled bars, "Dry at home" and "Elevator fee", each listing its assumptions, with a note that this is cost-only, not revenue. Show "not published" if the engine does not project the elevator matrix (`haul-plan.ts:135`).
- **Batch card:** moisture gauge, fuel remaining, hours left, temperature, damage so far and `Stop`. A stopped batch keeps an honest partial state and the lot is not marked dry.
- **Receipt:** after settling, the dialog stays open with lot, bushels, moisture before/after, fuel used, grade, damage, cost and the commercial comparison, with `Dry another lot` and `Store` (`action-dialog.tsx:1043-1134`). The drying cost line already has a settlement label (`settlement-preview.ts:93`).
- **Modes:** Guided Farm gets the planner and a level-3 completion celebration; Manual gets a dense, quiet form with the same numbers; AI cockpit gets a batch timeline with `AI`/`Human` labels (`PlayScreen.tsx:485`).
- **Never:** a typed lot/bin id, a bare `Confirm`, or a fuel rate presented as exact when the engine marks it provisional.

## Data and server needs

- Publish a dryer slice with capacity, fuel rate, its basis (`provisional` vs `calibrated`), calibrated band, condition, controller status and current batch. The equipment desk already consumes machine facts (`equipment-desk.tsx:582-666`), so extend that view.
- Add a dry-run planner endpoint returning points removed, hours, fuel, cost, damage risk at the chosen temperature and the destination check. The current preview only yields changed sections and a state digest (`action-dialog.tsx:530-549`).
- Publish the commercial drying fee as a structured value for the comparison; today the elevator matrix is explicitly not projected (`haul-plan.ts:135`).
- Publish batch progress (moisture, fuel, hours, temperature, damage) and a structured stopped/partial state so the lot is not silently marked dry.
- Surface dryer faults and repair state through the existing machine detail (`equipment-desk.tsx:1610-1656`, `language.ts:553`).
- Add a `drying` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed batch decision to the run report.
- Privacy: game entities only; the turn context is bounded to 40 rows / 64 keys (`observation.ts:301-303`).

## Accessibility

- Keyboard: planner fields, temperature slider, destination picker, start/stop and the receipt are reachable in order; focus returns to the dryer card on close.
- Moisture and temperature have text values alongside gauges; damage risk uses text + colour, never colour alone (`sale-gate-banner.tsx:23-38`).
- Units shown: `bu`, `%`, `°C`, `h`, `gal/L`, `$`. Numbers tabular and right-aligned (`shop-dialog.tsx:455-479` is the house table style).
- Reduced motion on gauges and count-ups; count-ups end on the settled value and can be skipped. Sound opt-in.
- 360 px: planner fields, slider and comparison bars stack with no horizontal overflow; moisture gauge keeps a text value; slider thumbs and start/stop are 44 px (`action-inputs.tsx:737-740`).
- Axe serious/critical clean with the planner open; accessible names match visible content ("Moisture 18.2%, target 13%", "Fuel 144 gal"), not raw keys.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils and drying removes moisture points per bushel.
- **Likely misconception:** a hotter dryer dries faster for free. Heat above the damage threshold cracks grain; the planner must show the risk meter beside the slider before `Start` (`crop-plan.ts:885-908` already warns about drying gates).
- **First success:** plan one 1,200 bu batch from 6 points, compare home cost with the elevator fee, run it and store it safely.
- **Teaching order:** wet bushels and points → fuel/cost estimate → temperature and damage → destination and storage → commercial comparison.
- **Safe practice:** a small starter batch with a forgiving target moisture; the dry-run and `Do another` receipt (`action-dialog.tsx:1127-1130`) let the student retry without a spoiled lot.

## Usability risks

- **Treating the provisional fuel rate as exact** - prevention: a "provisional" badge beside the rate and the calibrated band; recovery: the batch report shows actual fuel and an out-of-band label.
- **Setting temperature above damage onset** - prevention: slider marker plus a worded risk in the preview; recovery: lower and restart, with the lot keeping damage-so-far.
- **Trust risk: stored into a full or unsuitable bin** - prevention: destination picker checks capacity and moisture and writes the reason; recovery: pick another bin or sell, with the batch paused rather than lost.
- **Disabled option with an invisible reason** - prevention: each unmet precondition (no fuel, full destination, no operator) is named above `Start` with a shortcut (`action-dock.tsx:57-92` is the chip pattern); recovery: the shortcut fixes it without losing the plan.
- **A stopped batch read as dry** - prevention: an honest partial state with the moisture gauge and a "not claimed dry" note; recovery: restart or store wet with the risk stated.
- **Home-vs-commercial bars read as profit** - prevention: both sides list assumptions and the comparison is cost-only; recovery: the batch report shows actual cost beside the estimate.

## Emotional experience and pacing

- **Before:** urgency from the wet holding clock plus curiosity about the cost comparison.
- **During:** watchfulness as moisture falls and fuel burns, with a jolt at an overheat warning.
- **After:** relief at a safe lot; a clear ledger line whether it beat the elevator or not.
- **Peak and ending:** the moisture gauge crossing into the safe band is the peak; the cost-versus-commercial line is the ending.

## Juice and feedback moments

- **Batch start** (level 2): flame and fan indicators light and the moisture gauge begins to fall; reduced motion: gauge steps in discrete values; sound: burner hum, opt-in.
- **Heat-damage warning** (level 1): risk meter turns text-amber with a one-line reason; reduced motion: same; sound: none — decision surface stays quiet.
- **Batch complete** (level 3): moisture settles to the final number and the fuel ledger line slides in; reduced motion: final values with a highlight; sound: cooling fan, opt-in.
- **Commercial comparison** (level 1): two labelled bars with assumptions; reduced motion: same; sound: none.

## Open questions

- Which number should a student trust first: hourly capacity or fuel per point, and how is the other explained?
- Is the damage threshold legible as a slider marker, or does it need a named "why" card?
- Does comparing with the commercial fee change the decision, or is wet holding the only pressure a student feels?

## Acceptance criteria

- [ ] A student can plan, run and store a batch without JSON or a tool name.
- [ ] Provisional and calibrated fuel rates are distinguished with units.
- [ ] The planner shows points, hours, fuel and cost before `Start`, with target moisture bounded and defaulted.
- [ ] Heat-damage risk is shown in words beside the slider before and after the batch.
- [ ] A stopped batch never marks the lot dry and shows an honest partial state.
- [ ] Wet holding hours and mycotoxin risk are visible; out-of-fuel and overheat states are recoverable.
- [ ] The fuel ledger line matches the batch report, and repair/disposal are reachable.
- [ ] Lot and destination are picked by name with current state — no raw id.
- [ ] The batch ends in a staying-open receipt with moisture before/after, fuel, grade, damage and the comparison.
- [ ] The AI cockpit can replay the batch decision and its cost.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test asserts that a dry-run planner reports cost/fuel before commitment and that a stopped batch is not dry.

## Core dependencies (out of scope)

- Drying math, equilibrium moisture and heat-damage thresholds live in the engine; the advertised 60 °C ceiling and the actual onset may differ, so the UI must show the engine's actual threshold.
- Dryer wear and breakdown may not run on the Night tick; the UI can only display faults the engine produces.
- The automation purchase schema may not carry dryer-specific targeting; a dry-run planner endpoint and a structured commercial fee are engine dependencies.
- Dry-matter conservation and shrink rules are engine-side (`lot-quality.ts:115` already labels shrink and drying).
