# Ambient humidity aeration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/52-ambient-humidity-aeration-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the centre of the fantasy missing. The Storage desk already publishes the grain side of the loop: lot moisture, holding temperature and humidity, grade, wet-holding hours against a limit, clamp condition, sample-grade suspicion and a silo-heating gate (`src/_astro/src/components/game/storage-desk.tsx:240-321`, `:749-754`, `:815-874`), and `lotQuality()` prints "Moisture 18% (projected 15.4%)" with "high moisture: dry or aerate" (`src/_astro/src/game/lot-quality.ts:94-106`). `storageGuidance()` even states the grain-safe moisture band and "aerate after binning and re-check moisture and temperature" (`src/_astro/src/game/lot-quality.ts:796-841`). The player can reach an `aerate` storage action through the generic `manage_storage` schema — its `action` picker literally lists `Aerate`, `Dry a batch`, `Refuel the dryer` and `Protect a clamp`, with `structureId`/`lotId` pickers and a bounded target moisture of 8-25%, step 0.5, default 15% (`src/_astro/src/game/action-fields.ts:185-198`, `:751-764`) — and the engine has an `ALREADY_AERATED` result code, so aeration windows are modelled (`src/_astro/src/game/language.ts:385-386`). What is absent is everything that makes aeration a *decision*: no equilibrium-moisture marker, no ambient air readout, no fan-hours stepper or fan cost, no rated seven-night strip (the weather surface says "Today only - the engine publishes no future-day verdict", `src/_astro/src/components/game/weather-strip.tsx:163-169`), no heat-damage share in the dryer preview, and no curated Aerate action in Guided Farm — the only curated drying action is `dry-grain`, which fixes `action: 'dry_batch'` and exposes only target moisture (`src/_astro/src/game/action-catalog.ts:834-840`). Players currently aerate blind.

## What the prompt asks for

- A bin card with moisture, target, ambient temperature and relative humidity, and fan state.
- An equilibrium-moisture estimate beside current moisture so the player sees whether the fan helps or hurts.
- A bounded fan-hours stepper (1-24 h, default 4) with a live cost per hour, and a fan that can be started, stopped and scheduled.
- A seven-night strip rating each night good / marginal / poor, disabling a humid night with a visible reason and offering the next good one.
- A dryer batch dialog with fuel per batch, final moisture, heat-damage share and price impact previewed.
- A settlement ticket that attributes moisture, heat damage and dockage, and reconciles estimate with settled values.
- In-card receipts for fan and dryer actions, not toasts.
- A humid-night warning ("the fan would add moisture") and an over-drying warning before commitment.
- Work orders for fan and dryer runs, with an editable cost cap and stop condition for auto-aeration.
- Plain-language tooltips for "equilibrium", "aeration" and "dockage".
- Accessibility: dial as number + unit + status, icon + word night ratings, tabular figures, 360 px no overflow, 44 px controls, axe clean.
- AI cockpit and Manual views of moisture, equilibrium, fan state, calls and fuel/dockage deltas.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin moisture, target, temperature | partial | partial | partial | `src/_astro/src/components/game/storage-desk.tsx:251-264,287-291` reads moisture, temperature, grade and clamp; `src/_astro/src/game/lot-quality.ts:796-841` states the safe band. No target line on a dial. |
| Ambient temperature and RH | no | no | no | `storage-desk.tsx:266-267` reads `holdingRhPct` (bin RH), not ambient air; `src/_astro/src/components/game/weather-strip.tsx:173-186` publishes seeded bands, not a night air profile. |
| Equilibrium-moisture marker | no | no | no | No `equilibrium` symbol exists in `src/_astro/src` or `src/_elysia/app/src`; the concept is absent, not stale. |
| Fan state and hours run | partial | partial | partial | `src/_astro/src/game/lot-quality.ts:487-489` shows ventilation on/off in the lot passport; no hours counter or fan state on a bin card. |
| Seven-night rated aeration strip | no | no | no | Weather strip offers a seven-day outlook labelled "estimate · seeded" and states "Today only - the engine publishes no future-day verdict" (`weather-strip.tsx:163-186`). |
| Start / stop fan | partial | partial | partial | `manage_storage` exposes `action: 'aerate'` (`src/_astro/src/game/action-fields.ts:185-198`), but no curated action carries it in `src/_astro/src/game/action-catalog.ts:834-840`; stop/hold is not a verb. |
| Fan-hours stepper and live cost | no | no | no | `action-fields.ts:751-764` offers only `targetMoisturePct` for `manage_storage`; no hours or cost input anywhere. |
| Schedule aeration for a night | no | no | no | No night-picker control in `action-fields.ts`; the plan queue (`src/_astro/src/components/game/plan-tray.tsx:15`) has no aeration row. |
| Dry a batch with target moisture | partial | partial | partial | Curated `dry-grain` action calls `manage_storage` with `dry_batch` (`src/_astro/src/game/action-catalog.ts:834-840`); bounded 8-25% target (`action-fields.ts:755-763`). |
| Fuel, final moisture, heat-damage preview | no | no | no | `src/_astro/src/game/settlement-preview.ts:64-92` lists drying/moisture/dockage detail keys generically; no heat-damage share or price impact is projected. |
| Humid-night warning / moisture direction | no | no | no | `src/_astro/src/game/language.ts:385-386` has `ALREADY_AERATED`, but no "air is wetter than grain" code or copy. |
| Settlement ticket with moisture and dockage | partial | partial | partial | `src/_astro/src/game/lot-quality.ts:94-150` lines and `src/_astro/src/game/sale-estimate.ts:32-97` carry moisture, moisture discount and dockage; no dedicated aeration/drying ticket. |
| In-card receipt | partial | partial | partial | Shared `ToolReceipt` in `src/_astro/src/components/game/action-dialog.tsx:1043-1129` with `Do another`, not inside the bin card. |
| Journal / inbox receipt | partial | partial | partial | `src/_astro/src/components/game/journal-panel.tsx:129` is an aria-live journal; engine aeration codes exist but no fan-specific journal stage. |
| Named pickers, no raw ids | no | partial | partial | `storage-desk.tsx:848,916,937` prints lot and structure ids in `font-mono`; `action-fields.ts:753-754` labels the fields "Structure" / "Grain lot" generically. |
| 360 px / 44 px / axe | partial | n/a | n/a | Cards use responsive grids, but `src/_astro/src/components/ui/button.tsx:21-31` gives 24-36 px heights; no 44 px stepper. |

