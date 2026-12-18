# Neighbour creek (Cedar Creek) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-17-neighbour-creek.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - Cedar Creek exists as a water-body neighbour and the engine enforces class-aware manure setbacks and a 30 m water gate, and the manure wizard previews a typed setback. But the field distances the simulation already holds are not projected to the player, the typed buffer never reaches the applying tool, the client's flat 30 m rule can disagree with the engine's water class, and there is no creek card or map band. None of the prior gaps has been fixed: the wizard still asks the player to type distances, `Apply anyway` still commits a breach, and the aftermath is still one red sentence. A small addition this run is that `apply_manure` now names optional `water_class` and `permanent_vegetated_buffer_ft` inputs in its own schema, but the client neither publishes the field's class nor sends a planned buffer.

## What the prompt asks for

- Water setbacks as a visible, enforced rule, not a surprise rejection.
- The creek's location, distance and buffer on the map and in every relevant action.
- Manure and spray decisions that are water-aware.
- Standing and water-quality consequences that are legible.
- A working counterparty key, not a character with a persona.
- Guided Farm: the Cedar Creek card, the water body and setback band on the map, manure and spray planners, water-rights notes. Manual: community, water and application tools. AI cockpit: a water-setback view with gate result, distance and standing effects.
- The loop: notice (`Near Cedar Creek: setback applies`) -> adjust field, rate, buffer or timing -> confirm with distance, required setback and pass/block -> see the result and the creek record -> recover from a complaint or keep the buffer.
- A setback control that recalculates the gate, and a field picker that names each field's distance to the creek and marks the ones inside the setback.
- Before commitment: the exact check, the distance, and what changes when the buffer moves.
- Warnings for a short setback and high post-rain runoff risk.
- After commitment: the result, any standing delta and a journal line; a blocked application is non-destructive and consumes no input.
- An in-dialog receipt for a passed or refused application with the inputs used (or none) and `Try another field`.
- Unlocks: creek on the map, the setback explainer, complaint repair, then water rights, curtailment and water-quality programs.
- Recovery: blocked setback (Adjust, Change field), runoff complaint (Respond, Add buffer, Review storage), missing key, standing collapse.
- No automatic buffer override; automation applies only within the gate.
- Accessibility: number plus map band, player units, icon-plus-text gate rows, a list equivalent for the map, no water animation under reduced motion, plain complaint language.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Creek card: `Cedar Creek, water body`, 0.4 km south, standing, plain setback note | partial | partial | no | Record exists (`catalog/data/community/neighbours.json:39-49`); the row shows id, label, score and a risk badge (`neighbours-desk.tsx:177-198`); selected fields print generically (`neighbours-desk.tsx:205-235`); the counterparty row drops name, distance, bearing and water-body (`counterparty-plan.ts:105-132`) |
| Map with water line and setback band | no | no | no | The Farmstead board draws fields, herds, buildings and the apiary only (`farm-board.tsx:475-495`) |
| Application gate row inside manure and spray dialogs with distance and required setback | partial | partial | no | Manure wizard asks for typed water/house metres and checks them (`manure-spread-wizard.tsx:59-96,290-334`; `manure-plan.ts:397-421`), blocking the preview when short (`manure-plan.ts:537-560`); no creek name and no spray-side row; the field line is an aggregate drift code (`field-desk.tsx:1302-1315`) |
| The entered setback affects the real application | no | no | no | `apply_manure` re-checks `field.distanceToWaterM` from state; its schema has no buffer argument, only optional `water_class`, `permanent_vegetated_buffer_ft`, snow/frozen/variance inputs (`manure.ts:559-592,846`); the wizard carries the typed value only if the tool exposes `buffer_m` (`manure-plan.ts:429-453`) |
| Distance and water class visible before the form | no | no | no | `distanceToWaterM` exists in engine field state (`crop-zone-commit.ts:1344-1346`; `manure-storage.ts:1014-1016`) but is absent from the client field projection; the wizard itself says the field record does not publish setbacks (`manure-spread-wizard.tsx:315-319`) |
| Adjust setback and watch the gate recompute | partial | partial | no | Only the client-side check recomputes from typed numbers (`manure-spread-wizard.tsx:84-96`); no engine-backed gate row |
| Complaint history (runoff, odour, drift) with responses | partial | partial | no | Causes and linked history (`counterparty-panel.tsx:218-279`; `counterparty-plan.ts:367-429`); chain map (`history-desk.tsx:817-922`); `respond_to_complaint` needs a complaint id the form does not offer (`input-schema-fallbacks.ts:215-221`) |
| Water-rights card: right, limits, curtailment | partial | partial | no | The Water desk lists rights with limits, usage, curtailment and renewals (`water-desk.tsx:214-273`); the creek is classified only as a generic river source (`water-plan.ts:102-122`) and is not linked to the right |
| Blocked application is non-destructive | partial | partial | no | The preview blocks before submit (`manure-spread-wizard.tsx:113-117`), but `Apply anyway` commits a breach (`manure-spread-wizard.tsx:356-372`) allowed by the engine with reduced efficacy and a violation (`manure.ts:538-592,846`) |
| Post-application setback result | partial | partial | no | The Manure desk flags a breached setback on the last application (`manure-desk.tsx:664-668`); no distance, requirement, efficacy loss or standing delta |
| Empty state | no | no | no | No creek-specific surface exists |

