# Frost chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/15-frost-chain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine runs the whole chain (planting gate, stand kill, bounded frost protection with capacity, structural buffer, harvest-grade gate) and publishes the pieces through tools, previews and alerts, but Guided Farm has no Frost watch card, no night-low bands, no capacity gauge, no priority dialog and no grade preview: the only frost surface is a badge on perennial blocks and an alert sentence that routes the player to Spray.

## What the prompt asks for

- A Frost watch card: the next three nights as `-2 °C (-4 to 0)` with a band, tender crops with hardiness, and a capacity gauge.
- A planting gate banner that blocks or conditions a tender crop, gives the reason and the crop list, and offers a risk-carrying "plant anyway".
- Stand kill shown as real: a frost event mutating the stand through a frost factor with the loss attributed.
- Arming protection from a forecast with cost, method, capacity consumed and expected benefit as an estimate.
- A night receipt per field: protected or not enough capacity, temperature reached, stand outcome.
- A structural buffer shown as a bounded benefit, not a magic shield.
- A harvest-grade preview: grade and price with and without frost before committing.
- A sale ticket that names the frost grade gate rather than blaming the market.
- Honest uncertainty: forecast lows are ranges, and an unavailable hardiness value says so.
- A priority choice when capacity runs out, crew-aware arming orders, and an automation that never silently spends capacity.
- Accessibility: keyboard path, °C tabular figures with text bands, icon plus text severity, reduced motion, and "hardiness" explained as "how cold a crop can take".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Frost watch with night lows and a band | no | partial | no | The 7-day strip shows point lows only in the Manual `WeatherCard` (`src/_astro/src/components/play/weather-card.tsx:116-134`); the engine's banded `forecastOutlook` exists (`src/farmbench/engine/observe-views.ts:1864-1885`) but no frontend reads it |
| Tender crops with hardiness | no | partial | no | Hardiness lives in the engine table (`src/farmbench/engine/water-rights.ts:1232-1246`); `PerennialDesk` shows a `Frost watch` badge for blocks only (`src/_astro/src/components/game/perennial-desk.tsx:218-253`) |
| Planting gate with reason and override | partial | partial | no | `frostPlantingGate` returns `requiresOverride`, failed-stand risk and warnings (`src/farmbench/engine/water-rights.ts:1260-1312`); the generic plant preview prints them as warning text (`src/farmbench/tools/registry-work-order-planting.ts:1481-1524`); no banner or crop list |
| Stand kill attributed | partial | partial | partial | `frostKillFactor` and the guard survival factor settle the stand (`src/farmbench/engine/crop-kill-gates.ts:76-90,150-274`); the alert is `crop:frost:<field> has N% frost injury` (`src/farmbench/engine/observe-alerts.ts:1253-1259`) with no night or band |
| Arming protection with cost and capacity | partial | partial | no | `manage_water_ops` arms a night (`src/farmbench/tools/registry/water-operations.ts:89-95`); cost is $180 (`src/farmbench/engine/water-rights.ts:1320`), capacity 4 (`src/farmbench/engine/water-operations.ts:76`); no Guided Farm action exposes it |
| Night receipt | partial | partial | partial | Notices `Frost protection on <field>: survival 0.70` are appended (`src/farmbench/engine/water-operations.ts:477-519`) and the status readout lists arms and guards (`src/farmbench/tools/registry/water-operations.ts:330-400`); the journal shows a notice summary |
| Structural buffer bounded and stated | partial | partial | no | `frostBufferC` adds degrees per protected structure (`src/farmbench/engine/protected-cultivation.ts:92-124`); the buffer is folded into the gate with no line explaining it |
| Harvest-grade preview with and without frost | no | no | no | The harvest gate refuses with `FROST_RISK` and a `qualityRisk` (`src/farmbench/tools/registry-work-order-harvest.ts:511-575`), but no surface shows grade or price either way |
| Sale ticket names the frost gate | partial | partial | no | `frostQualityRisk` is folded into the harvest settlement (`src/farmbench/engine/crop-completion-harvest.ts:1184-1188`); the sale ticket shows grade but not its cause |
| Priority choice when capacity is exhausted | no | no | no | `CAPACITY_EXCEEDED` returns the capacity and pending count (`src/farmbench/engine/water-operations.ts:388-399`); no dialog asks which fields |
| Crew-aware arming order | partial | partial | no | Work orders bind machine and operator (`src/farmbench/tools/registry/field-work.ts:650-670`); arming is a same-day water-ops action |
| Honest unavailable hardiness | no | no | no | The hardiness table falls back to `2 °C` silently (`src/farmbench/engine/water-rights.ts:1283`); no unavailable state exists |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No frost surface in the Crop desk.** `CropDesk` has stand rows and a harvest-readiness card, but nothing renders the next cold nights, hardiness or capacity; the frost watch exists only for perennial blocks (`src/_astro/src/components/game/perennial-desk.tsx:218-253`).
- **The suggestion sends frost to the wrong verb.** A frost alert becomes `Protect the crop from frost` with action `spray` (`src/_astro/src/game/suggestions.ts:76-94,175-190`), while the real protection is `manage_water_ops` arming, which is not in the action catalog (`src/_astro/src/game/action-catalog.ts`).
- **The planting gate is a warning at the bottom of a preview.** Tender crops are gated with an override (`src/farmbench/engine/water-rights.ts:1260-1312`), yet the player meets it as text inside a generic form after choosing the crop, not as a banner with the crop list and a risk statement.
- **Capacity is invisible until it fails.** `MAX_FROST_ARMS_PER_NIGHT = 4` (`src/farmbench/engine/water-operations.ts:76`) is never shown as a gauge, and the failure state returns a code rather than a "which two fields?" choice.
- **The night receipt is a notice string.** `survival 0.70` is engine shorthand; there is no per-field card with the reached temperature, the band it did or did not beat, and the stand outcome.
- **Protection looks stronger than it is.** A successful guard is 0.70 (0.85 on mild nights) (`src/farmbench/engine/water-rights.ts:1364-1378`), plus 3 °C for the guard night (`src/farmbench/engine/water-operations.ts:63`), yet nothing tells the player it is a partial save, not immunity.
- **The buffer is a hidden modifier.** Structure degrees (`src/farmbench/engine/protected-cultivation.ts:92-97`) change the gate silently.
- **No grade preview.** The player commits to harvest without seeing `grade if today` versus `grade if frost first` and the price difference.
- **No glossary.** `hardiness`, `frost protection` and `frost gate` are absent from `src/_astro/src/game/glossary.ts`.

