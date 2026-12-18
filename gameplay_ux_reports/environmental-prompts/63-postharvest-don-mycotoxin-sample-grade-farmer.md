# Post-harvest DON and sample grade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on readings, not on the grade gate or the sale decision. The lot-quality module publishes most of the inputs: moisture with a projected value, wet-holding hours against a limit, a mycotoxin risk index and a sample-grade-suspected flag (`src/_astro/src/game/lot-quality.ts:94-189`), plus a bounded inspection gauge for the index on a 0-100 display scale with a 50 tone change (`:316-325`). The Storage desk turns `sampleGradeSuspected` and `wetHolding` into badges (`src/_astro/src/components/game/storage-desk.tsx:103-104,749-754,815-874`), the glossary defines Sample grade, Wet holding, Moisture gate, Grade and Dockage (`src/_astro/src/game/glossary.ts:132-153,582-585,918-922`), and language warns "Moisture and wet holding put this lot at mycotoxin risk. Dry it and test before sale" (`src/_astro/src/game/language.ts:326`). A sale gate flags sample grade as `warn` with "inspection may re-grade this lot" (`src/_astro/src/game/sale-estimate.ts:279-287`). What is missing: no lot card showing the index *inputs* together (moisture, temperature, wet hours, field DON), no threshold-forced sample grade at every outlet, no outlet comparison table, no cool/dry counterfactual, no bounded cool/dry dialog with live cost, and no in-dialog sale receipt with grade, dockage and index at sale. Worse, the moisture gate's remedy is the raw string `'manage_storage action:dry_batch'` (`sale-estimate.ts:264`) and `SaleGateBanner` renders `Next step: {block.remedy}` verbatim (`src/_astro/src/components/game/sale-gate-banner.tsx:83-86,116-118`) — a tool name on a player surface.

## What the prompt asks for

- A lot card with moisture, temperature, wet-holding hours, field DON risk and a bounded mycotoxin index with the sample-grade threshold marked.
- Field Fusarium risk carried from the growing season onto the lot.
- Index composed from moisture, temperature and hours from actual bin state, with inputs listed.
- Crossing the threshold forces sample grade at every outlet regardless of a caller label.
- Dockage reaching cash exactly once.
- A cool, dry counterfactual visible in history or comparison.
- Cool and dry dialogs with bounded, unit-labelled, defaulted targets and live fan/dryer cost.
- An outlet picker showing name, distance and sample-grain capacity; a side-by-side grade/net comparison with no escape from the gate.
- An in-dialog sale receipt with outlet, grade, test weight, dockage, net and index at sale, plus `Sell another outlet`.
- Holding-weather band with uncertainty beside the bin controls; readings labelled with source and time.
- Plain copy for DON, mycotoxin and sample grade; 360 px stacked meter and outlet table, 44 px targets, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Moisture, wet hours, mycotoxin index | partial | partial | partial | `src/_astro/src/game/lot-quality.ts:94-173` and `inspectionGauges` (`:316-325`); `storage-desk.tsx:749-754,870-874` shows wet-hours and sample-grade badges. |
| Temperature and field DON risk on lot card | no | no | no | `holdingTempC` exists in `storageLotPassport` (`lot-quality.ts:461-477`) but no DON field is projected to a card. |
| Index inputs listed together | no | no | no | `inspectionGauges` shows a bare 0-100 value (`lot-quality.ts:316-325`); no "24% moisture, 27 °C, 96 wet hours" line. |
| Sample-grade threshold (e.g. 70) marked | no | no | no | Gauge max is a display scale of 100 with a 50 tone change (`:320-323`), not the engine grade gate. |
| Threshold forces grade at every outlet | no | no | no | `sale-estimate.ts:279-287` only warns "inspection may re-grade"; no outlet-wide gate. |
| Dockage reaches cash once | partial | partial | partial | `lot-quality.ts:144-150` and `sale-estimate.ts:88-97` show dockage lines; no applied-once receipt. |
| Cool / dry bin controls with bounded targets | partial | partial | partial | `manage_storage` has `dry_batch` and `aerate` options and a bounded 8-25% target (`src/_astro/src/game/action-fields.ts:185-198,751-764`); no cool dialog or live fan cost. |
| Outlet comparison table | no | no | no | No outlet-comparison component; `buyerComparison` (`lot-quality.ts:345-367`) compares standing multipliers, not grade/dockage/net. |
| Sale preview with grade + dockage + net | partial | partial | partial | `grain-sale-wizard.tsx:123-205` previews and says final grade/dockage settle later; no side-by-side alternative. |
| In-dialog sale receipt with index at sale | partial | partial | partial | Generic `ToolReceipt` (`action-dialog.tsx:1043-1129`) has no index-at-sale or test-weight line. |
| Readings with source and time | partial | partial | partial | `lot-quality.ts:230-237` shows "Quote as of day N"; no sensor timestamp per index input. |
| Unavailable sensor shown honestly | partial | partial | partial | `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:209-219`) but is not used for a missing DON readout. |
| No raw tool name / id on sale surface | no | partial | partial | `sale-estimate.ts:264` + `sale-gate-banner.tsx:83-86,116-118` print a tool name; storage desk prints lot ids (`storage-desk.tsx:190,848`). |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls, below 44 px. |

