# Frost chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/15-frost-chain-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on scattered frost signals, not as a chain. The frontend has several real pieces: a `frostPocketOffsetC` microclimate value on the Field environment board (`src/_astro/src/components/game/field-desk.tsx:1048-1054,1288-1294`), a `frostOverride` input on the transplant action (`src/_astro/src/game/action-catalog.ts:1578-1588`), frost warnings in the perennial and hints helpers (`src/_astro/src/game/perennial-plan.ts:65,349-377`; `src/_astro/src/game/hints.ts:36`), cold-weather maintenance reads in the water plan (`src/_astro/src/game/water-plan.ts:434-435`), a glossary definition of Vernalization and Trafficable (`src/_astro/src/game/glossary.ts:44-58,73-79`), and the Winter wheat card's chilling bank (`src/_astro/src/components/game/winter-wheat-card.tsx:237-270`). But there is no Frost watch card with night-low bands, no planting gate banner, no stand-kill factor, no arming dialog or capacity gauge, no structural buffer, no harvest-grade preview with and without frost, and no night receipt. The glossary has no Frost, Hardiness or Protection capacity term. The worst leak is also a trust defect: the Winter wheat card prints `get_field_status` and raw `enablingTool` strings in player copy (`winter-wheat-card.tsx:304,324-327`).

## What the prompt asks for

- Tender crop, stage, forecast night lows with a band and hardiness on one card.
- Planting gate blocking or conditioning a tender crop with a reason and a reachable crop list.
- Stand kill through a frost factor, with the loss attributed.
- Arming from a forecast, correct nightly consumption, and an explicit out-of-capacity state.
- A bounded structural buffer shown as a benefit, not a magic shield.
- Harvest-grade gate downgrading the crop at settlement, with the price effect on the sale ticket.
- Forecast lows as ranges, hardiness shown as unavailable when unpublished.
- Arming dialog with field/crop/acreage/hardiness and method/cost pickers, capacity as a bounded read-only figure, no id typed.
- In-dialog arming receipt separate from the settled night receipt, with `Arm another field` and `Done`.
- Explicit priority choice when capacity is exhausted; disabled methods with written reasons.
- 360 px reflow, 44 px field rows, axe clean, temperature bands and text severity; manual and AI cockpit frost views.

## Current UX support

Legend: yes = dedicated labelled surface; partial = via a chip/helper; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Frost watch with night bands | no | no | no | Weather cells show tmax/tmin with a temperature band (`src/_astro/src/components/game/weather-strip.tsx:43-66`) but no frost-specific watch or three-night band list. |
| Tender crops / hardiness | partial | partial | partial | `frostPocketOffsetC` shown as a raw number (`src/_astro/src/components/game/field-desk.tsx:1288-1294`); no hardiness value or tender-crop list. |
| Planting gate banner | partial | partial | partial | `frostOverride` exists on transplant action (`src/_astro/src/game/action-catalog.ts:1578-1588`) and `hints.ts:36` warns of a cold hand-off, but no banner blocks or conditions planting. |
| Stand kill factor | no | no | no | No frost factor is read; `fieldStress` has crust/trafficability only (`src/_astro/src/game/crop-plan.ts:73-166`). |
| Arming dialog / methods | no | no | no | `automation-plan.ts:711-712` names a `frost_heater` automation, but there is no arming work order or method picker. |
| Capacity gauge / priority choice | no | no | no | No capacity value in the frontend; `ActionChoices` has no frost capacity option. |
| Structural buffer | no | no | no | No buffer value or bounded benefit exists in any view. |
| Harvest-grade preview / sale price effect | partial | partial | partial | `lot-quality.ts:119-147` shows grade/test weight/dockage and `grain-sale-wizard.tsx:161` notes grade settles later; no with/without-frost comparison. |
| Night receipt | no | no | no | No per-field settled night receipt; action receipt stage is generic (`src/_astro/src/components/game/action-dialog.tsx:1043-1102`). |
| Forecast as range / observed outcome | partial | partial | partial | Weather band exists (`weather-strip.tsx:54-58`); no observed night low is reported back. |
| Unavailable hardiness | partial | partial | partial | `NotPublished` component (`src/_astro/src/components/common/game-ui.tsx:209-219`); Winter wheat card uses "not published" text (`winter-wheat-card.tsx:237-240,259-261`), but no hardiness row to mark. |
| No raw tool names | no | partial | partial | `get_field_status` and `enablingTool` printed verbatim (`winter-wheat-card.tsx:304,324-327`). |
| 360 px / 44 px / axe | partial | n/a | n/a | Cards wrap (`field-desk.tsx:1211`); buttons 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |

## Gaps

