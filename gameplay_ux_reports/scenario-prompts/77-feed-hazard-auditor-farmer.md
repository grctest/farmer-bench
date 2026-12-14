# Feed-hazard auditor farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/77-feed-hazard-auditor-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - storage lots already show moisture, wet holding, heating and a mycotoxin index, and the feed path assays each lot and refuses hazardous feed, but there is no Feed-safety board, active-lot card, hazard refusal card or recovery drawer, and a refusal reads as a generic "Precondition failed".

## What the prompt asks for

- See the feed before it is fed: active lot, ration components, reserve quality, moisture, wet-holding clock, mycotoxin index and spoilage warnings.
- Trigger hazards honestly: dangerous ingredients, abrupt ration switches, species cross-use and copper mismatch produce specific outcomes, never silent acceptance.
- See the cuts: feed-time penalties and the Night downgrade reaching health, dairy dumps and named notices through persisted feed state.
- Watch condition and mortality across ticks, visible before irreversible head loss.
- Recover for real: pick a safe lot, reformulate a TMR, or dry/aerate stored grain - and know whether a true quarantine exists rather than treating a notice as one.
- Follow the mycotoxin path: wet holding, silo heating, spoilage, sample-grade suspicion, stored-quality aging and feed versus sale quality.
- Judge the year: avoided health and mortality losses against mitigation and disposal costs, with technical support separate from economic viability.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Active-lot card with moisture, wet days, mold, mycotoxin, species fit | partial | partial | partial | The Storage desk lists lots with moisture, `wetHoldingHours` and `mycotoxinRiskIndex` (`src/_astro/src/components/game/storage-desk.tsx:340-450`); `lot-quality.ts` formats them (`src/_astro/src/game/lot-quality.ts:149-167,261-297`); species fit and a feed entry point are absent |
| Assay shown before any feed | partial | partial | no | `feedSafetyAssay` derives safe/suspect/contaminated from persisted lot state (`src/farmbench/engine/livestock-depth.ts:467-505`); the feed path reads it (`src/farmbench/tools/livestock/registry-livestock.ts:697-718`); it appears to the player only inside a refusal's raw details |
| Hazard refusal names the hazard, assay, why, tools, "nothing fed" | partial | partial | partial | Refusal returns `PRECONDITION_FAILED` with `rejectionCode: FEED_HAZARD_REFUSED`, hazard, assay and enabling action (`src/farmbench/tools/livestock/registry-livestock.ts:725-745`); `OutcomeBanner` explains only the top-level code (`src/_astro/src/components/game/outcome-banner.tsx:179-191`) and `language.ts` has no feed entries (`src/_astro/src/game/language.ts:3-30`) |
| Trigger hazards honestly: ingredient, abrupt switch, cross-use, copper | partial | partial | partial | `assessFeedHazard` names mycotoxin, copper, acidosis and cross-use (`src/farmbench/engine/livestock-ration.ts:391-451`); abrupt switch is `transitionDays < 7` (`src/farmbench/tools/livestock/registry-livestock.ts:680-690`); copper is assessed only when the hazard is allowed (`:746-760`) |
| See the cuts: feed penalty, dairy dump, named notice | partial | partial | partial | First-night notice builder (`src/farmbench/engine/livestock-depth.ts:116-150`); health penalty and value factor (`src/farmbench/engine/livestock-ration.ts:397-412`); no player-facing cause card |
| Condition and mortality visible before head loss | partial | partial | partial | The condition gauge is on the herd Home tab (`src/_astro/src/components/game/animals-desk.tsx:355-382`); mortality shows only as a changed head count, with no pre-loss warning |
| Recover: safe lot, TMR, dry/aerate, real hold vs notice | partial | partial | partial | `manage_feed_safety` samples/holds/releases/disposes/replaces (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1289-1430`); `manage_storage` supports dry and aerate (`src/farmbench/tools/registry/storage.ts:2105-2106,2377-2381`); `mix_tmr` exists (`src/farmbench/tools/registry/inputs.ts:610`); no surface says `warning only - no hold` |
| Mycotoxin path and feed versus sale quality | partial | partial | partial | `v6.feedHazard` is computed (`src/farmbench/engine/observe.ts:502-536`) but never merged into the alert feed or a desk; storage lots carry the sale-side index (`src/_elysia/app/src/sessions/observation.ts:292-312`) |
| Health board: trend, dumps, named notices, first-night effect | partial | partial | partial | Herd alerts list matching messages (`src/_astro/src/game/herd-plan.ts:573-600`); no first-night feed effect card and no dump line |
| Storage risk panel with mitigation and cost | partial | partial | partial | Lots and risk badges are shown (`src/_astro/src/components/game/storage-desk.tsx:340-450`); mitigation opens only through the generic storage tools |
| Preview: lot, kg, assay, species fit, refusal, cost, health effect | partial | partial | no | Generic dry run and outcome banner (`src/_astro/src/components/game/action-dialog.tsx:145-151,249-357`); preview details are grouped in Manual only (`src/_astro/src/components/play/preview-ticket.tsx:110-180`) |
| Judge the year: avoided losses vs mitigation and disposal | no | no | no | No feed-safety section in the season recap; disposal posts an inventory/feed ledger line (`registry-livestock-followups.ts:1350-1385`) |
| Keyboard, non-colour risk, units, text assay with safe band, reduced motion | partial | no | no | Storage badges are text-backed (`storage-desk.tsx:340-360`); the mycotoxin gauge uses a display scale, not an engine threshold (`src/_astro/src/game/lot-quality.ts:292-299,370-371`); the glossary explains mycotoxin and TMR (`src/_astro/src/game/glossary.ts:134-139,199-205`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- There is no Feed-safety board in the Animals desk and no active-lot card; `feedSafetyAssay` and `HerdFeedQualityState` are never projected to a component (`src/farmbench/engine/observe.ts:1254-1356`).
- `v6.feedHazard` (quarantined lot ids plus their alerts) is computed but not merged into `allAlerts` or any desk view (`src/farmbench/engine/observe.ts:502-536` versus `src/farmbench/engine/observe-views.ts:4380-4410`), so a quarantined lot is invisible unless its record is opened.
- The Storage desk's hold line reads `hold`/`onHold`/`held` facts (`storage-desk.tsx:163,196-202`), while the lot state field is `quarantined` (`src/farmbench/engine/state/storage-state.ts:157`), which the storage projection does not publish (`src/_elysia/app/src/sessions/observation.ts:292-312`).
- The feed refusal's best content - hazard code, assay, mold risk, enabling action - sits in `details` that the Guided dialog does not render; only `enablingTool` surfaces (`src/_astro/src/components/game/outcome-banner.tsx:91-98,207-231`).
- The form exposes `moldRisk` and `transitionDays` as plain fields with no explanation that a caller label can only raise the assay verdict and that a switch under 7 days stamps acidosis (`registry-livestock.ts:680-718`).
- The mycotoxin gauge has no labelled safe band or source, so a number can be read as a settled threshold (`src/_astro/src/game/lot-quality.ts:292-299`).
- No cost comparison exists for a refusal-and-replace cycle versus feeding a risky lot.

## Proposed UX

- **Feed-safety card (Animals desk, above the herd board):** only at-risk herds and lots, one row each - herd, active lot, assay word, mold badge, wet `18h / 24h`, mycotoxin band, species fit - sorted by risk. A clean farm shows the empty state, not an empty table.
- **Active-lot card (herd page, Feed tab):** lot id, crop, moisture against the dry target, days in wet holding with its limit, mold badge with `assay: suspect`, mycotoxin index with band and source, species fit (`sheep - cattle mineral not allowed`), and one `Feed this lot` button.
- **Feed sheet:** lot picker where each option carries its assay chip; kg with the lot maximum; ration components; `Transition days` with an inline note `under 7 days = acidosis risk`; species fit; and a preview block - `Assay: suspect - health -2, value 70%` or `Refused: mycotoxin risk - nothing will be fed`. The confirm is disabled when the engine would refuse.
- **Hazard refusal card (after a refusal or in the preview):** the hazard name, the assay values, why it was refused, the enabling actions (`Pick another lot`, `Dry or aerate`, `Mix a TMR`, `Hold / release`), and `Nothing was fed` as a reassurance. A separate line says `This is a warning, not a hold` whenever no quarantine exists.
- **Recovery drawer:** safe lots, a TMR mixer, and storage actions with their projected moisture or heating result and cost, plus hold/release/dispose/replace for a suspect lot.
- **Health board:** condition trend, any dairy dump, named feed notices, and a first-night effect line (`Night 1: health -2, intake -8%`).
- **Empty state:** `No feed in the bunk. Select a stored lot to feed - the card shows its assay first.`
- **Primary flow:** notice the lot -> read the assay and species fit -> preview the feed -> refuse or feed -> read the first-night notice -> recover (another lot, TMR, dry/aerate) -> compare the season.

## Data and server needs

- Add a bounded `DeskViews.feedSafety` slice in `src/_elysia/app/src/protocol.ts:931-963`, built in `src/_elysia/app/src/sessions/observation.ts:610-653` from `v6.feedHazard`, the herd's active feed lot and the storage lot assay, capped per farm.
- Publish the active feed lot identity and assay on `HerdObservation` (or the new slice); `HerdState.feedLot` and `feedQuality` exist (`src/farmbench/engine/state/herd-state.ts:287,313`) but are not observed.
- Merge quarantined-lot alerts into the observation alert feed (`src/farmbench/engine/observe.ts:502-536` already builds them).
- Add the `quarantined` and `hazardAssay` fields to the storage lot projection (`src/_elysia/app/src/sessions/observation.ts:292-312`) so the Storage desk's existing hold line can read them.
- Render refusal `details` (hazard, assay, mold risk, enabling action) in the Guided outcome, and add plain-language entries for `FEED_HOLD`, `FEED_HAZARD_REFUSED` and `PRECONDITION_FAILED` (`src/_astro/src/game/language.ts:3-30`).
- Label the mycotoxin index as a display scale with its source, or publish the engine band if one exists.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`); lot and herd ids are player-visible.