Legend: yes = the mode exposes the task end to end and legibly; partial = a generic or incomplete affordance exists; no = absent from that mode; n/a = the mode has no surface for it.

## Gaps

Prior gaps were re-checked one by one against the current code; all remain open unless marked otherwise, and new findings are marked (new).

- **The creek is a raw row.** `waterBody`, distance and bearing are on the neighbour (`community-state.ts:20-29`) but nothing frames it as water; the counterparty row keeps only kind, role and standing (`counterparty-plan.ts:105-132`).
- **The client does not know where the water is.** The player types distances the simulation already holds, because `distanceToWaterM` is never projected (`manure-spread-wizard.tsx:83-96`, `:315-319`).
- **The typed buffer is theatre for the engine.** `apply_manure` reads state distances, not a `buffer_m` argument (`manure.ts:559-592`), so a green preview can still record `setback_unknown` or a breach.
- **The client rule under-reads the real requirement.** `setbackChecks` uses a flat 30 m water minimum (`manure-plan.ts:405`), while the engine requires 60.96 m for high-quality water and 243.84 m for Outstanding Iowa Waters (`manure-application.ts:559-628`).
- **The spray side has no creek row.** `waterSetbackGate` returns the creek id, distance, required metres and a violation code (`community.ts:916-952`), but only the drift-risk path calls it (`community.ts:1904-1952`) and no screen presents it.
- **The override conflicts with the prompt's hard gate.** `Apply anyway` commits a breach (`manure-spread-wizard.tsx:356-372`); the engine policy is free will with fines (`manure.ts:538-592,846`).
- **Complaint response is not reachable from the cause.** The form lists neighbour ids rather than the complaint id (`input-schema-fallbacks.ts:215-221`).
- **Aftermath is one red sentence.** No distance, no requirement, no efficacy, no standing (`manure-desk.tsx:664-668`).
- (new) `apply_manure` now advertises `water_class` and `permanent_vegetated_buffer_ft` as optional inputs (`manure.ts:846`), but the client never publishes the field's actual water class or buffer, so the player cannot supply them honestly and the wizard's flat 30 m check still disagrees with the engine's class-aware requirement.
- (new) `setback_unknown` and `setback_breach:*` still have no plain-language copy; only `WATER_SETBACK_VIOLATION` is mapped (`language.ts:157-158`).

## Proposed UX

- **Creek card** in Neighbours: `Cedar Creek`, `Water body`, `0.4 km south`, standing chip, and `Water setbacks apply to manure and spray near this line.` Buttons `Setback`, `Complaints`, `Water rights`.
- **Map row:** a water line across the south edge, a setback band at the required distance, the fields that touch it, and a wind arrow during spray planning; a list repeats `Field F-3 · 18 m from water · 30 m required · blocked`.
- **Engine-backed gate row** in the manure and spray dialogs: `Cedar Creek · 18 m · 30 m required` with `Blocked` or `Pass`, a water-class line when the requirement is higher (`High-quality water: 61 m required`), and `Adjust buffer` / `Change field` that recompute against the real field distance.
- **Honest override:** if the engine keeps allowing a breach, the row says `Applying anyway cuts efficacy to 50%, records a violation and can drop standing`, and the confirm needs an explicit acknowledgement; the no-bypass rule is shown as a policy question, not silently enforced in the client.
- **Complaint card:** `Runoff complaint · day 182 · standing -5`, the cause in plain words, and `Respond ($X)`, `Add buffer`, `Review storage`; the form is prefilled with the complaint id.
- **Water-rights card** ties the right to its source and the creek, with limits, usage, curtailment and expiry.
- **Aftermath line:** `Applied 10 t to F-3 · setback 18/30 m · efficacy 50% · violation recorded · standing -5`, linked to the application record.
- **Empty state:** `No interactions yet. Applications near the creek will apply the water setback.`
- **Primary flow:** find Cedar Creek -> start a manure application on a near-creek field -> the gate row shows blocked with the distance -> widen the buffer or change field -> the row flips to pass -> apply -> the aftermath line records the result -> a complaint later opens the repair card.

## Data and server needs