## Gaps

- **No equilibrium concept at all.** `src/_astro/src/game/lot-quality.ts:796-841` advises "aerate" but never states what air would do to the grain; `src/_astro/src/components/game/storage-desk.tsx:251-321` has no air profile. This is the prompt's central teaching device, and there is no owner in the current tree.
- **The aeration action is hidden in the generic tool form.** `src/_astro/src/game/action-fields.ts:185-198` lists `aerate` among `storageAction` options, but `src/_astro/src/game/action-catalog.ts:834-840` curates only `dry-grain`; a Guided Farm student never sees an "Aerate" chore.
- **No fan economics.** No cost-per-hour, hours stepper or power line is published or rendered (`src/_astro/src/game/action-fields.ts:751-764`; `src/_astro/src/game/settlement-preview.ts:64-92`), so the fan reads as free — exactly the misconception the prompt names.
- **No rated nights and no reveal point.** The weather surface explicitly refuses future-day verdicts (`src/_astro/src/components/game/weather-strip.tsx:163-169`); the seven cells are an "estimate · seeded" outlook (`:173-186`) with "hours above threshold" nowhere. A night picker cannot be honest today.
- **Dryer risk is unpriced.** `dry-grain` exposes a moisture target only (`src/_astro/src/game/action-catalog.ts:834-840`; `action-fields.ts:755-763`); no fuel-per-batch, heat-damage share or grade-price effect appears in the preview (`settlement-preview.ts:64-92`).
- **Raw tool names leak into player copy.** `src/_astro/src/game/sale-estimate.ts:264` sets `remedy: 'manage_storage action:dry_batch'`, and `src/_astro/src/components/game/sale-gate-banner.tsx:83-86,116-118` renders `Next step: {block.remedy}` verbatim.
- **Raw ids on the grain desk.** Lot and structure ids are printed in `font-mono` (`src/_astro/src/components/game/storage-desk.tsx:190,456,848,916,937`) rather than named pickers.
- **Receipts are generic.** The shared receipt (`action-dialog.tsx:1043-1129`) shows fate and details but cannot reconcile "equilibrium estimate → settled moisture" inside the bin card, as the prompt requires.
- **No season comparison.** `src/_astro/src/game/season-recap.ts:810-816` has Crops/Finance/Land tabs but no aeration-versus-drying cost panel.
- **Touch targets undersized.** `src/_astro/src/components/ui/button.tsx:21-31` tops out at h-9 (36 px), below the 44 px requirement for hour steppers and start/stop.

## Proposed UX

