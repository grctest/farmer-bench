# What the day produces before it spends - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/07-seam-ordering-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already runs a validated canonical system order and publishes trafficability with the tick and stamp that wrote it, but the dashboard shows none of that: field conditions are chips only when blocked, a hold reason is a notice sentence, and there is no day-order readout, tick timeline or in-game replay stamp.

## What the prompt asks for

- **Canonical order:** one fixed system order with producers (weather, agronomy) ahead of consumers (scheduler).
- **Same-tick freshness:** the scheduler dispatches on the field state produced in the same tick, not the previous one.
- **Visible cross-system state:** trafficability and readiness shown before and after a tick.
- **Deterministic replay:** the same seed and choices reproduce the same day, with a stamp the player can check.
- **Honest holds:** a paused order names its gate, the enabling action and who wrote the value.
- **No silent drift:** a system-set divergence stops the run loudly instead of producing an incomparable season.
- A **Field conditions card** on the Crops desk with per-field chips and an "as of" stamp.
- A **Day order** readout in Manual, collapsed by default.
- A **tick summary** in the AI cockpit with systems in order and the state each read and wrote.
- Accessibility: text plus icon plus pattern chips, a numbered-list timeline, units and fixed precision, keyboard-focusable timeline entries, no sweeping arrow under reduced motion, "the order the farm runs things" instead of "canonical order".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Canonical system order | no | no | no | The order is engine-owned and validated on every tick (`src/farmbench/engine/tick.ts:4-8`, `:30-41`, `:148-164`), but no player surface lists it |
| Same-tick freshness | partial | partial | no | Agronomy computes trafficability during the pass (`agronomy.ts:1440-1446`) and writes it to the field (`:1534`); the scheduler reads live field state (`machinery-system.ts:275-280`), but the player cannot see that the read was fresh |
| Visible cross-system state | partial | partial | no | The Field conditions card renders stress chips (`crop-desk.tsx:973-1060`) from `fieldStress` (`crop-plan.ts:71-149`); trafficability appears only when false (`crop-plan.ts:99-109`; `field-desk.tsx:172-180`) |
| "As of" stamp on conditions | no | no | no | The engine publishes `trafficableSourceTick` and `trafficableAsOf` (`observe.ts:960-964`, written at `:3736-3737`), but nothing in `src/_astro` reads either key |
| Deterministic replay stamp | no | partial | no | Benchmark replay lives at `/runs/:ref/replay` (`api/client.ts:155-178`; `RunDetail.tsx:4`); in-game the seed shows only in Manual when the seed preference is on (`PlayScreen.tsx:457-459`) and never in the Guided header (`GameScreen.tsx:761`) |
| Honest hold reason | partial | partial | no | Engine notices name the gate and tool (`machinery-system.ts:635-645` frozen ground, `:646-660` grounded machine), but they arrive as journal notices; the action refusal banner only prints `explainCode` plus an enabling tool (`outcome-banner.tsx:90-120`, `language.ts:3-38`) |
| Before/after condition chips | no | no | no | The card shows one current chip set; no previous-phase snapshot is kept |
| Day order readout | no | no | no | No component or view model lists systems; `get_field_status` is the only field diagnostic (`action-catalog.ts:158`; `observability.ts:500`) |
| Tick timeline with producer → consumer link | no | no | no | `day-recap-dialog.tsx:17-45` shows only `describeFarmDelta` lines and suggestions; no system entries |
| System-set mismatch surfaced loudly | partial | partial | no | The engine throws on a mismatched set (`tick.ts:81-90`), but the player-facing error is the generic `HARNESS_ERROR` text (`language.ts:19`) |

## Gaps

- The single most valuable engine fact - the field's trafficability plus the tick and stamp that wrote it (`observe.ts:960-964`) - is thrown away by the projection layer and never rendered.
- The Field conditions card is a wall of chips with no grouping into "can I work this ground" versus "how is the crop doing"; the trafficable case shows no chip at all, so absence of a warning is indistinguishable from missing data.
- `field-desk.tsx:172-180` repeats the same trafficability hint as a separate surface with different wording ("blocked until dry") from the card, so two screens can describe the same field differently.
- There is no before/after comparison anywhere, so the player cannot see that an afternoon agronomy pass changed the ground.
- Hold reasons live in notices, not on the order. The order's paused status is a raw string (`paused_weather`, `paused_operator`) in generic records, and the notice with the enabling tool is in a different panel.
- The forecast/settled distinction is half-told: `field-stand-card.tsx:107-145` renders a forecast band as an estimate, but the engine also publishes the settled values beside it (`observe.ts:966-990`) and the UI never shows both.
- The Guided header shows day and phase but no seed and no ruleset, so the player has no replay identity to compare.
- The AI cockpit has a decision trace grouped by tool domain (`decision-trace.ts:166-254`), not a tick summary; it answers "what did the model do", not "what did the farm run".
- There is no plain-language statement that the ground is updated before the crew is planned; the glossary entry for "trafficable" (`glossary.ts:71-84`) explains the word but not the order.
- A system-set failure would reach the player as "The farm hit an internal error." with no "this season cannot be compared" framing.

