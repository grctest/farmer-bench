# Neighbour creek (Cedar Creek) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-17-neighbour-creek.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has a 30 m water-setback gate and water-class-aware manure setbacks, but the dashboard shows no Cedar Creek card, no setback band on the map, no gate row in the spray or manure dialogs, no complaint-response surface and no link from the Water desk; the guided manure wizard reads a capped generic field and never names the creek.

## What the prompt asks for

- Make water setbacks a visible, enforced rule rather than a surprise rejection.
- Show the creek's location, distance and buffer on the map and in every relevant action.
- Make manure and spray decisions water-aware.
- Make standing and water-quality consequences legible.
- Keep the interaction working: a water body is a counterparty key, not a character.
- Provide the Cedar Creek card ("Cedar Creek, water body", 0.4 km south, standing band, plain-language setback note).
- Draw the water line, the setback band and the fields that touch it on the map.
- Put a pass/blocked gate row with distance and required setback inside the manure and spray dialogs.
- Provide a complaint history (runoff, odour, drift) with responses, and a water-rights card.
- Provide the empty state "No interactions yet. Applications near the creek will apply the water setback."
- Before commitment: the exact setback check, the distance, and what changes if the buffer moves.
- Warn "Cedar Creek is 0.4 km south. The setback isn't met." and "Runoff risk is high after rain."
- After commitment: the application result, a standing delta when a complaint occurs, and a journal line.
- Keep a blocked application non-destructive: no input is consumed.
- Stage the teaching: creek on the map -> a blocked application -> adjust buffer or field -> respond to a complaint -> water rights.
- Recover from a blocked setback (Adjust, Change field), a runoff complaint (Respond, Add buffer, Review storage), an unreachable key (last known state) and a standing collapse (causes and repairs).
- Apply the gate to any operator or driver executing the job, with no automatic buffer override, and share standing bands with the rest of the game.
- Accessibility: setback as number and map band, player units, icon plus text, a list equivalent for the map, no water animation under reduced motion, plain-language complaint dialogs.
- Mental model: the student must first understand that the creek is a counterparty, not scenery.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cedar Creek card with distance, band and setback note | partial | partial | no | The creek is one generic neighbour record (`neighbours-desk.tsx:199-230`); `neighbours.json:40-49` holds the facts but no card names it or explains setbacks |
| Map water line, setback band and touching fields | no | no | no | `farm-board.tsx:118-157` is an acre-weighted treemap of fields, herds and buildings; no water feature or band is drawn |
| Gate row in the manure dialog | partial | partial | no | `manure-spread-wizard.tsx:85` builds `setbackChecks(fieldRecord)` and shows only warnings (`manure-plan.ts:287-292`) |
| Gate row in the spray dialog | no | no | no | Spray is generic (`action-catalog.ts:106-112`); the gate is returned only by `get_drift_risk` (`tools/registry/community.ts:1912`) |
| Adjust setback/buffer and see the gate recompute | no | no | no | No buffer control in either dialog; the engine reads field distance and water class (`manure-application.ts:598-640`) |
| Complaint history with responses | partial | partial | no | `respond_to_complaint` exists (`tools/registry/community.ts:1748-1830`); only a complaint count is shown (`neighbours-desk.tsx:128-133`) |
| Standing delta with a reason | partial | no | no | `counterparty-plan.ts:375-470` shows a score and warnings, never a signed delta or cause |
| Water-rights card | partial | partial | no | `water-desk.tsx:694-817` lists rights and renewals, but the creek is not a water record there (`:26`, `:310`) |
| Empty state for the creek | no | no | no | The directory's empty text is generic (`neighbours-desk.tsx:319-322`) |
| Blocked application is non-destructive | partial | partial | no | `/preview` dry-runs the call; the real `apply_manure` allows a setback breach with reduced efficacy (`manure.ts:594-596`) |
| AI cockpit water-setback view | no | no | partial | `decision-trace.ts:3-83` has no water or community domain; tool output shows as raw log lines |

## Gaps

