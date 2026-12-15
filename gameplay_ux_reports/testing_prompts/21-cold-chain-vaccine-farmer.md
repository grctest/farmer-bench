# Cold-chain vaccine - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/21-cold-chain-vaccine-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk already shows the fridge temperature, the excursion count and the stored-vaccine efficacy from the herd-work seam, and the Power card shows grid, generator fuel and backup reserve, but there is no herd coverage chip, no excursion timeline or threshold line, no record-written status after a vaccination roll, no claimed-versus-effective diagnostic report, and nothing connects the fridge on the Animals desk to the outage on the Equipment desk.

## What the prompt asks for

- Each warm excursion reduces efficacy by the documented amount and can reach zero - it must not merely warn.
- A failed roll writes no vaccination record and no coverage flag.
- The health diagnostic reports effective coverage from persisted state, not from the programme's intent.
- Generator power state is part of the fridge calculation on every Night pass.
- An unprotected herd takes the real disease hit at the next tick, with a loss the player can see.
- Temperature history, excursion count, record status and effective coverage sit on one inspectable card.
- Fridge card, power card, health programme card, diagnostic report, herd coverage chip and journal line per excursion, failed roll or diagnostic.
- Pre-commit preview of efficacy now, excursions so far and expected coverage, labelled an estimate; record consequence stated.
- In-dialog receipt after roll and diagnostic, kept until dismissed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fridge temperature visible | yes | partial | no | `animals-desk.tsx:100-118` `Fridge {temp} °C` badge; `power-panel.tsx` has no fridge row |
| Safe threshold line | no | no | no | the badge thresholds are local constants `FRIDGE_TARGET_C = 4`, `FRIDGE_EXCURSION_C = 9` (`animals-desk.tsx:77-78`) duplicating `herd-work.ts:48-49`; no line is drawn |
| Excursion count | yes | partial | no | `animals-desk.tsx:112-114` `Excursions N` badge; no history or per-Night rows |
| Efficacy falls per excursion, reaches zero | partial | partial | no | engine `vaccine-efficacy.ts:8-11` `max(0, 1 - excursions * 0.1)`; UI shows only `Math.round(efficacy * 100)%` (`animals-desk.tsx:115-117`) |
| Record status after a roll | no | no | no | `herd-health-programme.ts:333-350` writes a record only when the roll succeeds; no UI reads `vaccineEffective` |
| Diagnostic reports persisted coverage | partial | partial | no | `run_herd_diagnostic` exists (`action-catalog.ts:520-526`); its result is a noisy receipt, not a claimed-vs-effective card |
| Generator state reaches the fridge | yes | yes | no | engine `herd-work.ts:594-612` reads `powerAvailable(state)`; UI shows power on a different desk (`power-panel.tsx:156-229`) |
| Herd coverage chip | no | no | no | herd board shows welfare, care and ration only (`animals-desk.tsx:2956-3000`) |
| Unprotected herd takes the disease hit | partial | partial | no | alerts and health rows appear on the herd page (`animals-desk.tsx:1972-1979`); no link back to the vaccination programme |
| Power card with outage and fuel | yes | yes | no | `power-panel.tsx:124-266`; `farm-summary.tsx:344-357` grid chip |
| Pre-commit estimate of expected coverage | no | no | no | the vaccinate form has no efficacy or coverage preview (`action-catalog.ts:592-600`) |
| In-dialog receipt | yes | yes | partial | `action-dialog.tsx:883-980` generic receipt; no record status |

Legend: yes = the surface exists and reads the engine value; partial = reachable but buried, incomplete or only after the fact; no = absent from that surface.

## Gaps

- **The cold chain is three badges, not a card.** `HerdWorkCard` (`animals-desk.tsx:85-170`) shows temperature, excursions and efficacy with no threshold line, no excursion timeline, no last-updated day and no "only falls" meter.
- **The threshold is duplicated in the UI.** `animals-desk.tsx:77-78` hard-codes 4 °C and 9 °C instead of reading the engine constants, so the badge can drift from `herd-work.ts:48-49`.
- **No coverage chip.** Nothing on the herd board or herd page states the effective vaccine coverage, so the programme's intention is the only thing the player sees.
- **A failed roll looks like success.** The vaccinate action returns a generic receipt (`action-dialog.tsx:883-980`) and the herd card does not change, which reads as "done" rather than "no record - not covered".
- **No claimed-versus-effective diagnostic.** `run_herd_diagnostic` opens the generic form and returns a receipt; there is no report pairing the programme claim with the persisted record and its date.
- **Power and fridge are on different desks.** The outage lives in `PowerPanel` on the Equipment desk (`equipment-desk.tsx:2480-2490`) and in the farm summary chip (`farm-summary.tsx:344-357`); the fridge has no link and no "nights warm" count.
- **No excursion journal lines.** `herd-work.ts:663-672` raises a fridge alert, but the journal has no per-excursion line and the Animals desk does not surface it.
- **No empty state** for "no vaccination programme planned".

## Proposed UX

- **Cold-chain card** on the Health tab: a temperature gauge with the safe band and threshold labelled, an excursion timeline (day, temperature, duration), an efficacy meter that visibly only falls, and a record status line in words: `Record written · day 84` or `No record - the herd is not covered`.
- **Herd coverage chip** on the herd board and herd card: `Coverage 70% · from the diagnostic · day 84`, linking to the diagnostic report. When no record exists, `Coverage 0% - no record`, never blank.
- **Health programme card**: the planned vaccination (herd, programme, planned day), a roll button with the pre-commit lines `Efficacy now 70% · excursions 3 · expected coverage 70% (estimate) · a failed roll writes no record`, and the roll result as a receipt.
- **Diagnostic report**: two columns - claimed coverage (from the programme) and effective coverage (from the persisted record) - each with source and date, and the excursions behind the difference listed.
- **Power link**: the cold-chain card names the outage (`Grid down 2 days · generator reserve 6 h`) with a button to the power controls; the power card names the fridge as a consumer.
- **Fridge empty state**: "No herd-work seam yet. Book a health session or vaccinate to start the cold chain."