## Proposed UX

- **Frost watch card at the top of the Crop desk** during cold-risk months: three night rows `Tonight -2 °C (-4 to 0) - estimate`, each with a tender-crop list `Soybeans (hardy to 2 °C), Tomatoes (hardy to 4 °C)`, and a capacity gauge `2 of 4 fields can be protected tonight - $180 each`.
- **Planting gate banner** when a tender crop is selected: `Soybeans can be planted, but frost would kill them: last expected frost in 9 days (estimate).` with `Choose another crop`, `Plant anyway (30% stand risk)` and a `Why?` disclosure naming hardiness.
- **Arming dialog:** field picker showing each tender field with its crop and forecast low, method (irrigation, covers, wind machine), `Cost $180`, `Capacity 3 of 4 used`, and `Expected survival: partial - 70% of a freeze loss avoided (estimate)`. Confirm is explicit.
- **Priority dialog when capacity is short:** `Frost tonight: -3 °C. Capacity for 2 of 3 tender fields. Which two?` with per-field value and a `Cover none and accept the loss` option.
- **Night receipt card** the next morning: per field `North 40 - protected - reached -3.2 °C (band -4 to 0) - stand kept at 70% of loss avoided` or `Elm field - not enough capacity - stand lost 45%`. The structural buffer line `Protected structure added +2 °C` appears only when it applied.
- **Harvest-grade preview** in the harvest dialog: `Grade now: No. 2 - $5.80/bu` versus `Grade after frost: No. 3 - $5.42/bu` with the difference in dollars, and a `Harvest now` / `Risk it` pair.
- **Sale ticket line** `Grade discount: frost injury (harvested after 1 frost night)` so the market is not blamed.
- **Empty state:** `No frost risk tonight. The watch shows the next three nights.`
- **Primary flow:** read the watch -> decide (arm, plant, or harvest) -> confirm with cost and capacity -> read the night receipt -> follow the grade to sale.