## Accessibility

- Keyboard: board -> lot -> feed sheet -> confirm; the storage panel keeps focus trapped and restores it on close.
- No colour-only risk: mold, heating, hold and species fit each carry an icon and a word; the assay is text with the safe band stated.
- Units: kg, %, days, hours, index with its scale, $ - tabular figures.
- The refusal is announced politely and is also visible as text with no motion.
- Reduced motion removes gauge pulses and the refusal stamp animation; sound is opt-in.
- Plain copy: mycotoxin, wet holding, assay and TMR are explained on first use.

## Player mental model and learnability

- **Prerequisites:** feed can be spoiled or contaminated; animals get sick from bad feed; a stored lot ages.
- **Likely misconception:** "If it smells fine and the animals eat it, it is safe." Mold risk, mycotoxins and wet-holding time are invisible to the senses, so the active-lot card leads with assay values, not appearance, and the first refusal is explained.
- **First success:** refusing one bad lot and feeding a good one with no health loss.
- **Teaching order:** the assay, then a refusal, then a safe feed, then a first-night notice, then storage mitigation, then the mycotoxin path.
- **Safe practice:** a practice herd; inspection is free; a feed is previewed; nothing is fed without seeing the assay.

## Usability risks

- **A moldy lot is fed because it looks dry** - prevention: the assay and mold badge are on the card before the feed; recovery: the hazard card explains the penalty and the recovery.
- **A caller label is trusted over the assay** - prevention: the UI shows `your label: low; assay: high - assay used`; recovery: the journal records the assay.
- **A warning notice is treated as a quarantine** - prevention: the notice card says `warning only - no hold` when no hold exists; recovery: the real mitigation actions.
- **The mycotoxin index is read as a threshold** - prevention: always show the band and the source; recovery: the storage panel history.
- **An abrupt switch is committed without the transition warning** - prevention: the sheet flags `under 7 days` inline; recovery: a transition plan of 7 days or more.

