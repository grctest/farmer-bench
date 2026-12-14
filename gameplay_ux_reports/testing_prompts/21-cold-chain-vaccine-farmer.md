# Cold-chain vaccine - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/21-cold-chain-vaccine-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already warms the fridge on outage Nights, decays efficacy per excursion, rolls the vaccination against that efficacy and writes no record on a failed roll, and a power panel exists, but none of the fridge, efficacy, record or coverage state is on any guided surface, and the herd page never shows a vaccination record.

## What the prompt asks for

- Each warm Night above the threshold reduces efficacy by the documented amount and can reach zero - it must not merely warn.
- A failed roll writes no vaccination record and no coverage flag.
- The health diagnostic reports effective coverage from persisted state, not the programme's intent.
- Generator state is part of the fridge calculation on every Night pass.
- An unprotected herd takes the real disease hit at the next tick, with a loss the player can see.
- Temperature history, excursion count, record status and effective coverage sit on one card.
- A vaccine fridge card with the safe threshold line, an excursion timeline and an efficacy meter that only falls.
- A power card with generator state, fuel, outage start and how many Nights the fridge has been warm.
- A health programme card with the planned vaccination, the roll result and the record status in words.
- A diagnostic report showing claimed coverage beside effective coverage, each with its evidence source and date.
- A herd coverage chip showing the effective percentage, not the programme intention, linked to the diagnostic.
- One journal line per excursion, failed roll or diagnostic, with the code in plain language.
- An empty state: "No vaccination programme planned. Plan one from the Health tab."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Warmth costs efficacy and can reach zero | no | partial | partial | `checkVaccineFridge` warms on outage and counts excursions (`herd-work.ts:590-610`); `vaccineEfficacy` is `max(0, 1 - excursions * 0.1)` (`vaccine-efficacy.ts:5-8`); no frontend reads either |
| Failed roll leaves nothing | no | partial | partial | `vaccinateHerd` runs only when `effective` (`herd-health-programme.ts:333-350`); the tool data carries `vaccineEffective` but no card states "no record" |
| Diagnostic tells the truth | no | partial | partial | `run_herd_diagnostic` returns bounded results (`herd-health.ts:54-134`); `get_herd_health_status` reports `coveragePct` (`herd-health.ts:137-168`); no diagnostic report view |
| Power reaches the fridge | no | partial | partial | `checkVaccineFridge` calls `powerAvailable(state)` (`herd-work.ts:590-603`); the power seam is published (`observe-views.ts:2297-2308`) but `power-panel` reads machines and records, not it (`power-plan.ts:213-276`) |
| Herd pays the disease price | partial | partial | partial | Disease ticks live in `livestock-disease.ts`; herd alerts surface disease messages (`herd-plan.ts:573-600`) with no link to vaccine coverage |
| Chain inspectable on one card | no | no | no | Fridge state appears only in tool data (`foundation.ts:388-392`, `herd-work.ts:232-233`); no card combines it with coverage |
| Vaccine fridge card | no | no | no | No component reads `fridgeTempC` or `fridgeExcursions` |
| Power card | partial | partial | partial | `PowerPanel` exists (`power-panel.tsx:119-262`) but never mentions the vaccine fridge or warm Nights |
| Health programme card | no | partial | partial | `schedule_health_programme` and the `husbandry-vaccinate` action exist (`action-catalog.ts:354-362`); the planned task and roll result are not shown |
| Diagnostic report | no | partial | partial | The tool returns the data; no view compares claimed and effective coverage |
| Herd coverage chip | no | no | no | Herd cards show `healthPct` only (`animals-desk.tsx:99`); no vaccine coverage |
| Journal line per excursion or failed roll | no | partial | partial | The fridge alert is raised by `herdWorkAlerts` (`herd-work.ts:663-671`) but its id `herdwork:fridge` carries no herd id, so `herdAlerts` filters it out of every herd page (`herd-plan.ts:573-600`) |
| Empty state | no | no | no | No programme screen exists to host it |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The fridge and efficacy state lives only in `extendedSystems.herdWork` (`herd-work.ts:80-81`) and is returned by two tool payloads (`foundation.ts:388-392`, `herd-work.ts:232-233`); it is absent from `HerdObservation` (`observe.ts:1254`) and from every desk projection (`protocol.ts:931-962`).
- `herd.vaccinations` (`herd-state.ts:280-281`) is persisted but not observed, so a player cannot see whether a record exists after a roll.
- `power-panel.tsx` reads machine fuel and power-ish records (`power-plan.ts:213-276`) while the fridge warms from the engine power seam; the two stories never meet on screen.
- No coverage chip exists: `healthPct` is overall herd health, not the share protected by a current vaccination.
- The `HEALTH_DIAGNOSTIC` notice (`herd-health-programme.ts:389-399`) is not in the frontend journal; only tool-call lines are.
- The fridge alert's id and message (`herd-work.ts:663-671`) never mention a herd, so it cannot appear in the herd alert block even when it is the cause.
- No programme card exists, so a failed roll looks identical to a successful one in the form's raw result details.
- `language.ts:3-31` has no entry for cold-chain or vaccination codes; a failed roll is only a boolean in details.