## Data and server needs

- Project the next-three-night banded lows from `forecastOutlook` into `WeatherView` (`src/_elysia/app/src/protocol.ts:1163-1166`); the bands already exist (`src/farmbench/engine/observe-views.ts:1864-1885`).
- Publish per-field planting-gate state (`gated`, `requiresOverride`, `failedStandRisk`, hardiness) rather than only warning strings (`src/farmbench/tools/registry-work-order-planting.ts:1481-1524`).
- Project frost-arm capacity (`used`, `max`, `remaining`) and the pending arms list into the Guided Farm context; the status tool already builds it (`src/farmbench/tools/registry/water-operations.ts:352-400`).
- Project the active guard per field (`frostGuardOrdinal`, `frostGuardSurvivalFactor`) so the receipt can state what protection actually bought (`src/farmbench/engine/water-operations.ts:440-526`).
- Carry `frostQualityRisk` and the pretest grade from the harvest work order into the harvest preview and lot record (`src/farmbench/tools/registry-work-order-harvest.ts:560-575`).
- Curate `manage_water_ops` as a Guided Farm action (arm/status) so the player never leaves the game surface for the core verb.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69`): temperatures and survival factors are not seeds.

## Accessibility

- Keyboard path: Frost watch -> gate banner -> arming dialog -> field choice -> confirm -> night receipt; focus trapped in the dialog and restored to the watch card.
- Temperatures use °C with tabular figures and a text band; capacity is both a number and a text bar (`2 of 4 fields`).
- Frost severity and grade changes use icon plus text, never colour alone; a night chip reads `Frost -2 °C (band -4 to 0)`.
- Reduced motion: the receipt appears settled and the capacity gauge does not animate.
- Plain 8th-grade copy; "hardiness" is explained as "how cold a crop can take", and both "hardiness" and "frost protection" need glossary entries.

## Player mental model and learnability

- **Prerequisites:** the student knows cold can hurt plants and that forecasts are uncertain.
- **Likely misconception:** that any frost kills everything, or that armed protection is a guarantee. The hardiness list corrects the first; the night receipt with its honest survival factor corrects the second.
- **First success:** arming two fields on a cold night and reading a receipt that says protected, with the stand intact.
- **Teaching order:** frost watch -> planting gate -> stand kill -> arming -> capacity -> buffer -> harvest-grade gate.
- **Safe practice:** practice mode with a guaranteed mild frost where the worst outcome is a lesson, not a loss.

## Usability risks

- **The forecast low is read as exact** - prevention: every night shows a band and an estimate label; recovery: the receipt uses the observed temperature.
- **Protection is assumed unlimited** - prevention: the capacity gauge is always on the card, and the arming dialog names the fields left out; recovery: the priority choice.
- **The buffer is assumed to be a shield** - prevention: show its cap and its line on the receipt; recovery: the receipt states what the buffer did.
- **A downgraded grade is blamed on the market** - prevention: the sale ticket names the frost grade gate; recovery: the harvest summary attributes it.
- **Trust risk: `survival 0.70` reads as "70% saved"** - prevention: phrase it as "partial protection - most of the freeze loss avoided" with the fraction explained; recovery: the stand outcome shows what happened.

## Emotional experience and pacing

- **Before:** quiet vigilance as the first cold nights appear on the watch.
- **During:** a tense evening deciding which fields to protect, then a held breath as the night passes.
- **After:** relief when the receipt says protected, and fair grief when the band was colder than expected - both honest.
- **Peak and ending:** the peak is the night receipt; the ending is the harvest grade. Remove helplessness: there is always a choice, even a priority choice.

## Juice and feedback moments

- **Forecast low drops into frost range** (level 1): the night chip turns to a frost icon with text and the band, no alarm; reduced motion: static; sound: none.
- **Night receipt** (level 2): each field's line settles to protected or lost in order; reduced motion: all lines at once; sound: one soft cold-wind hush, opt-in.
- **Protection succeeds** (level 3, milestone): the stand stays green and the capacity gauge empties with a single fill; reduced motion: final state; sound: one quiet relief note, opt-in.
- **Harvest grade posts** (level 2): the grade chip lands on its final letter and the price line updates.

## Open questions

- Which is more legible: a per-night band or a single "frost risk" word with the band one layer down?
- Should the player be forced into the priority choice, or allowed to cover none and accept the loss?
- How much should a structural buffer feel like an upgrade versus a location choice?
- Is the harvest-grade gate teachable before the player has sold a graded lot once?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The planting gate blocks or conditions a tender crop with the reason and the crop list reachable.
- [ ] Forecast night lows are shown with a band and an estimate label, and the night receipt reports the observed outcome.
- [ ] Arming shows cost and capacity, and capacity exhaustion forces an explicit priority choice.
- [ ] The harvest preview shows grade and price with and without frost before the player commits.
- [ ] The structural buffer's effect is bounded and stated on the receipt.

## Core dependencies (out of scope)

- Frost kill, harvest-grade gating, hardiness values and protection outcomes are engine calibration; the UI displays them and never recomputes them.
- Whether the field buffer is packaged into the harvest gate is engine behaviour; the UI reports the settled grade.
- Protection capacity and per-night arm limits are engine rules; the UI shows them but cannot raise them.
- Forecast uncertainty is engine weather data; the UI must always show the band and never a false precise low.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No frost surface in the Crop desk.** `CropDesk` has stand rows and a harvest-readiness card, but nothing renders the next cold nights, hardiness or capacity; the frost watch exists only for perennial blocks (`src/_astro/src/components/game/perennial-desk.tsx:218-253`).
  - **The suggestion sends frost to the wrong verb.** A frost alert becomes `Protect the crop from frost` with action `spray` (`src/_astro/src/game/suggestions.ts:76-94,175-190`), while the real protection is `manage_water_ops` arming, which is not in the action catalog (`src/_astro/src/game/action-catalog.ts`).
  - **The planting gate is a warning at the bottom of a preview.** Tender crops are gated with an override (`src/farmbench/engine/water-rights.ts:1260-1312`), yet the player meets it as text inside a generic form after choosing the crop, not as a banner with the crop list and a risk statement.
  - **Capacity is invisible until it fails.** `MAX_FROST_ARMS_PER_NIGHT = 4` (`src/farmbench/engine/water-operations.ts:76`) is never shown as a gauge, and the failure state returns a code rather than a "which two fields?" choice.
  - **The night receipt is a notice string.** `survival 0.70` is engine shorthand; there is no per-field card with the reached temperature, the band it did or did not beat, and the stand outcome.
  - **Protection looks stronger than it is.** A successful guard is 0.70 (0.85 on mild nights) (`src/farmbench/engine/water-rights.ts:1364-1378`), plus 3 °C for the guard night (`src/farmbench/engine/water-operations.ts:63`), yet nothing tells the player it is a partial save, not immunity.
  - **The buffer is a hidden modifier.** Structure degrees (`src/farmbench/engine/protected-cultivation.ts:92-97`) change the gate silently.
  - **No grade preview.** The player commits to harvest without seeing `grade if today` versus `grade if frost first` and the price difference.
  - **No glossary.** `hardiness`, `frost protection` and `frost gate` are absent from `src/_astro/src/game/glossary.ts`.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