## Gaps

- **The index has no inputs and no real threshold.** `lot-quality.ts:316-325` renders a 0-100 gauge with a 50 tone change on a "display scale"; the prompt's threshold gate and the three composing inputs are absent, so the number looks like a lab measurement with no explanation.
- **No field DON carrier.** `observation.ts:396-404` publishes a mycotoxin risk index, but no field-Fusarium or head-blight timing value reaches the lot card.
- **Sample grade is advisory, not enforced.** `sale-estimate.ts:279-287` says "inspection may re-grade"; there is no outlet-wide gate, no caller-label override check and no applied-once dockage.
- **No counterfactual.** Nothing compares a cool, dry bin to the current lot; `season-recap.ts:810-816` has no holding-loss panel.
- **No cool dialog with live cost.** `manage_storage` offers `aerate`/`dry_batch` and a moisture target (`action-fields.ts:751-764`) but no target-temperature stepper, fan picker or live cost.
- **No outlet picker or comparison.** `entity-options.ts:171` could build one, but the sale flow uses no outlet capacity data.
- **Raw tool name in player copy.** `sale-estimate.ts:264` + `sale-gate-banner.tsx:83-86,116-118` print `manage_storage action:dry_batch` verbatim.
- **Stale readouts not marked.** Wet-holding hours have no "as of" timestamp (`lot-quality.ts:159-173`), so a stale value reads as zero/current.
- **Raw ids.** Lot ids are printed in `font-mono` (`storage-desk.tsx:190,848`) instead of a named picker.

## Proposed UX

- **Rebuild the lot card around the index.** Show moisture %, holding °C, wet-holding hours with an `as-of` time, field DON risk as a band, and a bounded index meter with the engine threshold marked. Beneath it, list the three inputs ("24% moisture · 27 °C · 96 wet hours") and label the index `estimate from bin conditions`, not a lab test (`lot-quality.ts:316-325` gives the gauge shell).
- **Grade gate with an honest consequence.** When the index crosses the published threshold, show a sample-grade banner: "Sample grade: this lot is docked at every outlet until the index falls or the grain is blended." Keep a `Blend` path only if the engine supports it; otherwise say it is unavailable. The gate is server-authoritative — no caller label may clear it.
- **Cool and dry dialogs.** Reuse the action dialog (`src/_astro/src/components/game/action-dialog.tsx:115,477-524`): Cool has a fan picker labelled by airflow and a target-temperature stepper defaulted to the ambient-adjusted safe band; Dry has a bounded target-moisture input between the safe-storage line and current moisture. Both show cost updating live and a trend preview labelled estimate; Confirm posts a receipt.
- **Sale flow with visible deal.** Use an outlet picker showing name, distance and today's sample-grain capacity, with disabled outlets kept in the list and "no sample-grain capacity today" under them. Review lines up grade, dockage estimate and net beside the best alternative, and the sale closes on an in-dialog receipt — outlet, grade at sale, test weight, dockage, net price and index at sale stamped — with `Sell another outlet` before Done (`action-dialog.tsx:1043-1129`).
- **Counterfactual and history.** If the engine publishes a cool/dry counterfactual, show it in lot history; if not, say "counterfactual not published" rather than inventing a saving (`NotPublished`, `game-ui.tsx:209-219`). Add a holding-weather band with uncertainty beside the bin controls.
- **Tool-name cleanup.** Resolve `remedy` strings to catalogue action labels (`sale-estimate.ts:264`; `sale-gate-banner.tsx:83-86,116-118`) and use named lot/outlet pickers (`entity-options.ts:171`) so no raw tool name or id reaches the sale surface.
- **Empty state:** "No grain in the bin. Harvest fills the lot; the index appears with stored grain."

## Data and server needs

- Project into the saleable lot: `mycotoxinIndexInputs` (moisture, temperature, wet hours, field DON), `indexBasis: estimate`, `gradeThreshold`, `lastSensorReadAt`, `appliedOnce` and `counterfactualPublished`. The server already publishes `mycotoxinRiskIndex`, `sampleGradeSuspected` and `inspectionRecommended` (`observation.ts:396-404,524-529`).
- Publish a uniform grade gate for all outlets plus a dockage-applied-once flag through `src/_elysia/app/src/sessions/preview-details.ts:20-64`; keep seed redaction (`:8,30`).
- Publish outlet name, distance and sample-grain capacity so disabled options have a visible reason.
- Publish fan airflow, target-temperature band and live cost for the Cool dialog; never let the client compute the index or the grade.
- Replace remedy strings with action ids resolvable by `src/_astro/src/game/tool-labels.ts` and the catalogue (`sale-estimate.ts:264`).