- **The chain is broken at every link.** Frost appears as a microclimate offset (`field-desk.tsx:1290-1292`), a transplant override (`action-catalog.ts:1587`), a perennial warning (`perennial-plan.ts:349-377`) and a hint (`hints.ts:36`), but no surface joins them into watch → gate → kill → arming → grade.
- **No planting gate with a reason.** `frostOverride` is an optional input (`action-catalog.ts:1587`), not a visible condition with an enabling crop list; the hint about night lows is advisory text (`hints.ts:36`).
- **No arming capacity or priority.** `automation-plan.ts:711-712` describes a frost heater but there is no capacity gauge, method picker or "2 of 3 tender fields - which two?" dialog.
- **No night receipt.** The settled outcome is never reported per field, so armed protection cannot be distinguished from a guarantee.
- **No harvest-grade gate.** `lot-quality.ts:119-147` and `grain-sale-wizard.tsx:161` present settled grade generically, with no frost attribution or price difference.
- **Unavailable hardiness has no row.** The Winter wheat card's "not published" pattern (`winter-wheat-card.tsx:259-261`) is the model, but there is no hardiness field to apply it to.
- **Raw tool names in player copy.** `get_field_status` and `row.enablingTool` are rendered (`winter-wheat-card.tsx:304,324-327`), a direct violation of the no-tool-names standard.
- **Glossary gaps.** No Frost, Hardiness, Protection capacity or Structural buffer entry; Vernalization and Trafficable exist (`glossary.ts:44-79`).

## Proposed UX

- **Frost watch card on the Crop desk, no new desk.** Next three nights as `-2 °C (-4 to 0)` with a band and an estimate label, tender crops listed with hardiness, and a capacity gauge reading `2 of 4 fields can be protected tonight`. A night low dropping into frost range turns the chip to a frost icon with text, no alarm.
- **Planting gate banner in the plant dialog.** `Soybeans can be planted, but frost would kill them: last expected frost in 9 days (estimate).` with a crop list and a `plant anyway` verb that carries the risk. Enabling actions are plain verbs, never `get_field_status`.
- **Stand-kill card** when a frost event settles: field, stage, factor and loss in plants/percent, attributed in the journal.
- **Arming dialog** from the watch: field picker showing `North 40 · soybeans · 96 ac · hardiness -2 °C`, method picker with cost per field, capacity consumed as a bounded read-only figure with remaining beside it, and expected protection labelled an estimate. Unavailable methods stay listed with reasons (`covers already armed here`, `no wind machine available`). Confirm ends on an in-dialog arming receipt with fields armed, capacity before→after and cost, plus `Arm another field` / `Done` (`src/_astro/src/components/game/action-dialog.tsx:1043-1102`).
- **Night receipt separate and settled:** per field, `protected` or `not enough capacity`, the observed low and the stand outcome — never merged with the arming receipt.
- **Harvest-grade preview** showing the grade if harvested today versus if frost hits first, with the price difference; sale ticket names the frost grade gate.
- **Structural buffer row** on the watch card: a capped benefit with its effect stated on the receipt, never a shield.
- **Empty state:** `No frost risk tonight. The watch shows the next three nights.`
- **Primary flow:** Frost watch → gate banner → arm fields → read arming receipt → read night receipt → harvest-grade preview → sale → recap.
- **Reused building blocks and mode treatment:** the weather strip for night bands, the existing Winter wheat card's chilling/photoperiod read and "not published" pattern, `MetricGauge` for capacity with a text bar, `NotPublished` for unavailable hardiness, the action dialog with field/method pickers and no typed id for arming, the plan queue and crew panel for covering orders, the journal/inbox for the settled night lines, Records for past frosts, the grain sale wizard for the graded ticket and the season recap for protected-versus-unprotected outcomes. Guided Farm gets the watch/arming flow at level 2 (level 3 only for a successful protection); Manual stays brief with field-status and climate forms at level 1; the AI cockpit shows forecast lows, gate state, armed protection and capacity with the calls made in its log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may flag a cold night but never spend capacity automatically.

## Data and server needs

- Publish three-night forecast lows with bands and `estimate` flags, a tender-crop list with hardiness (or `not published`), and a planting-gate state with reason (`src/_elysia/app/src/sessions/observation.ts:17-77`).
- Publish a frost factor and stand outcome at settlement, linked to field and stage.
- Publish protection methods, costs, per-night capacity and a readiness/armed state, plus a structural buffer with a bounded benefit.
- Publish an observed night low for the night receipt so forecast and outcome can be compared.
- Publish a harvest-grade gate with and without frost and the price effect on the sale lot (`src/_astro/src/game/lot-quality.ts:119-147`).
- Replace raw enabling-tool strings with plain enabling verbs in the projection copy (`src/_astro/src/components/game/winter-wheat-card.tsx:304,324-327`).
- Keep seed redaction (`src/_elysia/app/src/sessions/preview-details.ts:8,30`) and publish field/crop display names.

## Accessibility

