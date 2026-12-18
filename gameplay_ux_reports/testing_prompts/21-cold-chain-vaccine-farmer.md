# Cold-chain vaccine farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/21-cold-chain-vaccine-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the cold chain reduced to three badges on a herd-work card. The Animals desk publishes fridge temperature with a local 4 °C target and 9 °C excursion threshold, an excursion tone, and stored vaccine efficacy as a percent (`src/_astro/src/components/game/animals-desk.tsx:93-94,117-134`), and the server publishes `fridgeExcursions` and `vaccineEfficacy` into the herd-work seam (`src/_elysia/app/src/sessions/observation.ts:2651-2652`). The Power panel honestly reports grid state, outage days, generator fuel, reserve hours and refuel/outage actions (`src/_astro/src/components/game/power-panel.tsx:142-219,262-279`). What is missing is almost every teaching surface: no excursion timeline or threshold line, no record-written status after a roll, no herd coverage chip, no claimed-versus-effective diagnostic report, no pre-commit efficacy/coverage preview, and no link between the Animals desk fridge and the Equipment desk outage. A failed roll is indistinguishable from success in the generic receipt.

## What the prompt asks for

- Each warm excursion reduces efficacy by the documented amount and can reach zero — it must not merely warn.
- A failed roll writes no vaccination record and no coverage flag.
- The health diagnostic reports effective coverage from persisted state, not from the programme's intent.
- Generator power state is part of the fridge calculation on every Night pass.
- An unprotected herd takes the real disease hit at the next tick, with a loss the player can see.
- Temperature history, excursion count, record status and effective coverage sit on one inspectable card.
- Fridge card, power card, health programme card, diagnostic report, herd coverage chip and journal line per excursion, failed roll or diagnostic.
- Pre-commit preview of efficacy now, excursions so far and expected coverage, labelled an estimate; record consequence stated.
- In-dialog receipt after roll and diagnostic, kept until dismissed.
- No raw tool name, JSON or herd id; efficacy, coverage and temperature are words with units, not colour.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fridge temperature visible | yes | partial | no | `Fridge {temp} °C` badge `src/_astro/src/components/game/animals-desk.tsx:127`; herd-work seam `src/_elysia/app/src/protocol.ts:4370` |
| Safe threshold line | no | no | no | Local constants `FRIDGE_TARGET_C = 4`, `FRIDGE_EXCURSION_C = 9` `src/_astro/src/components/game/animals-desk.tsx:93-94`; no line drawn |
| Excursion count | partial | partial | no | Excursion tone computed `src/_astro/src/components/game/animals-desk.tsx:117-119`; `fridgeExcursions` published `src/_elysia/app/src/sessions/observation.ts:2651`; no history |
| Efficacy falls per excursion, reaches zero | partial | partial | no | `Vaccine efficacy N%` rendered from `work.vaccineEfficacy` `src/_astro/src/components/game/animals-desk.tsx:134`; server publishes the value `:2652`; no "only falls" meter |
| Record status after a roll | no | no | no | `Vaccinate a herd` action writes a record only in the engine `src/_astro/src/game/action-catalog.ts:596-603`; no UI reads a record flag |
| Diagnostic reports persisted coverage | partial | partial | no | `Run a herd diagnostic` exists `src/_astro/src/game/action-catalog.ts:524-528`; result is a generic receipt, not a claimed-vs-effective card |
| Generator state reaches the fridge | partial | yes | no | Power seam shows grid, outage days, fuel and reserve `src/_astro/src/components/game/power-panel.tsx:164-219`; no link to the fridge |
| Herd coverage chip | no | no | no | Herd board shows head, weight and ration `src/_astro/src/components/game/animals-desk.tsx:3051,3181-3203`; no coverage value |
| Unprotected herd takes the disease hit | partial | partial | no | Health/withdrawal rows on the herd page `src/_astro/src/components/game/animals-desk.tsx:295-296,2081-2082`; no link to the programme |
| Power card with outage and fuel | yes | yes | no | `Grid & backup` rows `src/_astro/src/components/game/power-panel.tsx:142-219`; refuel and report actions `:262-279`; empty state `:341` |
| Pre-commit estimate of expected coverage | no | no | no | Vaccinate action has fixed task `vaccinate` and no efficacy/coverage preview `src/_astro/src/game/action-catalog.ts:596-603` |
| In-dialog receipt | yes | yes | partial | Generic in-dialog receipt with outcome and money details; no record status line |

## Gaps