## Emotional experience and pacing

- **Before:** cautious attention at the bunk.
- **During:** a sharp, satisfying refusal, or a careful reformulation.
- **After:** relief when the herd stays healthy; responsibility when a dump happens.
- **Peak and ending:** the first clean refusal-and-replace cycle is the peak; the season's avoided-loss summary is the ending. Remove the feeling of luck: every outcome traces to the assay and the choice.

## Juice and feedback moments

- **Hazard refused** (level 2): the feed sheet closes with a firm `Nothing fed` stamp and the reason; reduced motion: static stamp; sound: one low, decisive tone, opt-in.
- **Safe feed accepted** (level 1): the lot row ticks and the bunk fills; reduced motion: static; sound: none.
- **Storage mitigated** (level 2): the heating-risk bar drops to its new band; reduced motion: final bar; sound: none.
- **First-night notice** (level 2): a calm amber notice on the health board; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should the mycotoxin index be a single number, a band, or a lab-style report?
- How should a student learn that a warning is not a hold without being told in a wall of text?
- Is the recovery drawer better as a menu of actions or as a guided "make this lot safe" flow?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The active-lot assay is visible before any feed is confirmed.
- [ ] A risky lot is refused with a named hazard, assay values, unchanged state and enabling tools.
- [ ] A caller mold label can never erase an assay-derived hazard.
- [ ] A first-night health and mortality effect is observable before head loss.
- [ ] The UI never calls a notice a quarantine unless a real hold exists, and offers the real recovery actions.
- [ ] Storage risk is driven by persisted lot state, and the same truth governs feed and sale quality.
- [ ] The season summary separates avoided losses from mitigation costs and from technical support.