- Keyboard path: Frost watch → gate banner → arming dialog → field choice → confirm → night receipt; focus/trap in `src/_astro/src/components/game/action-dialog.tsx:282-285` and `src/_astro/src/hooks/use-focus-trap.ts:54-57`.
- Temperatures °C with tabular figures and a text band; capacity as a number and a text bar announced as `2 of 4 fields protected`, not a bar value only (`src/_astro/src/components/common/game-ui.tsx:190-198` shows the `aria-valuetext` pattern).
- Frost severity and grade changes use icon + text; hardiness unavailable reads `not published`, never `-0 °C`.
- Reduced motion: night receipt appears settled and capacity gauge does not animate (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: arming dialog and capacity gauge in one column, field rows 44 px — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the arming dialog open; each field option's accessible name includes crop and hardiness; Escape returns focus to the Frost watch card.
- Add glossary entries for Frost, Hardiness, Protection capacity and Structural buffer.

## Player mental model and learnability

- **Prerequisites:** cold can hurt plants and forecasts are uncertain.
- **Likely misconception:** any frost kills everything, or armed protection is a guarantee. The hardiness list and forecast band correct the first; the night receipt with an honest outcome corrects the second.
- **First success:** arming two fields on a cold night and reading a receipt that says protected, with the stand intact.
- **Teaching order:** frost watch → planting gate → stand kill → arming → capacity → buffer → harvest-grade gate.
- **Safe practice:** practice mode with a guaranteed mild frost where the worst outcome is a lesson, not a loss.

## Usability risks

- **Forecast low read as exact** - prevention: band and estimate label on every night; recovery: night receipt uses the observed temperature.
- **Protection assumed unlimited** - prevention: capacity gauge always on the card and arming dialog names fields left out; recovery: priority choice.
- **Buffer assumed to be a shield** - prevention: show its cap and effect on the receipt; recovery: receipt states what the buffer did.
- **Downgraded grade blamed on the market** - prevention: sale ticket names the frost grade gate; recovery: harvest summary attributes it.
- **Protection method disabled with no visible reason** - prevention: keep it in the picker with the reason written out; recovery: link to the blocker.
- **Missing hardiness read as zero** - prevention: render `not published` distinctly, never `-0 °C`; recovery: stage and forecast band still inform the choice.

## Emotional experience and pacing

- **Before:** quiet vigilance as the first cold nights appear on the watch.
- **During:** a tense evening choosing which fields to protect, then a held breath as the night passes.
- **After:** relief when the receipt says protected, and fair grief when the band was colder than expected — all honest.
- **Peak and ending:** the night receipt is the peak; the harvest grade is the ending. Remove helplessness: there is always a choice, even if only a priority choice.

## Juice and feedback moments

- **Forecast low drops into frost range** (level 1): chip turns to a frost icon with text and band, no alarm; reduced motion: static; sound: none.
- **Night receipt** (level 2): each field's line settles to protected or lost in order; reduced motion: all at once; sound: one soft cold-wind hush, opt-in.
- **Protection succeeds** (level 3, earned): stand stays green and capacity empties with one fill animation; reduced motion: final state; sound: one quiet relief note, opt-in.
- **Harvest grade posts** (level 2): grade chip lands on its final letter and the price line updates.
- Decision surfaces stay at level 1 (`src/_astro/src/game/juice.ts:4-16`); never celebrate an unprotected loss.

## Open questions

- Which is more legible: a per-night band or one "frost risk" word with the band one layer down?
- Should the player be forced into the priority choice or allowed to cover none and accept the loss?
- How much should a structural buffer feel like an upgrade versus a location choice?
- Is the harvest-grade gate teachable before the player has sold a graded lot once?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Planting gate blocks or conditions a tender crop with reason and crop list reachable.
- [ ] Forecast lows show a band and estimate label; night receipt reports the observed outcome.
- [ ] Arming shows cost and capacity; exhaustion forces an explicit priority choice.
- [ ] Harvest preview shows grade and price with and without frost before committing.
- [ ] Structural buffer effect is bounded and stated on the receipt.
- [ ] Arming ends in an in-dialog receipt with fields, capacity before→after and cost, separate from the night receipt.
- [ ] Field picker shows crop, acreage and hardiness; method picker shows cost; no id typed and no raw tool name.
- [ ] Unavailable hardiness reads `not published`, never zero; disabled methods state their reason.
- [ ] At 360 px the dialog has no overflow, is axe serious/critical clean and Escape returns focus to the watch card.
- [ ] A test names the behaviour: capacity exhaustion forces an explicit priority choice before Review.

## Core dependencies (out of scope)

- Frost kill, harvest-grade gating, hardiness values and protection outcomes are engine calibration; the UI displays them and does not recompute them.
- Whether the field buffer is packaged into the harvest gate is engine behavior; the UI reports the settled grade.
- Protection capacity and per-night arm limits are engine rules; the UI shows them but cannot raise them.
- Forecast uncertainty is engine weather data; the UI always shows a band and never a false precise low.