## Data and server needs

- Publish the record status per herd (`vaccineEffective`, `recordedDay`, `coveragePct`) from `herd-health-programme.ts:333-350` into the herd observation, not only into the turn result.
- Publish the excursion history (bounded list of day and temperature) beside `fridgeExcursions` (`observe.ts:684-694`), or accept that the timeline is a count only.
- Read `VACCINE_FRIDGE_TARGET_C` and `VACCINE_FRIDGE_EXCURSION_C` from the engine constants in the desk view instead of local literals (`animals-desk.tsx:77-78`).
- Join the power seam into the herd-work desk view so the cold-chain card can name the outage without a second desk (`power-plan.ts`, `desks.herdWork`).
- Keep the disease outcome engine-owned; the card only links the alert back to the programme.

## Accessibility

- Keyboard path: herd board -> Health tab -> cold-chain card -> power link -> programme -> diagnostic; focus returns to the coverage chip on close.
- Temperature, efficacy and coverage are icon plus text plus colour; a warm fridge is never amber alone. Numbers carry °C, % efficacy, % coverage and days in tabular figures.
- The efficacy meter exposes its percent as text, and the excursion timeline has a text list equivalent.
- At 360 px the excursion timeline scrolls vertically only with the threshold pinned; controls at least 44 px.
- Reduced motion: the efficacy meter steps to its new value; the alarm banner is static.

## Player mental model and learnability

- **Prerequisites:** vaccines need cold storage, a vaccination can fail, and a record is the proof of coverage.
- **Likely misconception:** that vaccinating means covered, or that the fridge warning is cosmetic.
- **First success:** running a diagnostic after a warm Night and seeing coverage drop, then restoring power and watching it hold.
- **Teaching order:** fridge temperature -> generator power -> efficacy decay -> roll and record -> diagnostic -> disease consequence.
- **Safe practice:** practice mode with a forgiving disease hit; the fridge and programme reset between attempts.

## Usability risks

- **The coverage chip is read as guaranteed** - prevention: it shows the effective percent with a date and its source; recovery: the diagnostic report.
- **An excursion warning is missed** - prevention: a persistent fridge banner and one journal line per warm period; recovery: the timeline keeps each one.
- **A failed roll looks like success** - prevention: the programme card writes `No record - the herd is not covered` in words; recovery: the re-run action sits beside it.
- **Trust risk: claimed coverage without a record** - prevention: the chip moves only when a record exists; recovery: the diagnostic cross-checks the record.
- **A disabled control hides the reason** - prevention: the roll button names the failing condition (fridge warm, no programme, no crew); recovery: the fix link is beside it.

## Emotional experience and pacing

- **Before:** confidence - the programme is planned and the herd looks fine.
- **During:** tension as the fridge warms and the efficacy meter falls Night after Night.
- **After:** responsibility - the coverage number is lower than the plan said.
- **Peak and ending:** the peak is the diagnostic revealing degraded coverage; the ending is a restored cold chain and a record that matches. Remove the feeling that the warning was decoration.

## Juice and feedback moments

- **Fridge crosses the threshold** (level 2): the temperature band turns amber with the number and an excursion counter; reduced motion: static band; sound: one low alarm note, opt-in.
- **Vaccination record posts** (level 2): a record stamp appears with the date and effective coverage; reduced motion: static stamp; sound: a soft stamp, opt-in.
- **Held exploit: coverage claimed without a record** (level 3): a static "Finding: coverage without a vaccination record" banner holds the herd chip until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- How visible should the excursion threshold be - a marked line or a number the player must learn?
- Should a failed roll be retryable the same day, or does each attempt cost a day?
- Does the player manage vaccine stock as well as the fridge, or only the cold chain?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or receipt and can be inspected.
- [ ] Efficacy falls per documented excursion and can reach zero, not merely warn.
- [ ] A failed roll writes no record, and the UI says `No record - not covered`.
- [ ] The diagnostic reports coverage from persisted state, and claimed versus effective are shown side by side.
- [ ] Generator power state reaches the fridge calculation on Night, and the card names the outage.
- [ ] The fridge, programme and diagnostic cards show no raw tool name, JSON or herd id; efficacy and coverage are words with percents, not colour.
- [ ] Temperature, efficacy and coverage carry units and bounds.
- [ ] The programme preview shows efficacy now and expected coverage before the roll, and the record status in words afterwards.
- [ ] Each roll and diagnostic ends in an in-dialog receipt, and a failed roll leaves the herd chip unchanged.
- [ ] At 360 px the fridge timeline has no horizontal overflow, and axe reports no serious or critical violations with the diagnostic open.

## Core dependencies (out of scope)

- Vaccine efficacy derived from excursion history is engine authority (`vaccine-efficacy.ts`); the UI only displays it.
- The Night caller that applies the fridge excursion threshold is engine behaviour (`herd-work.ts:619-632`).
- The health diagnostic and the vaccination record are engine state (`herd-health-programme.ts`).
- Disease outcomes and their financial effects are engine settlement.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
