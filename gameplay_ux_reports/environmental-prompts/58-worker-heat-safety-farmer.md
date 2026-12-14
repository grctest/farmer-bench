# Worker heat safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/58-worker-heat-safety-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - crew records show certifications, fatigue and injuries, and the engine models heat factors, PPE, strain and incident losses, but the dashboard has no safety desk: no heat band, no PPE coverage, no assignment gate and no incident record.

## What the prompt asks for

- A safety card with today's heat band and maximum temperature, crew certifications, PPE coverage and open incidents.
- Heat made visible: above 32 °C the injury factor rises and the card says so rather than hiding it in a rate.
- Strain shown as a cause: long repetitive work past six hours, PPE clamping the rate, and certification improving it.
- Assignment gates: an uncertified or unprotected assignment is refused with the missing requirement and the enabling action.
- Honest incident records: cash, hours and owner-workload loss booked and kept with a cause and a prevention note.
- Verified flags: forged certification or PPE claims are rejected and the desk shows the verified state.
- A week summary and an outcome read for a fixed hot week.
- An empty state and an accessible heat band that is word + icon + number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Safety card with heat band and crew stats | no | no | no | Heat factor is engine-only `safety-system.ts:70-76`; workers view has fatigue/certs but no heat `observe-views.ts:4040-4130` |
| Certifications and PPE coverage | partial | partial | no | Cert chips `workforce-panel.tsx:82-123`; cert ledger `people-desk.tsx:579-584`; PPE is not projected anywhere `labour-compliance.ts:231-250` |
| Strain as a cause | no | no | no | `workerStrainExposure` `safety-system.ts:42-67`; `get_worker_exposure` tool `labor.ts:2096-2140`, not referenced in the UI |
| Assignment gate with missing requirement | no | partial | no | `evaluateWorkSafety` `safety.ts:71-145`; generic refusal codes explained `language.ts:32-38`; no gate dialog |
| Incident record with cause and loss | partial | partial | no | `recordSafetyIncident` books $50 + payable and a notice `safety.ts:151-230`; notices are skipped by records `records.ts:20-35`; only `injured`/injury detail shown `people-desk.tsx:75`, `crew-plan.ts:490-499` |
| Forged flag rejection | no | partial | no | Engine verifies certs at the gate `safety.ts:103-145`; no UI state to show verified vs claimed |
| Week summary and outcome | no | no | no | Recap has no safety row `season-recap.ts:19-40` |
| Heat warnings on the day plan | no | partial | no | Manual weather card shows the day's high `weather-card.tsx:92-100`; Guided top bar high/low `farm-summary.tsx:83-88`; suggestions' heat is herd/crop `suggestions.ts:225-246` |

Legend: yes = first-class surface for the requirement; partial = data, a generic form or a fragment exists; no = nothing in the dashboard.

## Gaps

- No safety desk exists. The workers view carries certifications, fatigue, injury, illness, shift hours and performance (`observe-views.ts:4040-4130`), but no heat factor, strain rate or PPE coverage, so nothing can render the card.
- PPE status (`ppeStatus`, `labour-compliance.ts:231-250`) and the heat/strain readout (`workerStrainExposure`, `safety-system.ts:42-67`) are only reachable through the `get_worker_exposure` tool (`labor.ts:2096-2140`), which has no curated action and no readout panel.
- The day plan has no heat band; the only temperature is the top-bar high (`farm-summary.tsx:83-88`), and the 32 °C threshold (`safety-system.ts:70`) is never named to the player.
- Work-assignment refusals come back as tool error codes; there is no dialog naming `sprayer certification: Maria has none` and offering the training verb.
- Incidents are a count, a notice and a ledger line (`safety.ts:184-230`); the notice is dropped from the record stream (`records.ts:20-35`) and no screen lists an incident's cause, cash, hours or owner-workload hit.
- The `get_worker_exposure` capacity block (owner hours, crew reserve, work window) is invisible, so the player cannot see why a shift is tight.
- No week summary, no season safety row, and no recap of avoided incidents after a good decision.

