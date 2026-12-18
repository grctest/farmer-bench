# Grain bin and silo - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-33-grain-bin-and-silo.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported, with strong plumbing.** The server's `StorageLotView` already publishes moisture, grain temperature, humidity, wet-holding hours and limit, heating risk, mycotoxin index, holding-window overrun and cure days (`protocol.ts:1550-1592`), and the Storage desk renders capacity, free space, weight equivalents, condition, storm damage, flood protection, prep freshness, status-with-reason, a fill gauge, lots with moisture and days held, and prep/protect/repair actions (`storage-desk.tsx:402-548`). Its honesty is exemplary: gate thresholds that are not published are labelled "threshold unavailable (not published)" (`storage-desk.tsx:297-321`). What is missing is the *decision* layer: no fill dialog with destination picker and mixing warning before grain moves, no safety checklist for bin entry (the engine tool's oxygen/harness/observer fields have no player-facing gate), no aerate/inspect/draw controls on the structure card, and no bin-entry safety checklist. A four-state status chip (Healthy / Watch / Heating / Failed) does exist, but it is derived client-side from flags (`storage-desk.tsx:87-149`). The AI trace has no storage-specific decision grouping.

## What the prompt asks for

- Make storage a real decision: which bin, which lot, how wet, how long, aerated or not.
- Teach that prep pays for itself and expires after 180 days.
- Make mixing, wet holding, heating and mycotoxin visible before they ruin a lot.
- Keep the human-safety gate unmissable: oxygen, harness and a standby observer.
- Support acquire/build, prep, fill, hold, draw/sell, inspect, repair and dispose.
- Guided Farm: Holdings storage card, "Prep the bin" chore, storage choice at harvest, Inbox alerts, journal, heating suggestion.
- Manual: fill, draw, prep, aerate, inspect, repair, bin entry form, structure details.
- AI cockpit: trace storage choice, prep, aeration, entry refusals and final grade.
- Bounded bushels clamped to free capacity with the shortfall shown; read-only temperature/moisture with `°C` and `%`; pickers by name with state.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity, free space, weight equivalents per structure | yes | yes | no | `StructureDetail` rows and role="meter" fill gauge (`storage-desk.tsx:402-444`, `:473-496`) |
| Condition, storm damage, flood protection, prep freshness | yes | yes | no | Same rows, with "Not published" for absent gates (`storage-desk.tsx:417-443`) |
| Status chip with reason | yes | yes | no | `structureStatus` yields Healthy/Watch/Heating/Failed with a reason, rendered with "Status is read from published flags" (`storage-desk.tsx:87-149`, `:458-471`) |
| Lots with moisture and days held | yes | yes | no | Lot list with quantity, moisture and `held Nd` (`storage-desk.tsx:517-544`) |
| Prep / protect / repair actions | partial | partial | no | Buttons from available actions, disabled with reason in `title` (`storage-desk.tsx:445-516`) |
| Empty and error states | yes | yes | no | "No lots stored", "No prep, protect or repair action available" (`storage-desk.tsx:497-522`) |
| Wet holding, heating, mycotoxin flags | partial | partial | no | `StorageHints` flags with "threshold unavailable (not published)" (`storage-desk.tsx:295-321`) |
| Curing/drying guidance by lot class | yes | yes | no | `storageGuidance` curing/drying/risks (`storage-desk.tsx:268-353`, `lot-quality.ts:807-839`) |
| Fill dialog with destination picker and mixing warning | no | partial | no | No fill dialog symbol; "Store grain" curated action is a generic form (`action-catalog.ts:749-756`) |
| Aerate / inspect / draw controls | no | partial | no | Enum labels exist in `storageAction` (`action-fields.ts:185-198`) but no dedicated structure controls |
| Bin-entry safety checklist | no | partial | no | `bin_entry` engine tool fields exist; UI has only a tool label (`tool-labels.ts:34`) and generic form |
| Storage alerts with an enabling action | partial | partial | no | `StorageAlertView` publishes `message` + `enablingTool` (`protocol.ts:1594-1599`); surfaces via alert list (`GameScreen.tsx:1030`) |
| Dryer handoff | partial | partial | no | "Dry stored grain" curated action (`action-catalog.ts:833-840`) |
| AI replay of a storage year | no | no | partial | Trace has no storage domain (`decision-trace.ts:5-20`, `:22-92`) |
| In-dialog receipt and labelled numbers | partial | partial | no | Generic receipt stays open (`action-dialog.tsx:1043-1134`); units in structure rows (`storage-desk.tsx:402-443`) |

## Gaps