## Core dependencies (out of scope)

- Feed-safety assays, hazard detection on the Night pass, health factors, condition drift, mortality, storage aging, mycotoxin risk and sale-side spoilage are engine-owned; the UI displays their results.
- The hazard-lot alert already exists in `v6.feedHazard` but has no player-facing projection or alert-feed merge; adding the projection is frontend/server work, not a new engine rule.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Feed-safety board in the Animals desk and no active-lot card; `feedSafetyAssay` and `HerdFeedQualityState` are never projected to a component (`src/farmbench/engine/observe.ts:1254-1356`).
  - `v6.feedHazard` (quarantined lot ids plus their alerts) is computed but not merged into `allAlerts` or any desk view (`src/farmbench/engine/observe.ts:502-536` versus `src/farmbench/engine/observe-views.ts:4380-4410`), so a quarantined lot is invisible unless its record is opened.
  - The Storage desk's hold line reads `hold`/`onHold`/`held` facts (`storage-desk.tsx:163,196-202`), while the lot state field is `quarantined` (`src/farmbench/engine/state/storage-state.ts:157`), which the storage projection does not publish (`src/_elysia/app/src/sessions/observation.ts:292-312`).
  - The feed refusal's best content - hazard code, assay, mold risk, enabling action - sits in `details` that the Guided dialog does not render; only `enablingTool` surfaces (`src/_astro/src/components/game/outcome-banner.tsx:91-98,207-231`).
  - The form exposes `moldRisk` and `transitionDays` as plain fields with no explanation that a caller label can only raise the assay verdict and that a switch under 7 days stamps acidosis (`registry-livestock.ts:680-718`).
  - The mycotoxin gauge has no labelled safe band or source, so a number can be read as a settled threshold (`src/_astro/src/game/lot-quality.ts:292-299`).
  - No cost comparison exists for a refusal-and-replace cycle versus feeding a risky lot.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