- Project `distanceToWaterM`, `waterClass`, `permanentVegetatedBufferFt` and `distanceToHouseM` into the client field view; the engine already holds them (`crop-zone-commit.ts:1344-1346`; `manure-storage.ts:1014-1016`; `manure-application.ts:559-628`).
- Expose the published `waterSetbackGate` (`community.ts:916-952`) as a pre-flight row, or wire `get_drift_risk` (`community.ts:1904-1952`) into the spray dialog as a read-only check.
- Make the manure preview call the same `manureSetbackCheck` (`manure-application.ts:646-692`) as `apply_manure`, not a client constant.
- Publish complaint ids on the notice record and offer them to `respond_to_complaint` (`input-schema-fallbacks.ts:215-221`).
- Add plain-sentence copy for `setback_unknown`, `setback_breach:*` and the complaint codes beside the existing `WATER_SETBACK_VIOLATION` (`language.ts:157-158`).
- The creek catalog entry already exists (`neighbours.json:39-49`); no new entity is needed.

## Accessibility

- The setback is a number in the player's unit setting plus a map band, never colour alone.
- Gate rows pair an icon with `Pass` or `Blocked` text and both distances.
- The map has a list equivalent of fields and their setback status.
- Reduced motion removes water animation; numbers stay.
- Complaint dialogs explain the complaint kind before the response options.
- Every money and distance value carries its unit; the gate row's accessible name matches its visible text.
- At 360 px the application dialog stacks with no horizontal overflow; field and setback controls keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student can read a Neighbours card and a field map, and knows an application has a field, a rate and a buffer.
- **Likely misconception:** the creek is scenery, not a counterparty. The card must say `Water body - setback applies` and draw the band before the first application.
- **First success:** apply away from the creek, then widen the buffer on a near-creek field and watch the gate row flip from blocked to pass with the distance shown.
- **Teaching order:** find Cedar Creek, meet the setback in one blocked application, adjust the buffer or field, respond to a complaint, then water rights.
- **Safe practice:** the dialog previews the gate without consuming inputs, so a blocked attempt costs nothing and can be retried.

## Usability risks

- **Applying inside the setback without noticing** - prevention: the gate row sits in the dialog with distance and requirement; recovery: `Adjust` or `Change field` keeps the product and rate.
- **Trusting a client-side pass the engine will refuse** - prevention: one engine check powers both, and the class-aware requirement is shown; recovery: the aftermath line explains the recorded violation.
- **Reading a standing drop as a random penalty** - prevention: the creek card lists the cause beside the delta; recovery: `Respond`, `Add buffer` or `Review storage`.
- **Trusting the map band alone for distance** - prevention: the distance is written beside the band; recovery: the gate row recomputes as the buffer changes.
- **Assuming `Apply anyway` is safe** - prevention: the override states the efficacy loss, violation and standing risk; recovery: the aftermath line links the record.

## Emotional experience and pacing

- **Before:** mild worry - is this field too close to the water?
- **During:** careful adjustment; a blocked row should feel like a guardrail, not a scolding.
- **After:** responsibility satisfied when an application passes with buffer to spare, or resolve when a complaint is answered.
- **Peak and ending:** the first passed gate on a near-creek field is the peak; the complaint reply that restores standing is the ending. Remove shame - a block is a rule, not a failure.

## Juice and feedback moments

- **Setback gate row** (level 1): a pass or blocked icon, the distance and the required setback; reduced motion: same; sound: none.
- **Buffer control** (level 1): the number updates while the band widens or narrows; reduced motion: number only; sound: none.
- **Complaint resolved** (level 2): the standing band ticks up once with the reason line; reduced motion: static band with the delta text; sound: none.

## Open questions

- Do students read `water body` as a relationship, or do they need a visible agency or contact behind the creek card?
- Is a hard block at the gate clearer than a warning with an override, given that the engine currently allows the breach?
- How often should post-rain runoff risk move the gate, and does that teach or just annoy?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student applying manure near the creek sees the setback requirement before committing.
- [ ] A blocked application names the creek, the distance and the fix.
- [ ] Standing changes are visible with a reason.
- [ ] The water body is a counterparty with a working relationship, not a persona.
- [ ] No application near water can bypass the gate.
- [ ] No raw tool name, JSON or water-body id appears on the creek card; it says `Cedar Creek, water body - setback applies`.
- [ ] Buffer and field values are bounded, unit-labelled, and the required setback is shown beside the chosen buffer.
- [ ] The summary restates field, rate, buffer, distance and gate result before confirm, and a pass or refusal ends in an in-dialog receipt.
- [ ] A refused application states `No inputs used` and keeps the entered values for a retry.
- [ ] At 360 px the dialog does not overflow, axe is clean of serious/critical violations, and a test names the setback gate block.

## Core dependencies (out of scope)

- Setback distances, runoff and drift risk, standing deltas, water-right limits and curtailment are engine rules (`manure-application.ts:559-692`; `community.ts:916-1029`; `water-rights.ts`); the UX shows them.
- The creek catalog entry (0.4 km south, water-body flag) is catalog data (`neighbours.json:39-49`); the UX reads it.
- A hard no-bypass gate is an engine policy change; today a breach is allowed with a fine and a recorded violation.