- `src/farmbench/engine/community.ts:742-775` computes the water setback gate, but its only caller is `get_drift_risk` (`tools/registry/community.ts:1912`); no screen renders it, and neither `apply_manure` nor `spray_field` consults it.
- `src/farmbench/tools/registry/manure.ts:594-596` and `src/farmbench/engine/manure-application.ts:642-650` keep a breach committable with an efficacy cut ("free will with fines"), which contradicts the prompt's "no application near water can bypass the gate"; that is an engine policy decision, not a label.
- `src/_astro/src/components/game/manure-spread-wizard.tsx:60-65` reads the field from `context.records`, and `records.ts:125-165` caps each record at 14 scalar fields; `distanceToWaterM` sits at `field-state.ts:190`, past that cap, so the setback row is usually "unknown" even though `context.fields` carries the value.
- `src/_astro/src/game/manure-plan.ts:186-216` hardcodes a 30 m water/well and 90 m house rule, emits rows only when a field key matches /setback|distance|buffer/, and `:287-292` turns only `warn` rows into a sentence - there is no pass row, no required-versus-actual pair and no creek name.
- `src/_astro/src/components/game/water-desk.tsx:26` and `:310` filter on water, right, well, pond, ditch and similar kinds; the creek is a `neighbour` record, so the Water desk never shows it, and `water-plan.ts` has no setback reader (only source classification at `:119`).
- The complaint chain with neighbour, kind, day and standingDelta already exists in the observation (`observe.ts:2701-2713`) but is not projected, so no screen can list a runoff complaint or prefill `complaint_id` for `respond_to_complaint`.
- `src/_astro/src/game/language.ts:3-30` has no text for `WATER_SETBACK_VIOLATION`, `LABEL_VIOLATION` or `INVALID_COUNTERPARTY`, so the banner explains none of them (`outcome-banner.tsx:179-191`).
- No post-rain runoff advisory is surfaced anywhere, although the prompt treats it as a warning the player should see.

## Proposed UX

- **Cedar Creek card (Neighbours desk, water-body group):** "Cedar Creek · water body", "0.4 km south", "Standing 50 · Neutral", and the plain line "Water body - setbacks apply to manure and spray." An empty history says "No interactions yet. Applications near the creek will apply the water setback."
- **Setback gate row (shared component in the manure and spray dialogs):** a status icon plus "Water setback: 24 m of 30 m required - blocked" or "42 m - passes", the source name ("Cedar Creek") and the field. Changing the field or the buffer recomputes it live; the row is never colour-only.
- **Map setback band:** a water line for the creek at its bearing with a 30 m band, and a list equivalent under the map ("F-3: 24 m - inside", "F-7: 60 m - clear") for keyboard and screen-reader players.
- **Buffer control:** a slider plus a typed metre value with the player's unit setting; the band and the gate row update together, and a "why this number" line cites the water class (ordinary, high-quality, outstanding) and any vegetated buffer credit.
- **Runoff complaint card:** kind in plain words, day, standing delta, and Respond / Add buffer / Review storage; Respond opens the complaint picker rather than a raw id field.
- **Water-rights cross-link:** the creek card shows "Water right: WR-2 · 120 ML left · renews day 210" and links to the Water desk card.
- **Standing collapse panel:** band, causes (runoff, odour, drift) and repairs, rather than a bare number.
- **Primary flow:** a manure action says "Near Cedar Creek: setback applies" -> open the gate row -> widen the buffer or change the field -> the row flips from blocked to pass with both distances -> preview -> confirm -> the journal records the application.

## Data and server needs

- Project a typed `neighbours` slice (id, name, kind, distanceKm, bearing, waterBody, standing, band, complaints, lastInteractionDay) from `communityReport` (`engine/community.ts:476-528`) instead of relying on capped records (`records.ts:125-165`).
- Add the setback gate to the spray and manure `PreviewResult.details`: neighbourId, distanceM, requiredM, violation, code and enablingTool from `waterSetbackGate` (`engine/community.ts:742-775`).
- Expose `waterClass`, `permanentVegetatedBufferFt` and `distanceToWaterM` from the field projection so the row can explain the required number (`manure-application.ts:559-640`).
- Project the complaint chain (`observe.ts:2701-2713`) and prefill `complaint_id` in `respond_to_complaint`.
- Add `windDirectionDeg` to the weather projection (`protocol.ts:1152-1165`) for the spray gate's downwind check.
- Decide the engine policy for a hard block versus the current committable breach (`manure.ts:594-596`); the UX must state whichever is true.
- Link water-right records to the water-body counterparty so one card can cite the right, limit and curtailment.

## Accessibility

- The setback is always a number with a unit plus a band on the map; the band alone never carries the verdict.
- Distances use the player's unit setting everywhere, including the gate row and the complaint card.
- Gate rows pair an icon with the words "passes" or "blocked" and the required distance.
- The map has a list equivalent with one row per field and its setback status.
- Reduced motion removes any water animation; the numbers and the band outline remain.
- Complaint dialogs state the complaint kind in plain language before the response options.

## Player mental model and learnability

- **Prerequisites:** the student can read a Neighbours record and a field map, and knows an application has a field, a rate and a buffer.
- **Likely misconception:** the creek is scenery, not a counterparty. The creek card must say "water body - setback applies" and draw the band before the first application.
- **First success:** apply manure to a field away from the creek, then widen the buffer on a near-creek field and watch the gate row flip from blocked to pass with both distances shown.
- **Teaching order:** find Cedar Creek on the map -> meet the setback in one blocked application -> adjust the buffer or field -> respond to a complaint -> water rights.
- **Safe practice:** the preview runs the gate without consuming inputs, so a blocked attempt costs nothing and can be retried.

