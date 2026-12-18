# Soil-lab latency - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/15-soil-lab-latency-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, leaning toward not supported for the money part. The Info desk does publish a "Reads in flight" list with a due day and cost and — importantly — no numeric value before it is due (`src/_astro/src/components/game/info-desk.tsx:371-388,1976-2000`), and its advice records carry error band, age, confidence, lag and basis (`info-desk.tsx:390-430`; drawer rows at `info-desk.tsx:2220-2360`). A `soil_test` action exists in the catalog (`src/_astro/src/game/action-catalog.ts:331`; label `src/_astro/src/game/tool-labels.ts:37`). But there is no dedicated Soil lab card, no pending card with a business-day count or "day unknown", no sample/conditions report drawer, no nitrate-credit line in the fertilise dialog, and no evidence that a credit changes a nitrogen rate. The current dashboard therefore supports the *wait honestly* half through a generic in-flight row, but not the *read a noisy value → apply a late credit* loop the prompt is built around.

## What the prompt asks for

- A Soil lab card listing fields without a recent test and the composite cost.
- A sampling dialog with bounded whole-number depth/points, a unit and a default, with the composite cost updating live.
- A pending-result card showing expected business days and the day the result becomes available, with no value early.
- A report drawer with value, unit, sampling conditions, confidence band and age, plus a plain "a sample is not the whole field" note.
- A nitrate-credit line in the fertilise dialog that appears only after the report is available and cites its report day.
- A real nitrogen-rate change that previews before and after the credit.
- A scout comparison and an honest "no turnaround / no credit published" state.
- Journal/inbox receipt after ordering, with sample in words, cost, day taken and available day.
- Stale-report warning with one-click resample; failed request leaves cash untouched.
- Keyboard path, 360 px stacked conditions, labelled ranges, tabular numbers and axe-clean dialogs.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen` Info desk/`OfficeDialog`; Manual = `PlayScreen` forms; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil lab card with fields and composite cost | no | no | no | No Soil lab card; Info desk topics are Sensors/Subscriptions/Forecasts/Trials/Consultations (`src/_astro/src/components/game/info-desk.tsx:36-40`) |
| `soil_test` action available | partial | partial | partial | `src/_astro/src/game/action-catalog.ts:331`; `src/_astro/src/game/tool-labels.ts:37` |
| Sampling plan inputs (depth, points) with bounds/unit/default | partial | partial | no | Generic numeric controls set `step`/`min`/`max` from schema (`src/_astro/src/components/forms/schema-form.tsx:435-455`); no soil-specific plan |
| Pending row with no value early | partial | partial | no | "Reads in flight" shows due day and cost, no value (`src/_astro/src/components/game/info-desk.tsx:1976-2000`) |
| Business-day count or "day unknown" wording | no | no | no | Only `dueDay` is published (`info-desk.tsx:382,1990-1992`); no business-day concept |
| Report value with unit, confidence and age | partial | partial | partial | Advice summaries carry `value`, `errorBand`, `ageDays`, `confidenceLabel`, `lagDays` (`info-desk.tsx:410-430`); drawer shows Band/Age rows (`info-desk.tsx:2298-2360`) |
| Sampling conditions recorded and shown | no | no | no | No sample-condition field in `info-desk.tsx:371-430` or the generic record drawer |
| "A sample is not the whole field" note | no | no | no | No such copy; nearest generic caution is `info-desk.tsx:2114` about small samples and forecasts |
| Report-day calendar / report history | partial | no | no | `src/_astro/src/components/game/info-desk.tsx:498-512,2013-2041` |
| Nitrate credit line in fertilise dialog | no | no | no | No credit field in the Info or field/fertilise surfaces; `soil_test` is an info action, not a fertiliser input |
| Credit changes a nitrogen rate with before/after preview | no | no | no | No rate-with-credit preview exists in `src/_astro/src/game` |
| Scout comparison beside lab reading | no | no | no | No paired scout/lab view |
| Order receipt in dialog and journal | partial | partial | partial | Generic receipt via `src/_astro/src/components/game/outcome-banner.tsx:596-615`; no sample-specific lines |
| Stale report warning and resample action | partial | partial | no | Age chips exist generically (`info-desk.tsx:2298-2310`); no forced resample |
| Missing value / not-published handling | partial | partial | no | `src/_astro/src/game/format.ts:57-58,74-86`; "due day not published" (`info-desk.tsx:1991`) |

## Gaps

- **No Soil lab card.** The Info desk groups records into Sensors, Subscriptions, Forecasts, Strip trials and Consultations (`src/_astro/src/components/game/info-desk.tsx:36-40`); there is no lab card, no field-without-recent-test list and no composite-cost order button.
- **Pending is generic, not a lab sample.** `pendingAdvice` reads `information['pendingAdvice']` and projects only `id`, `sourceId`, `dueDay` and `costCents` (`info-desk.tsx:371-388`); the "Reads in flight" row prints those (`info-desk.tsx:1976-2000`). There is no day-taken, expected-business-day count, available-day flip or "day unknown" state.
- **The good part is real but thin:** the pending row shows no value before it is due (`info-desk.tsx:1989-1996`), which satisfies the prompt's most important honesty rule. It just does not express it as a report that will arrive.
- **Report lacks sampling conditions.** Advice summaries project `value`, `errorBand`, `ageDays`, `confidenceLabel`, `lagDays`, `expiresDay` (`info-desk.tsx:390-430`), but nothing about depth, sample points or a composite plan. The generic drawer rows (`info-desk.tsx:2220-2360`) have Topic/Value/Source/Accuracy/Cost/Lag/Age/Band but no "conditions" section.
- **No nitrate credit anywhere.** A grep across `src/_astro/src` finds no nitrate-credit field; `soil_test` is catalogued as an information tool (`src/_astro/src/game/action-catalog.ts:331`) and `tool-labels.ts:37` calls it "Run a soil test", with no downstream fertiliser input.
- **No rate-before/after preview driven by a credit.** The fertilise path in `src/_astro/src/components/game/action-dialog.tsx` previews generic cash and state digests; there is no nitrogen-rate comparison, so the prompt's "change a decision" goal is unimplemented.
- **No "no turnaround published" state.** The pending row says "due day not published" (`info-desk.tsx:1991`), which is close, but the prompt's dedicated "This lab does not publish a turnaround — day unknown" copy does not exist.
- **No scout pairing.** No view places a scout reading beside the lab reading; the Info desk shows one advice record at a time.
- **Raw ids still lead.** The in-flight row leads with a monospace `read.id` and `sourceId` (`info-desk.tsx:1985-1988`), contrary to the prompt's "no raw sample id".

## Proposed UX

- **Soil lab card in More Tools (reuse More Tools):** one row per field with last test date in words, acres, and an "Order a soil test" button carrying its composite cost. Fields with no recent test sort first; a note explains "one price for the whole sample, not per probe".
- **Sampling dialog (reuse schema-driven forms / action dialog):** field picker by field name with last-test date and acres; depth and points as bounded whole-number steppers with a unit and a safe default; the composite cost updates live in the preview block. Nothing is charged before Review.
- **Pending-result card (reuse inbox):** "Field 3 — in the lab, day 3 of 4 business days — available day 14" with a progress line and no value. If the engine publishes no turnaround, the card says "day unknown" and never invents a date. Business days are explained once as "days the lab is open, not calendar days".
- **Report drawer (reuse evidence drawer / Records):** value with unit, sampling conditions as labelled rows, confidence band with named ends, age, and the plain line "this is an estimate from a sample, not the whole field". A "Compare with scout" tab shows both readings side by side; Escape returns focus to the inbox card.
- **Nitrate credit line in the fertilise dialog:** greyed with "available when the day-14 report arrives" and a link to the pending card while pending; once available, "Nitrate credit from the day-14 report: −18 kg N/ha" with the report link. The nitrogen-rate preview shows rate before → after the credit, with units.
- **Receipt and journal:** after ordering, a dialog receipt keeps the sample in words, cash line, day taken, business-day count and available day; the journal line is plain language. A stale report offers one-click resample with its cost shown.
- **AI cockpit:** brief job rows for the sample call, the business-day wait and the report delivery; no celebration while pending.

## Data and server needs

- Publish a soil-lab projection: fields with `lastTestDay`, `acres`, `compositeCostCents`, and an availability reason for fields that cannot be sampled.
- Publish a pending-sample row with `dayTaken`, `businessDaysExpected` (nullable with a reason), `availableDay` (nullable), `status: 'pending' | 'ready'`, and **no value** while pending. The UI must never interpolate.
- Publish a report with `value`, `unit`, `samplingConditions` (depth, points, who sampled), `confidenceBand { low, high, unit, basis: 'estimate' }`, `ageDays` and a `scoutReading` when available.
- Publish a `nitrateCredit` with `amount`, `unit`, `sourceReportDay`, `available: boolean` and a `notPublishedReason` when absent; the fertilise rate must be projected before/after by the engine, not by the UI.
- Add a resample action and a "lab has no free slot" state with the next available day.
- Privacy: sample ids remain behind field names in the first layer; no personal data is involved.

## Accessibility

- Pending status is text ("day 3 of 4 business days") plus an icon, never a spinner alone; a pending sample shows "no value yet", never "0 kg N/ha".
- The confidence band is a labelled range; the nitrate credit carries its unit, its source report day and a link, and its accessible name includes amount, unit and report day matching visible text.
- Business days and composite cost are each explained once in plain language ("days the lab is open"; "one price for the whole sample, not per probe").
- Keyboard path: field picker → depth/points → Review → confirm; the credit line is focusable with its report link; Escape closes the report drawer and returns focus to the inbox card.
- Reduced motion: the progress line updates in place with no pulsing; sound is opt-in (soft lab bell when a report lands, with a visual twin).
- At 360 px the pending progress line, confidence band and conditions table wrap/stack with no horizontal scroll; order and resample buttons are 44 px targets; axe reports no serious/critical violations.

## Player mental model and learnability

- **Prerequisites:** the student knows a lab result takes time and that a sample is not the whole field.
- **Likely misconception:** "The credit is available as soon as I order the test." The pending card's lack of a value and the greyed credit line are the correction; today only the first half exists (`info-desk.tsx:1976-2000`).
- **First success:** ordering a sample and seeing the nitrate credit appear in the fertilise dialog after the report lands.
- **Teaching order:** what a soil test is → what it costs → how long it takes → what the report says → when the credit applies → how to use it.
- **Safe practice:** Practice mode with a one-day turnaround and free samples.

## Usability risks

- **The credit is assumed before the result** — prevention: grey the credit line with the pending day; recovery: the report link explains availability.
- **A noisy reading is treated as exact** — prevention: show conditions and confidence on the report; recovery: scout comparison reveals the spread.
- **A stale report is used for a later crop** — prevention: put age beside the value and warn in the fertilise dialog; recovery: one-click resample.
- **Trust risk: a pending sample looks like a finished report** — prevention: no value on the pending card and a clear status (`info-desk.tsx:1976-2000` already does the no-value part); recovery: the availability check is one click away.
- **A missing value read as zero** — prevention: "no value yet", never "0 kg N/ha" (`src/_astro/src/game/format.ts:57-58`); recovery: the credit line stays greyed with the available day.
- **A disabled credit line with no visible reason** — prevention: "available when the day-14 report arrives" on its face; recovery: one click opens the pending card.
- **Dialog trap in the report drawer** — prevention: Escape closes it, focus returns to the inbox card, and a visible close button exists; recovery: reopen from the pending card.
- **Mobile overflow in the conditions table** — prevention: conditions become stacked labelled rows at 360 px.

## Emotional experience and pacing

- **Before:** the mild gamble of taking a sample.
- **During:** a patient wait with a visible clock — the current in-flight row is a start but has no clock language.
- **After:** the pleasure of a report that arrives and a credit that actually changes the rate.
- **Peak and ending:** the peak is the report landing the day before a fertiliser decision; the ending is a field with a fresh, honest reading. Remove any suspicion that the game is holding back the number for drama.

## Juice and feedback moments

- **Sample sent** (level 1): the bag is logged and the pending card appears; reduced motion: card appears; sound: none.
- **Report arrives** (level 2): the inbox card flips to ready with the reading; reduced motion: static flip; sound: soft lab bell, opt-in.
- **Credit applied** (level 2): the nitrogen rate adjusts with the credit line highlighted once; reduced motion: static highlight; sound: none. Decision surfaces stay at level 1 during the rate form.

## Open questions

- Should students see sampling conditions before or after the report?
- Is a business-day count clearer than a calendar date for the wait?
- How old should a report get before the game forces a resample?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A pending sample shows no value until its available day.
- [ ] The report shows the sampling conditions, confidence and age.
- [ ] The nitrate credit appears only after the report is available and cites it.
- [ ] Different sampling conditions visibly change the reported reading.
- [ ] No raw sample id, tool name or JSON appears on the lab card, pending card or report drawer.
- [ ] The pending card shows a day count and no numeric value before the available day; it says "day unknown" when the lab publishes no turnaround.
- [ ] The nitrate credit line carries its unit, source report day and a link, and the fertilise rate previews nitrogen before and after the credit.
- [ ] The report drawer works at 360 px with no horizontal overflow and closes on Escape with focus returned to the inbox card.
- [ ] A test names the latency rule: the credit is absent before the available day and present after it.

## Core dependencies (out of scope)

- Turnaround, business-day arithmetic, interpolation, sampling uncertainty and the nitrate credit are engine-owned (`src/farmbench`); the UI displays them and never estimates a missing value.
- Whether the credit reaches a fertiliser rate is an engine decision path; the UI shows the credit it is given and its source.
- The soil-lab projection, pending-sample row, report conditions and credit field need server publication; until then the UI keeps honest not-published states (`src/_astro/src/game/format.ts:57-58`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