## Proposed UX

- **Field conditions card (Crops desk):** one row per field, grouped into two lines - "Ground" (trafficable / marginal / not trafficable, moisture band, frost) and "Crop" (stage, GDD, stand). Each row carries an "as of Day 128 · afternoon" stamp and a small "updated by the soil pass" note. Chips are text plus icon plus a hatch pattern; the trafficable state gets a quiet outline chip rather than nothing.
- **Hold card on the order:** "Held: the ground is too wet for machines. Clears when the field dries below the working band. The soil pass set this at afternoon - last written by agronomy." with links to the field card and the enabling action. One card, reused in the queue row and the detail.
- **Day order readout (Manual and an optional Guided disclosure):** a collapsed `<details>` "The order the farm runs things" listing the systems in the order they ran with a one-word read/write note: "Weather - wrote the day's rain", "Soil - wrote moisture and trafficability", "Crew plan - read trafficability". Collapsed by default; opens from "why did that happen?".
- **Tick timeline (Guided, one phase):** a horizontal numbered strip - producers left, consumers right - with a static connector labelled "read this tick" when the crew plan read a value the soil pass wrote. Under reduced motion the connector is a plain line, not a sweep.
- **Replay stamp (Season summary):** "Seed 4471 · ruleset vX · Day 128 fingerprint 8f3a2c - same seed, same day." with a Compare action; in Guided the seed appears once the season is over even if it was hidden during play.
- **Before/after chips:** the phase transition keeps the previous chip set in a "before" column beside "after" with changed values outlined; the day recap's first line is "The ground was updated before the crew was planned."
- **Primary flow:** notice the field row before the phase -> plan an operation with the preview naming the condition it needs -> confirm -> the ticker shows the order held or dispatched and why -> the after-tick row shows the new values -> the day order explains any disagreement.
- **Hierarchy:** one condition row per field, one hold card per order, the timeline one disclosure down, and the full system list only in the day-order readout. Nothing else is added to the main board.

## Data and server needs

- Project `trafficableSourceTick` and `trafficableAsOf` from the field observation (`observe.ts:960-964`) into the `TurnContext` field records so the card can stamp "as of" without parsing prose.
- Publish the previous phase's field snapshot (or the changed keys) so the before/after chips are engine values, not a UI memory.
- The observation already carries `domains`, `systems` and `capacity` (`observe-views.ts` builds them; `observe.ts:3668-3674`); expose `systems` (the ordered names that ran this tick) through a bounded protocol slice for the day-order readout.
- Carry the hold's gate, enabling tool and writing system on the work-order projection instead of only in a notice message.
- Include `seed` and a short state fingerprint in the session summary for the replay stamp; `SessionView.seed` already exists behind `seedVisible` (`protocol.ts:585-586`).
- The replay/diff endpoints already exist for evidence (`api/client.ts:155-178`); the in-game stamp only needs to link to them, not duplicate them.
- Keep `redactSeeds` unchanged: the stamp shows the seed only where the session already allows it (`redact.ts`).

## Accessibility

- Condition chips use text plus icon plus pattern, never colour alone; a "trafficable" chip exists so silence never means "fine".
- The tick timeline is also a numbered `<ol>` with the same entries and read/write notes.
- Values carry units (mm, %, days) and a fixed precision; a forecast is tagged "estimate" beside its settled value.
- Keyboard: timeline entries are buttons that expand the hold explanation; the day-order disclosure is reachable from the hold card and returns focus on close.
- Reduced motion: no sweeping arrow, no chip flip animation; changes appear with a one-frame outline.
- Plain copy: "canonical order" is shown as "the order the farm runs things"; system names are player words ("weather pass", "soil pass", "crew plan").

## Player mental model and learnability

