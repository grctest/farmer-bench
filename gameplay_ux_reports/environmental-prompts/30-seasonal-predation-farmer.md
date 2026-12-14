# Seasonal predation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/30-seasonal-predation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has a rich seasonal predation model, publishes a per-herd risk band, protection effect and recovery path, and raises attributed alerts, but no dashboard component consumes the band, exposure or shelter status, so the player only sees a kill as an alert after it happens.

## What the prompt asks for

- A predation card with the calendar day and season, the predator band, herd exposure and housing/hygiene status together.
- Named band levels with the animals most exposed, sourced from seeded seasonal bands and predator profiles.
- Introduction events (fox raid, wildlife) as visible cards that change the risk, not hidden modifiers.
- Night shelter, barn hygiene and fencing as real work orders that change exposure, with cost and duration shown.
- Every morning loss attributed by cause with the event that drove it.
- A year recap of losses against the calendar bands.
- Warnings for a rising band, an introduction event, an unsheltered herd in a high band, and falling hygiene.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Predation card: season, band, exposure, shelter, hygiene | no | no | no | `observe-views.ts:3648-3664` publishes `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak`; no component reads them |
| Named band levels and most-exposed animals | no | partial | no | `predation.ts:441-458` defines low/medium/high with cutoffs; the band exists only in tool output |
| Introduction events as visible cards | partial | partial | no | `predation.ts` models per-herd events and `predationAlerts` names kills and injuries; they surface only as alert text inside the herd health tab (`animals-desk.tsx:460-480`) |
| Shelter, hygiene, fencing as real actions with cost/duration | partial | partial | no | `manage_predation` (`registry/predation.ts:27-32`) installs electric fence, night penning, lighting, trap; `animal-care.ts`/housing handles bedding and cleaning; no cost or duration preview is in the UI |
| Nightly loss attributed by cause | partial | partial | no | Kill and injury alerts name the predator (`predation.ts:1148-1166`); no morning loss list exists and no journal receipt is linked |
| Year recap of losses against bands | no | no | no | `season-recap.ts:295-303` has no predation section |
| Warnings: band rising, introduction, unsheltered herd, hygiene falling | partial | partial | no | Bedding, pest, hygiene-overdue, carcass-deadline and kill alerts exist in `predation.ts:1104-1170`; the band itself never warns |

Legend: yes = the requirement is fully served today; partial = some raw capability exists but not the player-facing experience; no = nothing in the dashboard serves it.

## Gaps

- `predationRiskBand` and `predationProtectionPct` are projected per herd (`observe-views.ts:3658-3660`) but no astro module references predation at all; the work is invisible until a kill alert fires.
- `daysToPeak` is published (`:3661`), so the calendar warning the prompt wants is one render away, but nothing shows it.
- `predationRecoverySteps` are codes with no labels; the player cannot follow "re-read the risk band after each step" without a UI.
- Housing capacity is shown (`animals-desk.tsx:999-1034`), but shelter quality, occupancy by herd and hygiene band are not; `herd-plan.ts:218-226` shows only headroom.
- Introduction events have no card; a kill appears as one alert line inside a herd tab, with no multiplier, affected herds or night context.
- No morning loss list: the alerts carry the last three events (`predation.ts:1148`), but there is no per-morning attribution surface.
- The calendar strip exists (`season-journey.tsx:11-36`) but carries no band changes or next high-risk window.
- No year recap of losses against bands.

## Proposed UX

- **Predation card (Animals desk):** header "Day 92 · spring" with a band gauge (Low / Medium / High), the herd exposure in words ("Ewe flock - exposed on open pasture - 1.2% nightly"), and shelter status ("Night shelter: none assigned"). The gauge level is text plus icon, never color alone.
- **Housing panel:** barns with capacity, occupants, shelter quality and hygiene band; an unassigned herd row offers "Assign night shelter" with a cost preview.
- **Introduction event card:** "Fox raid on the south paddock - night 91 - risk x1.4 for the next 5 nights - affects Ewe flock, Lamb group." It appears once, with a dismiss that keeps it in history.
- **Nightly loss list:** every morning, "2 lambs lost - fox - no night shelter - fence at 40% condition" with a link to the night record and the one action that would have prevented it.
- **Recovery steps panel:** the engine's recovery codes rendered as an ordered checklist ("clear carcasses", "raise bedding", "install controls") with the band re-read after each.
- **Calendar strip overlay:** band changes marked on the year ribbon and the next high-risk window highlighted from `daysToPeak`.
- **Year recap addition:** losses by cause against the calendar bands, guarded versus unguarded nights.
- **Empty state:** "Quiet season so far. The predation card rises as the band changes."

Primary flow: band rises -> predation card -> housing panel -> night shelter -> preview cost and nights covered -> confirm -> next morning "no losses" and the exposure value settles. Failure flow: kill alert -> nightly loss list -> attributed cause -> the enabling action is one click away.

## Data and server needs