## Accessibility

- Keyboard path: lot card → Sell → outlet picker → Review → Confirm → receipt → `Sell another outlet`; Escape closes and focus returns to the lot card (`action-dialog.tsx:264-285`).
- Index meter reads as "index 62 of 100, sample-grade threshold 70" with a text band; grade is a word + chip, never colour alone; moisture, °C, hours and money use tabular figures.
- Reduced motion: meter snaps to its value; no animation behind the sale preview (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: meter, three input lines and outlet comparison stack without horizontal scroll; outlet rows and buttons ≥44 px — current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the sale dialog open; grade word, meter band and banner names contain the visible grade word.
- Plain copy: DON, Mycotoxin and Sample grade are defined in the glossary (`src/_astro/src/game/glossary.ts:132-153`), but the index needs a plain "estimate from bin conditions" tooltip.

## Player mental model and learnability

- **Prerequisites:** wet warm grain can mould; mould can produce toxins; buyers discount suspect grain.
- **Likely misconception:** "The field was fine, so the bin is fine." The meter shows all three inputs so a clean field lot can still cross the line.
- **First success:** cooling a bin and watching the index trend flatten.
- **Teaching order:** lot → index inputs → threshold → sample grade → outlet comparison → counterfactual.
- **Safe practice:** Practice mode with a small lot and a forgiving threshold.

## Usability risks

- **Index read as a lab test** - prevention: label it an estimate from bin conditions with inputs and read time; recovery: settled grade at sale. Today it is an unlabelled 0-100 gauge (`lot-quality.ts:316-325`).
- **Sample grade blamed on the buyer** - prevention: banner names index and threshold; recovery: lot history shows the holding week.
- **Readout disagrees with the sensor** - prevention: show source and timestamp; recovery: unavailable state on missing read. No timestamp exists today.
- **Trust risk: spot price ignores the grade profile while the ticket uses it** - prevention: comparison uses the same grade for every outlet and flags a mismatch; recovery: ticket reconciles.
- **Outlet disabled with invisible reason** - prevention: keep listed with "no sample-grain capacity today"; recovery: journaled refusal and other outlets.
- **Wet-holding hours stop updating and look like zero** - prevention: show age ("as of 06:00 yesterday") and an unavailable chip; recovery: history shows last good read and gap.

## Emotional experience and pacing

- **Before:** wary confidence about a good harvest.
- **During:** slow dread as wet hours climb, then agency while cooling the bin; the sale dialog stays calm (level 1).
- **After:** relief at a saved grade or an honest lesson at the dock.
- **Peak and ending:** the peak is the sample-grade banner; the ending is the sale ticket. Remove the feeling that the number is arbitrary.
- Never celebrate a sample-grade sale; the dock is a cost, not a reward (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Index crosses the watch band** (level 2): meter shifts to amber with the input that moved; reduced motion: static band; sound: one low note, opt-in.
- **Bin cools** (level 2): temperature settles and index trend flattens; reduced motion: final numbers; sound: soft fan, opt-in.
- **Sale settles** (level 3): ticket posts line by line and net lands; reduced motion: all lines at once; sound: ledger click, opt-in.
- Count-ups end exactly on the settled value and can be skipped (juice theory §6.5, §10.3).

## Open questions

- Should a sample lot be blendable with a clean one, and at what cost — the engine contract currently exposes no blend verb.
- How precise should the index be: a band, or a number with a confidence interval?
- Should outlet comparison expose buyer-specific tolerances, or keep the gate uniform?
- Can an honest counterfactual be shown when no cool/dry run is published (`season-recap.ts:810-816`)?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The lot card shows moisture, temperature, wet hours, field DON and the index with inputs.
- [ ] Crossing the threshold forces sample grade at every outlet, regardless of a caller label.
- [ ] The sale ticket shows dockage and reaches cash once.
- [ ] A cool, dry counterfactual is visible or honestly marked unavailable.
- [ ] Readings are labelled with source and time; a missing sensor shows unavailable, not zero.
- [ ] No raw tool name, JSON or outlet id appears; the outlet is a picker with name, distance and capacity.
- [ ] Target moisture and temperature are bounded, unit-labelled and defaulted; fan cost updates live.
- [ ] The sale preview shows grade, dockage and net beside the best alternative before Confirm.
- [ ] The index is labelled an estimate everywhere with its inputs and read time.
- [ ] At 360 px the meter and comparison do not overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: a lot over the threshold is sample grade at every outlet and dockage reaches cash exactly once.

## Core dependencies (out of scope)

- The mycotoxin index, grade gate and dockage are engine quality and settlement rules; the UI compares them without recomputing.
- Field Fusarium risk comes from the engine's crop and pest model; the UI carries it onto the lot only if published.
- Outlet prices and grades are engine market data; a uniform outlet-wide gate needs an engine guarantee.
- The `quote_elevator_inspection` tool and `settle-elevator` contract are server-owned; a blend or test action does not exist in the current catalogue and adding one is a core change.