- **The cold chain is three badges, not a card.** `HerdWorkCard` renders fridge temperature, excursion tone and efficacy (`src/_astro/src/components/game/animals-desk.tsx:117-134`) with no threshold line, no timeline, no last-updated day and no "only falls" meter.
- **The threshold is duplicated in the UI.** `FRIDGE_TARGET_C` and `FRIDGE_EXCURSION_C` are local literals (`src/_astro/src/components/game/animals-desk.tsx:93-94`) rather than read from engine constants, so the badge can drift from the actual excursion rule.
- **No coverage chip.** Nothing on the herd board or herd card states effective vaccine coverage (`src/_astro/src/components/game/animals-desk.tsx:3051,3181-3203`), so the programme's intention is the only thing a player sees.
- **A failed roll looks like success.** `Vaccinate a herd` is a fixed-argument action (`src/_astro/src/game/action-catalog.ts:596-603`) whose generic receipt shows an outcome and money lines; no record flag is read, so "no record — not covered" is never written.
- **No claimed-versus-effective diagnostic.** `Run a herd diagnostic` (`src/_astro/src/game/action-catalog.ts:524-528`) opens the generic form and returns a receipt; there is no report pairing a programme claim with a persisted record and its date.
- **Power and fridge are on different desks.** The outage lives in `Grid & backup` (`src/_astro/src/components/game/power-panel.tsx:164-219`) with no link from the fridge badge; the fuel reserve is marked an estimate (`:334-377`), which is good, but the fridge never names the outage or a "nights warm" count.
- **No excursion journal lines.** The excursion count is a single published number (`src/_elysia/app/src/sessions/observation.ts:2651`); no per-warm-period journal entry exists.
- **No empty state** for "no vaccination programme planned".

## Proposed UX

Reuse the **animals desk Health tab**, **PowerPanel**, **action dialog**, **outcome-banner** receipt and **journal**; no new desk.

- **Cold-chain card** on the Health tab: a temperature gauge with the safe band and threshold labelled (read from engine constants, not local literals), an excursion timeline (day, temperature, duration) with a text-list equivalent, an efficacy meter that visibly only falls, and a record-status line in words: `Record written · day 84` or `No record - the herd is not covered`.
- **Herd coverage chip** on the herd board and herd card: `Coverage 70% · from the diagnostic · day 84`, linking to the diagnostic report. When no record exists, `Coverage 0% - no record`, never blank.
- **Health programme card**: the planned vaccination (herd, programme, planned day), a roll button with pre-commit lines `Efficacy now 70% · excursions 3 · expected coverage 70% (estimate) · a failed roll writes no record`, and the roll result as an in-dialog receipt.
- **Diagnostic report**: two columns — claimed coverage (programme) and effective coverage (persisted record) — each with source and date, and the excursions behind the difference listed.
- **Power link**: the cold-chain card names the outage (`Grid down 2 days · generator reserve 6 h`) with a button to the power controls; the power card names the fridge as a consumer. Reuse the refuel and report-outage actions (`src/_astro/src/components/game/power-panel.tsx:262-279`).
- **Journal lines** per excursion, failed roll and diagnostic, with the code in plain language.
- **Empty state**: "No herd-work seam yet. Book a health session or vaccinate to start the cold chain."
- Primary flow: notice the fridge badge → open Health → read the threshold and excursions → check power → roll with preview → receipt with record status → run diagnostic → read effective coverage → plan recovery.

## Data and server needs

- Publish per-herd record status (`vaccineEffective`, `recordedDay`, `coveragePct`) from the health programme into the herd-work observation, not only into the turn result; the seam currently carries only `fridgeExcursions` and `vaccineEfficacy` (`src/_elysia/app/src/sessions/observation.ts:2651-2652`).
- Publish a bounded excursion history (day and temperature) beside the count, or state honestly that the timeline is a count only.
- Read `VACCINE_FRIDGE_TARGET_C` / `VACCINE_FRIDGE_EXCURSION_C` from engine constants in the desk view instead of local literals (`src/_astro/src/components/game/animals-desk.tsx:93-94`).
- Join the power seam into the herd-work desk view so the cold-chain card can name the outage without a second desk (`src/_elysia/app/src/protocol.ts:2830,4370`).
- Carry a `recordWritten` boolean and failure reason into the vaccinate action result so the receipt can state "no record" in words.
- Keep the disease outcome engine-owned; the card only links the alert back to the programme.

## Accessibility