- Project the full predation risk view into `TurnContext.herds`: band, nightly risk percent, predator id/label, days to peak, protection percent, controls with efficacy, guardian efficacy, uncollected carcasses and recovery steps (`predation.ts:647-690`).
- Add shelter assignment, hygiene band and bedding condition to the herd/housing projection (`predation.ts` state fields such as `beddingConditionPct`, `lastHygieneDay`).
- Project the last night's kills and injuries with their event ids so the morning list can be built (`herd.predation.events`).
- Add `manage_predation` actions and `move_herd` to `action-catalog.ts` so they appear as guided verbs with herd prefill.
- Extend `PreviewResult` (`protocol.ts:1221-1228`) with shelter cost, nights covered and the expected band after the action.
- Add a predation block to the season recap input (`season-recap.ts:295-303`).

## Accessibility

- Keyboard path: predation card -> housing panel -> shelter dialog -> confirm; focus returns to the gauge.
- The band and exposure use named levels and icons, not only amber or red.
- Animals, cost and loss counts use tabular figures; forecasts are labeled.
- Reduced motion: the gauge snaps to its level; moving shadows and eyes in the dark are decorative and default off.
- Plain words: "predator band", "exposure", "introduction" and "hygiene band" get one glossary line each.

## Player mental model and learnability

- **Prerequisites:** predators are more active in some seasons, shelter protects animals, and disease spreads in dirty housing.
- **Likely misconception:** that the risk is random. Students will miss that it follows seeded bands and introductions; the calendar strip and event cards exist to show the pattern.
- **First success:** sheltering a herd before a high-band night and seeing zero losses in the morning.
- **Teaching order:** band -> exposure -> shelter -> hygiene -> introductions -> losses, learned through one season.
- **Safe practice:** practice mode with a small herd; shelter is a nightly choice and fencing can be previewed.

## Usability risks

- **Two risk projections disagree on screen** - prevention: one published risk figure per screen with a source label; recovery: the detail explains any difference between the summary and the herd view.
- **A loss is unattributed** - prevention: every morning loss names its cause and event; recovery: the history links to the night's record.
- **Shelter is assumed to be permanent** - prevention: nightly duration and cost in the confirmation; recovery: the card shows the nights covered.
- **The band is read as certain** - prevention: the band is a seasonal likelihood, labeled as such; recovery: the calendar shows the seeded pattern and the actual outcomes so far.

## Emotional experience and pacing

- **Before:** watchful - the season is turning.
- **During:** protective tension on high-band nights, then a check in the morning.
- **After:** relief when the herd is safe, and a sober attribution when it is not.
- **Peak and ending:** the peak is the first high-band night held without loss; the ending is the year recap. Remove jump-scare: the risk is forecast, not ambush.

## Juice and feedback moments

- **Band rises** (level 1): the gauge steps up with the named level and the next window marked; reduced motion: level changes in place; sound: none.
- **Night shelter holds** (level 2): the morning card reads "no losses" and the exposure value settles; reduced motion: static card; sound: a soft morning bird, opt-in.
- **Introduction event** (level 2): the event card slides in with the cause and the affected herds, once; reduced motion: static card; sound: one low alert note, opt-in.
- **Year recap** (level 3): losses by cause count up against the calendar bands, once; reduced motion: static recap; sound: a quiet, grounded tone, opt-in.

## Open questions

- Should the predator band be shown as a single gauge or per species?
- How much of the loss should be explained the next morning versus at the recap?
- Is fencing better taught as a long-term investment or a nightly stopgap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The predation card shows the season, band, exposure and shelter status together.
- [ ] An introduction event names its multiplier and the herds it affects.
- [ ] Night shelter shows cost and duration and changes the exposure value.
- [ ] Every morning loss names its cause and the event behind it.
- [ ] The recap compares losses against the calendar bands.

## Core dependencies (out of scope)

- Predation risk, predator profiles, the introduction multiplier, hygiene and nightly loss settlement are engine behaviour (`predation.ts`); the UI displays them.
- The nightly herd pass owns losses and injuries; the UI attributes and reports them.
- The seeded seasonal bands come from the engine's calendar; the UI shows them as likelihoods.
- Recovery-step meanings are engine codes; the UI can label them, but the sequence itself stays authoritative in the engine.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `predationRiskBand` and `predationProtectionPct` are projected per herd (`observe-views.ts:3658-3660`) but no astro module references predation at all; the work is invisible until a kill alert fires.
  - `daysToPeak` is published (`:3661`), so the calendar warning the prompt wants is one render away, but nothing shows it.
  - `predationRecoverySteps` are codes with no labels; the player cannot follow "re-read the risk band after each step" without a UI.
  - Housing capacity is shown (`animals-desk.tsx:999-1034`), but shelter quality, occupancy by herd and hygiene band are not; `herd-plan.ts:218-226` shows only headroom.
  - Introduction events have no card; a kill appears as one alert line inside a herd tab, with no multiplier, affected herds or night context.
  - No morning loss list: the alerts carry the last three events (`predation.ts:1148`), but there is no per-morning attribution surface.
  - The calendar strip exists (`season-journey.tsx:11-36`) but carries no band changes or next high-risk window.
  - No year recap of losses against bands.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