- **No fill decision surface.** There is no destination picker showing free bushels, moisture compatibility, prep days and a two-point mixing warning before grain moves. The closest entry point is the generic "Store grain" action (`action-catalog.ts:749-756`), and `receiptLinesFromDetails` only renders settlement-shaped keys (`settlement-preview.ts:37-49`), not a mixing reason.
- **The safety gate is a form, not a gate.** `tool-labels.ts:34` names `bin_entry` "Record a bin entry"; the tool's oxygen, crust, harness and observer inputs are engine-side (input-schema fallbacks `bin_entry`), but the frontend has no per-gate red/green checklist paired with its fix. The house pattern for ordered gates is `SaleGateBanner` (`sale-gate-banner.tsx:48-141`) and it is not used for storage.
- **Status is client-derived, not an engine verdict.** `structureStatus` computes Healthy/Watch/Heating/Failed from flags and condition (`storage-desk.tsx:87-149`), and the panel says so (`:470-471`). It gives no trend or per-gate detail, so a Heating chip cannot show which nightly reading caused it.
- **Actions are hidden in a generic enum.** `action-fields.ts:185-198` has human labels for `prep_bin`, `assign_bin_observer`, `enter_bin`, `dry_batch`, `aerate`, `protect_clamp` and `move`, but the structure card offers only prep/protect/repair (`storage-desk.tsx:445-449`). Aerate and draw are not one click from the bin.
- **Raw ids on player surfaces.** The structure header and each lot render `font-mono` ids (`storage-desk.tsx:456`, `:527`), and the card includes an `Enabling tool` row (`:443`) that prints a raw tool name. Journal entries also show `entry.tool` raw (`journal-panel.tsx:533`).
- **Prep duration is data, not a teaching beat.** Prep freshness appears as days remaining (`storage-desk.tsx:435-442`) but the spoilage multiplier and the 180-day stamp are not rendered, so the prompt's "prep pays for itself" lesson is absent.
- **No storage AI domain.** `domainOfTool` has no aerate/prep/entry mapping; those tools fall to `other` or a generic market prefix (`decision-trace.ts:94-103`).

## Proposed UX

- **Storage overview (reuse `StorageDesk`):** one card per structure with name, capacity used/total, moisture, temperature, days held, prep badge, condition and the existing Healthy / Watch / Heating / Failed chip from `structureStatus`, with its reason always in text (`storage-desk.tsx:87-149`, `:458-471`).
- **Bin detail (same desk):** keep the fill gauge (`role="meter"`, `storage-desk.tsx:473-496`), add the moisture/temperature trend as a table with a text summary, and put `Aerate`, `Inspect`, `Draw`, `Enter bin` and `Repair` beside the existing prep/protect actions.
- **Fill dialog (reuse `ActionDialog`):** a destination picker listing each bin by name with free bushels, moisture and prep days; incompatible bins stay listed with a written reason ("full", "too wet", "mixing") rather than disappearing. Bushels default to the lot's full weight, clamp to free capacity with the shortfall shown (`NumberControl` already refuses to clamp behind the player's back, `action-inputs.tsx:759-769`), and the two-point mixing warning appears before the grain moves.
- **Safety dialog (new dialog, reuse `SaleGateBanner` pattern):** four named gates — oxygen reading, crusted grain, harness, standby observer — each with a status word + icon and its fix. Entry stays refused until all pass. This reuses an existing component rather than adding a desk.
- **Hold and alerts:** the journal/Inbox shows settled nightly lines ("Night shrink −12 bu", "Wet holding day 3 of 5", "Silo heating: 21% moisture at 22 °C for 18 h") with an `Aerate` action linked from the alert (`protocol.ts:1594-1599` already publishes `enablingTool`). `SuggestionsPanel` can carry "Your silo is heating — aerate today".
- **Draw/sell:** a receive/payoff sheet that ends in the staying-open receipt (`action-dialog.tsx:1043-1134`) with bushels before/after, shrink, grade and cash, plus `Do another bin` and `Inspect`.
- **Modes:** Guided Farm gets the chips, checklist and a level-2 prep stamp; Manual gets the same data in a dense table with keyboard-fast actions; AI cockpit gets a storage timeline with `AI`/`Human` autonomy badges (`PlayScreen.tsx:485`).
- **Never:** a typed bin/lot id, a silent capacity trim, or a safety gate reduced to a single `Confirm`.

## Data and server needs

- Most fields already exist: `StorageLotView` (`protocol.ts:1550-1592`) and `StorageDeskView` (`protocol.ts:1601-1615`) publish moisture, temperature, humidity, heating, mycotoxin, cure days, wet-holding hours/limit, holding-window overrun, alerts and enabling tools. Reuse them; do not invent client-side spoilage math.
- Publish the prep spoilage multiplier and the 180-day expiry explicitly so the badge can show both days remaining and its effect. Today only `prepFreshDaysRemaining` is typed (`protocol.ts:1546`).
- Publish a structured bin-entry gate result (per-gate status + fix + refusal reason) so the safety dialog can mirror the engine rather than guess.
- Publish the mixing gap and the destination's post-load free bushels in a dry-run envelope before the fill is confirmed; the current preview reports only changed sections (`action-dialog.tsx:530-549`).
- Add a `storage` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed storage decision to the run report.
- Privacy: no personal data is involved; the turn context is bounded to 40 rows / 64 keys (`observation.ts:301-303`) and seed redaction is separate (`observation.ts:255-278`).

## Accessibility