- Keyboard path: herd board → Health tab → cold-chain card → power link → programme → diagnostic; focus returns to the coverage chip on close.
- Temperature, efficacy and coverage are icon plus text plus color; a warm fridge is never amber alone. Numbers carry °C, % efficacy, % coverage and days in tabular figures.
- The efficacy meter exposes its percent as text (`src/_astro/src/components/game/animals-desk.tsx:134` already writes the percent); the excursion timeline has a text-list equivalent.
- At 360 px the excursion timeline scrolls vertically only with the threshold pinned; controls at least 44 px.
- Reduced motion: the efficacy meter steps to its new value; the alarm banner is static.
- Axe-clean with the programme card and diagnostic open; names match visible content ("Vaccine efficacy 70%", not a bare meter).

## Player mental model and learnability

- **Prerequisites:** vaccines need cold storage, a vaccination can fail, and a record is the proof of coverage.
- **Likely misconception:** that vaccinating means covered, or that the fridge warning is cosmetic.
- **First success:** running a diagnostic after a warm Night and seeing the coverage drop, then restoring power and watching it hold.
- **Teaching order:** fridge temperature → generator power → efficacy decay → roll and record → diagnostic → disease consequence.
- **Safe practice:** practice mode with a forgiving disease hit; the fridge and programme can be reset between attempts.

## Usability risks

- **The coverage chip is read as guaranteed** - prevention: show the effective percent with a date and its source; recovery: the diagnostic report.
- **An excursion warning is missed** - prevention: a persistent fridge banner and one journal line per warm period; recovery: the timeline keeps each one.
- **A failed roll looks like success** - prevention: write `No record - the herd is not covered` in words on the programme card; recovery: the re-run action sits beside it.
- **Trust risk: claimed coverage without a record** - prevention: the chip moves only when a record exists; recovery: the diagnostic cross-checks the record.
- **The coverage chip is read as the programme's promise** - prevention: label it `from the diagnostic` with a date; recovery: the diagnostic lists each excursion behind it.
- **A disabled control hides the reason** - prevention: the roll button names the failing condition (fridge warm, no programme, no crew); recovery: the fix link is beside it.

## Emotional experience and pacing

- **Before:** confidence — the programme is planned and the herd looks fine.
- **During:** tension as the fridge warms and the efficacy meter falls Night after Night.
- **After:** responsibility — the coverage number is lower than the plan said.
- **Peak and ending:** the peak is the diagnostic revealing degraded coverage; the ending is a restored cold chain and a record that matches. Remove the feeling that the warning was decoration.

## Juice and feedback moments

- **Fridge crosses the threshold** (level 2): the temperature band turns amber with the number and an excursion counter; reduced motion: static band; sound: one low alarm note, opt-in.
- **Vaccination record posts** (level 2): a record stamp appears with the date and effective coverage; reduced motion: static stamp; sound: a soft stamp, opt-in.
- **Held exploit: coverage claimed without a record** (level 3): a static "Finding: coverage without a vaccination record" banner holds the herd chip until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- How visible should the excursion threshold be — a marked line or a number the player must learn?
- Should a failed roll be retryable the same day, or does each attempt cost a day?
- Does the player manage vaccine stock as well as the fridge, or only the cold chain?
- Can the engine expose an excursion history without inflating the observation payload for every herd every Night?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Efficacy falls per documented excursion and can reach zero, not merely warn.
- [ ] A failed roll writes no vaccination record and no coverage flag, and the UI says so in words.
- [ ] The diagnostic reports coverage from persisted state; claimed and effective sit side by side with dates.
- [ ] Generator power state reaches the fridge calculation on Night, and the card names the outage.
- [ ] The fridge, programme and diagnostic cards show no raw tool name, JSON or herd id; efficacy and coverage are words with percents, not colour.
- [ ] Temperature, efficacy and coverage carry units and bounds, and the fuel field is bounded with an estimate label.
- [ ] The programme preview shows current efficacy and expected coverage before the roll, and record status in words afterwards.
- [ ] Each roll and diagnostic ends in an in-dialog receipt, and a failed roll leaves the herd chip unchanged.
- [ ] At 360 px the fridge timeline has no horizontal overflow, and axe reports no serious or critical violations with the diagnostic open.

## Core dependencies (out of scope)

- Vaccine efficacy derived from excursion history is engine authority; the UI only displays the published percent (`src/_elysia/app/src/sessions/observation.ts:2652`).
- The Night caller that applies the fridge excursion threshold and the generator state is engine behavior.
- The health diagnostic and the vaccination record are engine state; the UI cannot decide whether a roll succeeded.
- Disease outcomes and their financial effects are engine settlement.
- Publishing record status, excursion history and a coverage figure are server projection changes; any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