## Proposed UX

Primary flow on a **Safety card** in the People desk (and a heat strip on the day plan):

1. **Safety card header** - `Today 34 °C · heat band: HIGH` with an icon and the note `Above 32 °C the injury factor rises`. Beside it: `Crew 5 · 3 certified`, `PPE 80%`, `Open incidents 1`.
2. **Crew roster** - one row per worker: name, certification chips (`sprayer_applicator`, `wps_handler`, `cdl`), PPE chips (`mask`, `gloves`) or `no mask issued`, hours this week, and a fatigue meter with a word band. A red fatigue row carries `shorten the shift`.
3. **Heat band on the day plan** - a horizontal band across the afternoon hours with the peak marked and the source day labeled, so it cannot be mistaken for a forecast of the whole week.
4. **Assignment gate dialog** - when assigning a worker to an order: `Allowed`, `Refused: sprayer certification - Maria has none`, or `Allowed with a condition: 9 h shift, strain elevated`. The dialog names the exact requirement and offers `Train her (2 days, $450)` or `Pick another crew member`.
5. **Shorten shift** - a slider or stepper on the day plan showing hours traded against work done and strain, both as estimates.
6. **Incident record** - `Heat exhaustion · Maria · day 84`, `Loss $50 cash + 3 crew-days + owner fatigue +1`, a prevention note, and the rotation suggestion. Incidents stay in the list.
7. **Week summary** - incidents, cash spent on safety, hours lost, owner-workload line, and `no incidents` when the week is clean.
8. **Empty state**: "No incidents this week. Keep the heat band and the certifications in view."

Progressive disclosure: heat band and one certification gate first; incident record next; PPE purchasing, shift shortening and certification courses later. The injury-factor numbers are withheld until the first hot incident, then shown with a plain explanation.

## Data and server needs

- A safety desk view: today's max temperature and heat band from the weather engine, `heatInjuryFactor` (or its band, not the raw multiplier) `safety-system.ts:70-76`, and the 32 °C threshold note.
- PPE coverage from `ppeStatus` (`labour-compliance.ts:231-250`) with allocated/quantity lines and eligible workers.
- Per-worker strain readout from `workerStrainExposure` (`safety-system.ts:42-67`) plus shift hours, fatigue, certifications and injury.
- The gate verdict from `evaluateWorkSafety` (`safety.ts:71-145`) surfaced on assignment, with the missing requirement and enabling tool.
- Incident records typed from the `SAFETY_INCIDENT` notices (`safety.ts:220-227`) with cash, payable, hours and owner-workload components; the week summary aggregates them.
- Owner workload and crew reserve from the existing capacity block (`labor.ts:2125-2135`).
- Season recap counters: incidents, cash spent on safety, crew-days lost.

## Accessibility

- Heat bands use word + icon + number; colour is never the only signal.
- Temperatures in °C, money in currency, hours in `h`, all with tabular figures.
- Keyboard path: Safety desk -> crew roster -> work order -> gate dialog -> confirm -> incident record.
- Reduced motion: the heat band is static and incident lines appear settled.
- Plain copy for strain, certification and PPE, each explained on first use.
- The fatigue meter has a numeric value and a word band, not just a bar.

## Player mental model and learnability

- **Prerequisites:** heat can make people sick, and some jobs need training and gear.
- **Likely misconception:** "Safety gear makes a hot day safe" or "an incident is random bad luck." The card shows PPE clamping the rate but not zeroing it, and every incident carries a cause and a prevention note.
- **First success:** refusing an uncertified assignment and finding the right person instead.
- **Teaching order:** heat band -> strain -> PPE -> certification -> the gate -> the incident record.
- **Safe practice:** practice mode with a guaranteed hot week, where incidents are shown but no cash is lost.

## Usability risks