- Keyboard: fill slider with arrow keys, safety checklist fully operable, every gate and action reachable; focus returns to the bin card after a dialog.
- Temperature/moisture and gate status use icon + word, not colour alone (`sale-gate-banner.tsx:23-38` is the model).
- Units: `bu`, `%`, `°C`, days, `$`. Numbers are tabular and right-aligned (`storage-desk.tsx:402-443`).
- Charts get a text summary and data table; the fill gauge already has `aria-valuemin/max/now/text` (`storage-desk.tsx:475-480`).
- Reduced motion on gauges; sound opt-in. 360 px: fill dialog and safety checklist stack in one column with 44 px controls and no horizontal overflow; axe serious/critical clean with the safety dialog open.
- Accessible names match visible content, e.g. "Silo 2: 640 of 1,000 bu", not the raw id.

## Player mental model and learnability

- **Prerequisites:** grain comes off the field wet or dry and must be held before sale.
- **Likely misconception:** a bin is a passive container. The card must show heating, wet-holding and mycotoxin lines and the fact that lots change at night; `StorageHints` already says the engine owns the gates (`storage-desk.tsx:293-294`).
- **First success:** prep a bin, fill it with a dry lot, see the fresh badge and a Healthy chip, then draw and sell at the grade earned.
- **Teaching order:** capacity and moisture compatibility → prep freshness → mixing → aeration/inspection → safe entry → draw and sale.
- **Safe practice:** a prepped starter bin with one dry lot run through fill and draw with no spoilage risk; `PlanTray` can stage the chores (`plan-tray.tsx:15-120`).

## Usability risks

- **Filling a wet lot into a dry bin** - prevention: two-point mixing warning and moisture gap before the load moves; recovery: choose another bin or dry first, and the lot keeps its history.
- **Assuming a full bin is a safe bin** - prevention: status chip with temperature and days held; recovery: aerate or move and watch the nightly line change.
- **Trust risk: a heating threshold read as measured** - prevention: label the assumed 25 °C value as an estimate and print "threshold unavailable (not published)" when absent (`storage-desk.tsx:305`); recovery: show model value beside assumed value when they differ.
- **Disabled option with an invisible reason** - prevention: every bin stays listed with free bushels and a "full / too wet / mixing" reason; recovery: dryer or another bin is one click away.
- **"Enter bin" to check it** - prevention: four named red/green gates with fixes; recovery: the refusal names the failing gate and the fix.
- **Prep badge read as permanent** - prevention: days remaining and spoilage multiplier on the badge; recovery: re-prep offered from the same card with its cost.

## Emotional experience and pacing

- **Before:** stewardship and a little worry ("what is in the bins?").
- **During:** calm routine on healthy bins, rising attention when a chip turns amber.
- **After:** relief when a heating event is caught; honesty when a lot loses grade.
- **Peak and ending:** the night alert that turns a bin around is the peak; the sale ticket with shrink and spoilage lines is the ending.

## Juice and feedback moments

- **Prep complete** (level 2): badge stamps "fresh for 180 days" with the multiplier; reduced motion: instant badge; sound: broom sweep, opt-in.
- **Heating alert** (level 1): amber chip and nightly line with an `Aerate` action; reduced motion: same; sound: none.
- **Draw and sale** (level 3): bushels count down, grade settles, check posts; reduced motion: final values with a highlight; sound: auger hum, opt-in.
- **Entry refusal** (level 1): each gate shows word + icon + reason; reduced motion: same; sound: none.

## Open questions

- Does the 180-day prep clock read as a maintenance rhythm or an arbitrary expiry?
- Which spoilage cause should the first season teach: wet holding, mixing, or a failed structure?
- Is the heating assumption visible enough that a student can explain the estimate?

## Acceptance criteria

- [ ] A student can prep, fill, aerate and sell grain without JSON or a tool name.
- [ ] Capacity, moisture and mixing are checked before grain moves, with the shortfall shown.
- [ ] Prep freshness and its spoilage multiplier are visible.
- [ ] Wet holding, shrink, heating and mycotoxin progress visibly over nights.
- [ ] Unsafe bin entry is refused with each gate's status and a fix.
- [ ] A failed structure raises spoilage on its contents; repair clears storm damage only at full condition.
- [ ] The fill and draw dialogs end in a receipt with bushels before/after, shrink and grade.
- [ ] Destinations are picked by name with free bushels, moisture and prep state — no raw id.
- [ ] Every safety gate is a named word + icon line with its fix.
- [ ] The AI cockpit can replay a storage year and its losses.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test asserts a wet lot into a dry bin raises the mixing warning before the load moves.

## Core dependencies (out of scope)

- Spoilage, shrink, heating and mycotoxin math live in the engine; the UI repeats published values (`storage-desk.tsx:293-294`).
- Silo heating uses a fixed assumption; the UI must label whatever value it receives as an estimate.
- Bin-entry safety enforcement is engine-side; the UI can present gates but cannot invent them.
- Resale anchors may differ from cash realisation at actual condition; both must be shown when the engine publishes them.
- A pre-commit dry-run that reports the mixing gap and post-load capacity is an engine dependency.