- **Keep one grain desk, enrich the bin card.** Reuse the Storage desk (`src/_astro/src/components/game/storage-desk.tsx:815-874`) and add a moisture dial with a target line, an *equilibrium marker* labelled "tonight's air would move grain toward 14.1% (estimate)" beside the settled moisture, ambient °C/%RH with a reading age, and fan state + hours today as text + icon. No new desk.
- **Aeration card beside the weather strip.** Render the existing seven-day outlook (`src/_astro/src/components/game/weather-strip.tsx:173-186`) with a third row: `Aeration: good / marginal / poor / not published`. Where the engine publishes no future verdict, show "Night rating unavailable - outlook is seeded and today only" rather than inventing a rating. Selecting a rated night opens the action dialog with that night prefilled.
- **Curate an Aerate action.** Add an `aerate` action to `src/_astro/src/game/action-catalog.ts` that opens the existing `manage_storage` schema form (`src/_astro/src/game/action-fields.ts:751-764`) with a *fan-hours stepper* (1-24 h, default 4) and a live cost line, plus a stop/hold verb. The confirmation step shows: hours, cost, equilibrium target and moisture direction (down/up). A humid night is disabled with the reason written on the face: "Air is wetter than grain - fan would add moisture · next good night Thursday."
- **Dryer batch dialog.** Add fuel per batch, final moisture, heat-damage share and price-impact estimate to the `dry-grain` preview, each tagged estimate; refusal copy "This lot is at target; further drying risks heat damage" with a Stop option.
- **In-card receipt.** After confirm, the bin card keeps a receipt line: hours run, moisture before → after, power/fuel cost, journal link and a `Stop fan` action — reusing the `ToolReceipt` pattern (`action-dialog.tsx:1043-1129`) but scoped to the card.
- **Plan queue and suggestions.** Scheduled fan runs appear as work orders in `src/_astro/src/components/game/work-orders-desk.tsx:222-248` and the plan queue (`plan-tray.tsx:15`); `src/_astro/src/components/game/suggestions-panel.tsx` offers the next good night. Automation shows its cost cap and stop condition as editable rows.
- **Settlement and recap.** Extend the sale ticket (`grain-sale-wizard.tsx:123-205`) with moisture and heat-dockage lines and add an aeration-vs-drying panel to `season-recap.ts:810-816`.
- **Empty state:** "No grain in store. Harvest fills the bins; the aeration card opens with the first lot."

## Data and server needs

- Project into the storage/lot observation: `equilibriumMoisturePct` with a band and `basis: estimate`, `ambientTempC`, `ambientRhPct` with observed-at time, `fanState`, `fanHoursToday`, `fanCostPerHourCents` and `nextDryNight` with confidence (`src/_elysia/app/src/sessions/observation.ts:509-535` already owns the lot fact keys).
- Publish dryer `fuelPerBatchCents`, `predictedFinalMoisturePct`, `heatDamageSharePct` and `priceImpactCents` in the action preview; do not compute them in the client (`src/_elysia/app/src/sessions/preview-details.ts:20-64` already redacts seed keys and bounds details).
- Give the weather surface a nightly aeration rating or state plainly that none is published; `weather-strip.tsx:163-169` already states the "today only" constraint, so the UI must not fake a rating.
- Replace remedy strings like `'manage_storage action:dry_batch'` (`src/_astro/src/game/sale-estimate.ts:264`) with an action id resolved by `src/_astro/src/game/tool-labels.ts` and the catalogue, so no raw tool name reaches the banner (`sale-gate-banner.tsx:83-86`).
- Keep seed redaction (`preview-details.ts:8,30`) and publish display names for bins, lots and nights so pickers never print raw ids (`src/_astro/src/game/entity-options.ts:171`).

## Accessibility