- **The heat band is read as a temperature forecast** - prevention: label it a band with the peak and the source day; recovery: the day's actual high beside it.
- **PPE is assumed to remove the risk** - prevention: "reduces the rate" wording and a nonzero floor shown; recovery: the incident record's cause.
- **A refused assignment looks like a bug** - prevention: the gate names the missing requirement and the enabling verb; recovery: the training or issue action.
- **An incident's cost is under-read** - prevention: cash, hours and owner workload on one line; recovery: the week summary.
- **Trust risk: a forged certification or PPE claim is taken at face value** - prevention: the desk shows the verified state from the engine gate; recovery: the refusal names what is missing.

## Emotional experience and pacing

- **Before:** responsible attention - the crew is the point.
- **During:** a careful trade-off between getting work done and keeping people safe, with a jolt when the heat band climbs.
- **After:** relief when the week passes clean, and a fair, heavy moment when an incident posts.
- **Peak and ending:** the peak is a near-miss refused at the gate; the ending is the week summary. Remove the feeling of a nagging rulebook - safety choices should feel like competence, not paperwork.

## Juice and feedback moments

- **Heat band rises into high** (level 1): the band extends with a text label and the peak marker moves; reduced motion: static; sound: none.
- **Incident posts** (level 2): the record line appears with its cause and loss and the roster marks the worker; reduced motion: all at once; sound: one low tone, opt-in.
- **Clean week** (level 3): the week summary stamps `no incidents` and the crew morale line ticks up; reduced motion: static stamp; sound: none. Milestone only.
- **Certification earned** (level 2): the roster chip flips to certified; reduced motion: static; sound: none.

## Open questions

- Do students understand risk factors better as words (`high`) or as a percent?
- Should PPE be a real budget trade-off or a one-click baseline?
- How heavy should an incident feel before it stops being teachable and starts being punishing?
- Is the owner-workload hit legible as a cost?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The safety desk shows today's heat band, certifications, PPE coverage and incidents.
- [ ] A hot day visibly raises the injury risk read, and the cause is stated.
- [ ] An uncertified or unprotected assignment is refused with the missing requirement and the enabling action.
- [ ] An incident books a real cash, hours and workload loss and stays in the record with its cause.
- [ ] Forged certification or PPE flags are rejected and the verified state is shown.

## Core dependencies (out of scope)

- Injury factors, strain hazard and incident rates are engine computation (`safety-system.ts`, `labor-system.ts`); the UI displays them and never recomputes them.
- Whether the work-safety gate refuses assignments and whether an incident books a real loss are engine behavior (`safety.ts`); the UI reports the verdict and the settled loss.
- Live daily temperature comes from the weather engine; the UI shows the day's value and band.
- Certification rules, PPE requirements and authority limits are engine and compliance systems (`certifications.ts`, `labour-compliance.ts`); the UI shows what they enforce.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No safety desk exists. The workers view carries certifications, fatigue, injury, illness, shift hours and performance (`observe-views.ts:4040-4130`), but no heat factor, strain rate or PPE coverage, so nothing can render the card.
  - PPE status (`ppeStatus`, `labour-compliance.ts:231-250`) and the heat/strain readout (`workerStrainExposure`, `safety-system.ts:42-67`) are only reachable through the `get_worker_exposure` tool (`labor.ts:2096-2140`), which has no curated action and no readout panel.
  - The day plan has no heat band; the only temperature is the top-bar high (`farm-summary.tsx:83-88`), and the 32 °C threshold (`safety-system.ts:70`) is never named to the player.
  - Work-assignment refusals come back as tool error codes; there is no dialog naming `sprayer certification: Maria has none` and offering the training verb.
  - Incidents are a count, a notice and a ledger line (`safety.ts:184-230`); the notice is dropped from the record stream (`records.ts:20-35`) and no screen lists an incident's cause, cash, hours or owner-workload hit.
  - The `get_worker_exposure` capacity block (owner hours, crew reserve, work window) is invisible, so the player cannot see why a shift is tight.
  - No week summary, no season safety row, and no recap of avoided incidents after a good decision.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