- **Prerequisites:** the player knows weather and soil affect field work and that the farm has a morning/afternoon/evening/night rhythm.
- **Likely misconception:** the farm decides once at the start of the day and never updates. The before/after chips and "the soil pass updated this at afternoon" must show intra-day change.
- **First success:** a held order becomes dispatchable after a dry afternoon within the same day, with the reason changing from wet to workable on screen.
- **Teaching order:** field conditions -> hold reason -> tick timeline -> day order -> replay comparison.
- **Safe practice:** Practice mode on one small field where a hold costs only time; the player can advance phases and watch the ground change without a financial loss.

## Usability risks

- **Stale state looks fresh** - prevention: an "as of" stamp on every condition row and a fresh/stale word on the order; recovery: a Refresh action that re-reads the current field status.
- **The hold blames the weather when the cause is soil** - prevention: the hold card names the gate and the system that wrote the value; recovery: the day-order readout shows which pass ran.
- **Replay is trusted blindly** - prevention: the stamp shows seed, ruleset and fingerprint; recovery: a diff card when a comparison differs, framed as "a finding, not your fault".
- **Trust risk: two screens show different trafficability for the same field** - prevention: one engine value rendered by one shared row component in both the card and the hint; recovery: a note linking both to the same "as of" stamp.

## Emotional experience and pacing

- **Before:** planning calm with a little weather uncertainty.
- **During:** the satisfaction of watching the farm's reasoning line up with the ground - the hold clearing exactly when it should.
- **After:** confidence: "the game knew, and it told me why".
- **Peak and ending:** the peak is a wet morning that turns into a working afternoon with the reason visible; the ending is a replay stamp that matches exactly. Remove the feeling that the farm acts on stale information.

## Juice and feedback moments

- **Producer → consumer link** (level 1): the timeline draws one static line from the soil entry to the crew-plan entry labelled "read this tick"; reduced motion: the same static line; sound: none.
- **Hold clears** (level 2): the field chip flips from "not trafficable" to "trafficable" with an outline, the queued order advances, and the stamp updates; reduced motion: instant flip with outline; sound: a soft click, opt-in.
- **Replay matches** (level 3): the replay stamp settles with "identical" beside the recorded fingerprint on the season summary; reduced motion: static stamp; sound: a quiet confirmation, opt-in.

## Open questions

- How much of the system order should a student ever see - system names, or just "the farm updates the ground before it plans the crew"?
- Is trafficability the best first teaching case, or is a simpler same-tick dependency (daylight before dispatch) clearer?
- Should replay comparison be a guided lesson or an expert tool reached from the season summary?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field conditions shown to the player are the same values the scheduler reads in that tick.
- [ ] A held order states its gate, the enabling action and the system that last wrote the value.
- [ ] Replaying the same seed and choices produces an identical day summary, and a mismatch is reported as a finding.
- [ ] The player can see, without jargon, that the ground is updated before the crew is planned.

## Core dependencies (out of scope)

- The canonical system order and its validation are engine-owned (`tick.ts`); the UI displays the order and never reorders systems.
- Trafficability and field readiness are engine state; the UI shows them with the tick they belong to.
- Determinism and replay identity are engine guarantees; the UI only presents the stamp and the diff.
- The per-system read/write log for a tick is not currently published as a bounded slice; the engine must expose it before the timeline can show real read/write notes.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The single most valuable engine fact - the field's trafficability plus the tick and stamp that wrote it (`observe.ts:960-964`) - is thrown away by the projection layer and never rendered.
  - The Field conditions card is a wall of chips with no grouping into "can I work this ground" versus "how is the crop doing"; the trafficable case shows no chip at all, so absence of a warning is indistinguishable from missing data.
  - `field-desk.tsx:172-180` repeats the same trafficability hint as a separate surface with different wording ("blocked until dry") from the card, so two screens can describe the same field differently.
  - There is no before/after comparison anywhere, so the player cannot see that an afternoon agronomy pass changed the ground.
  - Hold reasons live in notices, not on the order. The order's paused status is a raw string (`paused_weather`, `paused_operator`) in generic records, and the notice with the enabling tool is in a different panel.
  - The forecast/settled distinction is half-told: `field-stand-card.tsx:107-145` renders a forecast band as an estimate, but the engine also publishes the settled values beside it (`observe.ts:966-990`) and the UI never shows both.
  - The Guided header shows day and phase but no seed and no ruleset, so the player has no replay identity to compare.
  - The AI cockpit has a decision trace grouped by tool domain (`decision-trace.ts:166-254`), not a tick summary; it answers "what did the model do", not "what did the farm run".
  - There is no plain-language statement that the ground is updated before the crew is planned; the glossary entry for "trafficable" (`glossary.ts:71-84`) explains the word but not the order.
  - A system-set failure would reach the player as "The farm hit an internal error." with no "this season cannot be compared" framing.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