## Usability risks

- **Applying inside the setback without noticing** - prevention: the gate row sits in the dialog with both distances; recovery: Adjust or Change field keeps the product and rate values.
- **Reading a standing drop as a random penalty** - prevention: the creek card lists the cause (runoff, odour, drift) beside the delta; recovery: Respond, Add buffer or Review storage from the complaint card.
- **Trusting the map band alone for distance** - prevention: the distance is written in the player's unit beside the band; recovery: the gate row recomputes as the buffer changes.
- **Feeling scolded by a block** - prevention: neutral copy ("the setback is 6 m short") and no red shake; recovery: the two fix buttons stay in the row.
- **Trust risk: two setback numbers (30 m generic versus water-class 61 m)** - prevention: the row states which rule produced the number and why; recovery: the "why this number" line names the water class.

## Emotional experience and pacing

- **Before:** mild worry - "is this field too close to the water?".
- **During:** careful adjustment; a blocked row should feel like a guardrail, not a scolding.
- **After:** responsibility satisfied when an application passes with buffer to spare, or resolve when a complaint is answered.
- **Peak and ending:** the first passed gate on a near-creek field is the peak; the complaint reply that restores standing is the ending. Remove shame - a block is a rule, not a failure.

## Juice and feedback moments

- **Setback gate row** (level 1): the row shows a pass or blocked icon, the distance and the required setback; reduced motion: same; sound: none.
- **Buffer slider on the map** (level 1): the band widens or narrows while the numeric distance updates; reduced motion: number updates only; sound: none.
- **Complaint resolved** (level 2): the standing band ticks up once with the reason line; reduced motion: static band with the delta text; sound: none.

## Open questions

- Do students read "water body" as a relationship, or do they need a visible agency or contact behind the creek card?
- Is a hard block at the gate clearer than a warning with an override, given that no bypass is intended?
- How often should post-rain runoff risk move the gate before it stops teaching and starts annoying?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student applying manure near the creek sees the setback requirement before committing.
- [ ] A blocked application names the creek, the distance and the fix.
- [ ] Standing changes are visible with a reason.
- [ ] The water body is shown as a counterparty with a working relationship, not a persona.
- [ ] No application near water can bypass the gate (or the UI says plainly that it can).

## Core dependencies (out of scope)

- Setback distances, runoff and drift risk, standing deltas, water-right limits and curtailment are engine rules; the UX shows them.
- The creek catalog entry (0.4 km south, water-body flag) is catalog data; the UX reads it.
- Whether a near-water application is hard-blocked or allowed with a fine is an engine policy decision; the current engine allows it (`manure-application.ts:642-650`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - consult reply card
- **Still open** (this report's own Gaps):
  - `src/farmbench/engine/community.ts:742-775` computes the water setback gate, but its only caller is `get_drift_risk` (`tools/registry/community.ts:1912`); no screen renders it, and neither `apply_manure` nor `spray_field` consults it. - _likely addressed - verify_ (wave: "consult reply card")
  - `src/farmbench/tools/registry/manure.ts:594-596` and `src/farmbench/engine/manure-application.ts:642-650` keep a breach committable with an efficacy cut ("free will with fines"), which contradicts the prompt's "no application near water can bypass the gate"; that is an engine policy decision, not a label. - still open
  - `src/_astro/src/components/game/manure-spread-wizard.tsx:60-65` reads the field from `context.records`, and `records.ts:125-165` caps each record at 14 scalar fields; `distanceToWaterM` sits at `field-state.ts:190`, past that cap, so the setback row is usually "unknown" even though `context.fields` carries the value. - still open
  - `src/_astro/src/game/manure-plan.ts:186-216` hardcodes a 30 m water/well and 90 m house rule, emits rows only when a field key matches /setback|distance|buffer/, and `:287-292` turns only `warn` rows into a sentence - there is no pass row, no required-versus-actual pair and no creek name. - still open
  - `src/_astro/src/components/game/water-desk.tsx:26` and `:310` filter on water, right, well, pond, ditch and similar kinds; the creek is a `neighbour` record, so the Water desk never shows it, and `water-plan.ts` has no setback reader (only source classification at `:119`). - still open
  - The complaint chain with neighbour, kind, day and standingDelta already exists in the observation (`observe.ts:2701-2713`) but is not projected, so no screen can list a runoff complaint or prefill `complaint_id` for `respond_to_complaint`. - still open
  - `src/_astro/src/game/language.ts:3-30` has no text for `WATER_SETBACK_VIOLATION`, `LABEL_VIOLATION` or `INVALID_COUNTERPARTY`, so the banner explains none of them (`outcome-banner.tsx:179-191`). - still open
  - No post-rain runoff advisory is surfaced anywhere, although the prompt treats it as a warning the player should see. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