- Keyboard path: Storage desk → bin card → Aeration card → night picker → fan-hours stepper → Preview → Confirm → in-card receipt; focus the first field and restore to the bin card on close (`src/_astro/src/components/game/action-dialog.tsx:282-285`).
- The moisture dial carries a numeric name with unit and status ("18% moisture, above the 15% target"); night ratings are icon + word, never colour alone; fan state is a word.
- Tabular figures for moisture %, °C, %RH, hours and currency; estimates tagged `est.` and missing values shown with `NotPublished` (`src/_astro/src/components/common/game-ui.tsx:209-219`).
- Reduced motion: the dial snaps to the new value; the fan indicator is static; animation classes are disabled by `prefers-reduced-motion` and `data-motion='reduced'` (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: dial, ambient row and cost stack vertically with no horizontal overflow; hour stepper, Start and Stop are 44 px targets — current buttons are h-6 to h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean on the grain desk; accessible names match visible text; no id-only labels.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils; air can dry or wet grain;heat dries fast but can damage.
- **Likely misconception:** "Running the fan always dries grain." The equilibrium marker shows the air is wetter than the grain and the fan would raise moisture.
- **First success:** comparing equilibrium with bin moisture and choosing a rated good night, then watching moisture fall on the receipt.
- **Teaching order:** moisture and safe band → equilibrium marker → night rating → fan cost → dryer → heat damage → settlement.
- **Safe practice:** Practice mode with one small bin and a cheap fan run; a deliberately humid night warns rather than punishes.

## Usability risks

- **The fan is run on a humid night** - prevention: rated strip and a warning before start with moisture direction; recovery: Stop and show the moisture rise in the receipt. Today no warning exists (`src/_astro/src/game/language.ts:385-386` has only `ALREADY_AERATED`).
- **The equilibrium estimate is read as settled** - prevention: tag it `estimate` with the forecast's time and band; recovery: the settlement ticket reconciles.
- **Heat damage discovered only at sale** - prevention: share and price effect in the dryer preview; recovery: Stop the batch.
- **Trust risk: a forecast that flips silently** - prevention: show the band and forecast-made time; today the weather strip says "estimate · seeded" and refuses future-day verdicts (`weather-strip.tsx:163-186`).
- **Fan cost assumed zero** - prevention: cost updates with the stepper; recovery: the receipt posts actual power cost. Today no cost exists at all (`action-fields.ts:751-764`).
- **A scheduled night becomes a no-op with no reason** - prevention: disabled night with "air too humid - next good night Thursday"; recovery: one click to the next rated night.

## Emotional experience and pacing

- **Before:** quiet responsibility for a full bin, with the air profile visible.
- **During:** a patient weather-watching rhythm; small, legible decisions.
- **After:** calm at target, or the honest sting of a dockage with its cause named.
- **Peak and ending:** the peak is a dry night bringing the bin to target; the ending is the settlement ticket. Remove the feeling that the fan is free.
- Keep decision surfaces calm: previews and dialogs stay at level 1 (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Fan starts on a rated good night** (level 2): the airflow indicator turns and the equilibrium marker glows; reduced motion: static indicator; sound: soft fan hum, opt-in.
- **Moisture reaches target** (level 3, earned): the dial settles on target with a check; reduced motion: final number; sound: one gentle chime, opt-in.
- **Settlement ticket** (level 2): dockage lines post in turn and net settles; reduced motion: all lines at once; sound: ledger click, opt-in.
- The aeration rating chip stays level 1 — it is a decision surface (`src/_astro/src/game/juice.ts:7-16`).

## Open questions

- Should equilibrium be a number, a marker on the dial, or both — and does a number imply false precision to a student?
- How much forecast uncertainty is useful before the seven-night rating feels mushy, given the engine publishes no future-day verdict?
- Is the dryer a per-bin tool or a shared machine in this game? The current schema uses one lot and one structure (`action-fields.ts:751-764`), which does not answer it.
- Would an auto-aeration cost cap be a trusted control or a set-and-forget trap?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The bin card shows moisture, target, ambient temperature and RH, and the equilibrium estimate.
- [ ] A humid night is warned against with moisture direction, and a poor night is disabled with a visible reason and the next good night.
- [ ] The dryer preview shows fuel, final moisture, heat-damage share and price effect.
- [ ] The settlement ticket attributes moisture and heat dockage and reconciles estimate with settled values.
- [ ] The fan-hours stepper is bounded 1-24 h, defaults to 4, and the cost updates before start.
- [ ] The fan and dryer end in an in-card receipt with moisture before → after and cost.
- [ ] No raw bin, lot or tool name appears; bins, lots and nights are pickers.
- [ ] Every number is unit-labelled; estimates are tagged and missing values show `NotPublished`, not zero.
- [ ] At 360 px the card stacks with no horizontal overflow, controls are 44 px and axe is serious/critical clean.
- [ ] A test names the humid-night warning and asserts a fan start is never silent.

## Core dependencies (out of scope)

- Equilibrium moisture, the aeration effect, dryer fuel and heat damage are engine models; the UI displays them and must not recompute them.
- Daily humidity, temperature and any night rating come from engine weather. The current surface says no future-day verdict is published (`weather-strip.tsx:163-169`); a rated night strip needs a server projection, not a client guess.
- Settlement and dockage rules remain engine authority.
- Fan cost and power accounting are engine economy; without a published cost the UI must say "cost not published" rather than invent one.