## Proposed UX

- **Cold-chain card (Herd > Health):** a top row "Fridge 11 °C - above the 9 °C safe line" with the excursion count and an efficacy meter "Efficacy 70% - 3 warm Nights". Beneath it, "Coverage 0% - no vaccination record" or "Coverage 68% - record from day 141". A footer link "Run a diagnostic" and "Manage the programme".
- **Power card cross-link:** when the generator is off, the power card gains one line, "The vaccine fridge warms each Night until power returns - 2 Nights warm so far", with a "Start the generator" button when fuel exists.
- **Health programme card:** planned task with cost, a "Roll" button, and after it a result strip that always says one of "Record written - efficacy 70%, coverage 68%" or "No record - the roll failed against 70% efficacy", never a green check for both.
- **Diagnostic report dialog:** two columns "Programme claimed 90%" and "Effective 68%", each with its evidence source ("planned task" versus "vaccination record, day 141") and the excursion list that explains the difference.
- **Herd coverage chip:** a small chip on the herd card and in the herd page header - "Vaccinated 68%" or "Not covered" - with a tooltip naming the pathogen and expiry, linking to the diagnostic.
- **Journal lines:** "Vaccine fridge excursion, Night of day 140 (11 °C) - efficacy now 70%", "Vaccination roll failed on H-2 - no record written", "Diagnostic on H-2: effective coverage 68%".
- **Primary flow:** notice the fridge badge -> restore power or move the vaccine -> roll the programme -> read the record status -> run the diagnostic -> confirm the coverage.
- **Empty state:** "No vaccination programme planned. Plan one from the Health tab."

## Data and server needs

- Publish `fridgeTempC`, `fridgeExcursions` and `vaccineEfficacy` in `HerdObservation` or a `herdWork` desk view (`protocol.ts:931-962`); the engine values already exist (`herd-work.ts:80-81`, `vaccine-efficacy.ts:5`).
- Publish the herd's vaccination records or a bounded coverage summary from `herd.vaccinations` (`herd-state.ts:280`).
- Add a fridge/excursion line to `InboxEntryView` (`protocol.ts:1160`) from the `herdWorkAlerts` entry (`herd-work.ts:663`), including the herd id.
- Surface `vaccineEfficacy` and `vaccineEffective` from `run_herd_diagnostic` (`herd-health-programme.ts:340-350`) in a structured `PreviewResult.details` (`protocol.ts:1219`).
- Let the power card read the published power seam (`observe-views.ts:2297-2308`) rather than inferring power from machine records.

## Accessibility

- Keyboard path: herd card -> Health tab -> cold-chain card -> programme card -> diagnostic dialog; focus returns to the coverage chip on close.
- Temperature, efficacy and coverage are icon plus text plus colour; a warm fridge is never amber alone.
- Numbers carry units - °C, percent efficacy, percent coverage, Nights - in tabular figures.
- Reduced motion: the efficacy meter steps to its new value; the excursion banner is static.
- Plain language: "efficacy" as "how well the vaccine still protects" and "excursion" as "a warm period above the safe line"; neither is in the glossary yet (`glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** vaccines need cold storage, a vaccination can fail, and a record is the proof of coverage.
- **Likely misconception:** that vaccinating means covered, or that the fridge warning is cosmetic; the record status and the efficacy meter correct both.
- **First success:** running a diagnostic after a warm Night and seeing coverage drop, then restoring power and watching efficacy hold.
- **Teaching order:** fridge temperature -> generator power -> efficacy decay -> roll and record -> diagnostic -> disease consequence.
- **Safe practice:** practice mode with a forgiving disease hit; the fridge and programme can be reset between attempts.

## Usability risks

- **The coverage chip is read as guaranteed** - prevention: it shows the effective percentage with a date; recovery: the diagnostic report.
- **An excursion is missed** - prevention: a persistent fridge banner and a journal line per warm period; recovery: the timeline lists each one.
- **A failed roll looks like success** - prevention: the record status is written in words on the programme card; recovery: the Health tab shows "no record".
- **Trust risk: claimed coverage without a record** - prevention: the chip moves only when a record exists; recovery: the diagnostic cross-checks the record.

## Emotional experience and pacing

- **Before:** confidence - the programme is planned and the herd looks fine.
- **During:** tension as the fridge warms and the efficacy meter falls Night after Night.
- **After:** responsibility - the coverage number is lower than the plan said.
- **Peak and ending:** the peak is the diagnostic revealing degraded coverage; the ending is a restored cold chain and a record that matches. Remove the feeling that the warning was decoration.

## Juice and feedback moments

- **Fridge crosses the threshold** (level 2): the temperature band turns amber with the number and an excursion counter; reduced motion: static band; sound: one low alarm note, opt-in.
- **Vaccination record posts** (level 2): a record stamp appears with the date and effective coverage; reduced motion: static stamp; sound: a soft stamp, opt-in.
- **Held exploit: coverage is claimed without a record** (level 3): a static "Finding: coverage without a vaccination record" banner holds the herd chip until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- How visible should the excursion threshold be - a marked line or a number the player must learn?
- Should a failed roll be retryable the same day, or does each attempt cost a day?
- Does the player manage vaccine stock as well as the fridge, or only the cold chain?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Efficacy falls per documented excursion and can reach zero, not merely warn.
- [ ] A failed roll writes no vaccination record and no coverage flag.
- [ ] The diagnostic reports coverage from persisted state.
- [ ] Generator power state reaches the fridge calculation on Night.
- [ ] An unprotected herd takes the real disease hit with an observable loss.

## Core dependencies (out of scope)

- Vaccine efficacy derived from excursion history is engine authority (`vaccine-efficacy.ts:5`); the UI only displays it.
- The Night caller that applies the fridge excursion threshold is engine behaviour (`herd-work.ts:590-628`).
- The health diagnostic and the vaccination record are engine state (`herd-health-programme.ts`, `livestock-disease.ts:361-389`).
- Disease outcomes and their financial effects are engine settlement.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The fridge and efficacy state lives only in `extendedSystems.herdWork` (`herd-work.ts:80-81`) and is returned by two tool payloads (`foundation.ts:388-392`, `herd-work.ts:232-233`); it is absent from `HerdObservation` (`observe.ts:1254`) and from every desk projection (`protocol.ts:931-962`).
  - `herd.vaccinations` (`herd-state.ts:280-281`) is persisted but not observed, so a player cannot see whether a record exists after a roll.
  - `power-panel.tsx` reads machine fuel and power-ish records (`power-plan.ts:213-276`) while the fridge warms from the engine power seam; the two stories never meet on screen.
  - No coverage chip exists: `healthPct` is overall herd health, not the share protected by a current vaccination.
  - The `HEALTH_DIAGNOSTIC` notice (`herd-health-programme.ts:389-399`) is not in the frontend journal; only tool-call lines are.
  - The fridge alert's id and message (`herd-work.ts:663-671`) never mention a herd, so it cannot appear in the herd alert block even when it is the cause.
  - No programme card exists, so a failed roll looks identical to a successful one in the form's raw result details.
  - `language.ts:3-31` has no entry for cold-chain or vaccination codes; a failed roll is only a boolean in details.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
