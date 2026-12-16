# Honest-advice reader - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/01-honest-advice-reader-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Info desk now shows advice reads with age, confidence, a source catalog and a settlement check inside an evidence drawer, but the tip still prints a raw source id and unitless numbers, the form asks for a source id by hand, and there is no fee preview, pin or field-scoped settlement join.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/01-honest-advice-reader-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 177 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every advice row shows its source, confidence and age | gap holds | gap: no advice read exists on a starter farm, so source, confidence and age cannot be checked together on a row [assertion: Error: expect(locator).toBeVisible() failed] |
| No screen, tooltip or journal line exposes the concealed truth, directly or by… | gap holds | gap: the evidence drawer that guarantees the withheld value cannot be solved is not reachable from the desk - no read is open, and the inbox carries only a per-read "Withheld" note, never the drawer statement [assertion: Error: expect(locator).toBeVisible() failed] |
| A tip without a published error shows an honest qualitative state, not a made-up number | gap holds | gap: the drawer prints "not published" for a missing error, but the prompt's qualitative state ("does not publish a numeric error - treat the tip as qualitative") is not rendered anywhere [assertion: Error: expect(locator).toBeVisible() failed] |
| Settlement checks compare advice with realized outcomes on the same field | gap holds | gap: no settlement check card exists in the journal, and the drawer's outcome block only appears when the engine resolves an outcome for the topic - the join is by topic, not by field; stage 7 shows settlement never consumes advice truth, but a tip can be compared with another field's outcome [assertion: Error: expect(locator).toBeVisible() failed] |
| No advisor id, tip id or raw tool name appears in the inbox, drawer or journal; sources… | gap holds | gap: the source catalog names each advisor by a title-cased id plus kind, the inbox row prints the raw source id in mono, and the last-heard day is not published [assertion: Error: expect(locator).toBeVisible() failed] |
| The settlement-day input is bounded to the field's settlement window and defaults to… | gap holds | gap: there is no settlement-day input at all - the resolved day is read-only in the drawer - and the error band carries no unit such as t/ha [assertion: Error: expect(locator).toBeVisible() failed] |
| The "Ask again" preview shows fee or wait, accuracy band and bias before the player… | gap holds | gap: there is no "Ask again" control, no fee-or-wait preview with accuracy band and bias, and no receipt in the drawer; AD-02: the published handoff says buy_machine reads adviceReadId but it reads only recommendationId, and get_advice silently ignores recommendationId [assertion: Error: expect(locator).toBeVisible() failed] |
| A test asserts that published error plus a later outcome cannot reconstruct the… | UNEXPECTED FAIL | Error: the run seed is published to the player · expect(received).toBe(expected) // Object.is equality · Expected: "string" · Received: "undefined" (artifact: ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--3ad5c-struct-the-concealed-truth-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--3ad5c-struct-the-concealed-truth-/error-context.md) |
| At 360 px the inbox, catalog and drawer have no horizontal overflow, and axe is clean… | gap holds | gap: no advice drawer can be opened, and the shared button size is h-8 (32 px), below the 44 px target the prompt promises for the crests, chips and pin buttons [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A test asserts that published error plus a later outcome cannot reconstruct the…` fails before its gap marker: Error: the run seed is published to the player · expect(received).toBe(expected) // Object.is equality · Expected: "string" · Received: "undefined".



### Notes

- 1 test: data assertion rather than a UI visibility check - `config.results[0]?.details?.['runConfig.weatherSeed']` is `undefined` where `typeof` is expected to be `'string'`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- An advice inbox where each row names its source, a confidence band and its age in days, with expiring tips visible.
- A source catalog that compares advisors on one question: accuracy band, bias tendency and last-heard date.
- A detail drawer with a Published block (accuracy, bias, absolute error with units) and a Withheld block with a reason, so the hidden truth cannot be reconstructed.
- Tip actions: read, compare sources, pin to the plan queue, ask again with cost or wait, mark to check.
- A settlement check card that compares advice with the realized value on the same field, showing absolute error and a plain verdict.
- Honest warnings for an old tip, a strongly biased source and an unavailable advisor, plus empty and unavailable states.
- Progression: one advisor, then disagreement, then a personal calibration strip, then quiet-source filters and pins.
- Accessibility: text chips for confidence and age, icon plus word for bias, tabular numbers with units, focus return and a reduced-motion settlement draw.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advice row with source, topic, value and band | partial | partial | partial | `info-desk.tsx:1828-1882`; `sensor-plan.ts:260-285` |
| Confidence and age on the row | yes | no | no | `info-desk.tsx:1840-1858`; test `info-desk.test.ts:77-85` |
| Source catalog (accuracy, bias, cost, lag) | partial | no | no | `info-desk.tsx:1688-1787` |
| Published / Withheld detail drawer | yes | no | partial | `info-desk.tsx:2205-2385` |
| Compare sources on one question | no | no | no | No question picker or topic grouping |
| Pin a tip to the plan queue | no | no | no | Plan tray holds queued tool calls only |
| Ask again with fee/accuracy/wait preview | partial | partial | no | `action-fields.ts:740-747`; `action-summary.ts:470-487` |
| Mark to check / settlement check card | partial | no | no | `info-desk.tsx:1935-1969`; `observe.ts:4203-4205` |
| Warnings for old tip, bias, unavailable advisor | partial | no | no | `info-desk.tsx:1845-1858`, `1883-1887` |
| Empty and unavailable states | partial | no | no | `info-desk.tsx:1821-1825`; no advisor-unavailable state |
| Calibration strip, quiet-source filter | no | no | no | Nothing in the frontend |
| Units, focus return, reduced motion | partial | partial | no | `evidence-drawer.tsx:39-153`; bare `±` at `info-desk.tsx:1870-1877` |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend.

## Gaps

- The advice row header prints `row.sourceId` in mono (`info-desk.tsx:1834-1836`) while the catalog title-cases the same source (`info-desk.tsx:1737`); there is no catalog name, crest or topic grouping on the tip.
- Value and band render as `{row.value} ± {row.errorBand}` with no unit (`info-desk.tsx:1870-1877`); the projection carries no unit (`observe.ts:2948-2988`), so "±0.4" could be t/ha, $/bu or mm. The Market desk repeats the same unitless line (`market-depth.tsx:733-735`).
- The age chip only turns destructive after expiry (`info-desk.tsx:1845-1858`). There is no amber "expiring" state even though `adviceAlerts` warns at `ADVICE_FRESHNESS_WARNING_DAYS = 2` (`info-state.ts:255, 268-297`) and those alerts land in the journal Alerts tab, not the tip.
- The source catalog has no question picker, no topic grouping and no last-heard date; the note at `info-desk.tsx:1783-1786` admits "Last-heard day is not published", so the prompt's "compare sources on the same question" cannot be performed.
- `get_advice`'s source input is a free-text field with the hint "Advisor source id; leave blank for free farm guidance" (`action-fields.ts:740-747`). The catalog exists but is not offered as a picker.
- There is no deal block for advice: `action-summary.ts:470-487` has no `get_advice` case, so fee, waiver, owner hours and expected delivery appear only after Review as raw receipt rows ("Cost 15000", `outcome-banner.tsx:595-608`) or after commit as formatted money lines (`action-dialog.tsx:924-934`).
- A tip cannot be pinned: the plan tray queues tool calls (`plan-tray.tsx`), not advice chips. "Mark to check" has no action; the settlement block appears only once the engine has already resolved a forecast on that topic (`observe.ts:4203-4205`).
- The settlement join is by topic only (`observe.ts:4203-4205`), so a check can compare a tip with another field's outcome. The drawer prints the subject id (`info-desk.tsx:2327-2330`) but not the field it belongs to.
- The Withheld block exists (`info-desk.tsx:1930-1934`, `2314-2316`), but the settlement block publishes realized value and absolute error next to the published band; no test asserts that published error plus a later outcome cannot reconstruct the truth (`info-desk.test.ts:77-85` checks only age and confidence).
- An absent numeric error is simply omitted (`info-desk.tsx:1874-1876`); there is no "this advisor does not publish a numeric error, treat it as qualitative" state.
- The Evidence drawer's Ids section exposes the advice id, forecast id and subject id on a player surface (`info-desk.tsx:2372-2384`).
- No calibration strip, no quiet-source filter and no inbox badge for new or expiring tips.
- The Market desk shows a second advice signal with different labels and a raw source id (`market-depth.tsx:719-761`), so the same read reads differently in two places.
- No glossary entries for error band, confidence or bias; only rumour, reliability band, flag and event are defined (`glossary.ts:924-953`).

## Proposed UX

- **Advice inbox card** at the top of the Info desk Inbox tab, one paper slip per read: source crest and catalog name, the claim in one sentence, a confidence chip ("medium confidence · published band 70%"), an age chip ("3 days old", amber from the warning window, red past expiry) and an expiry line ("expires day 14 · 2 days left"). A small "estimate" tag stays beside the value.
- **Value line with units:** "4.2 ± 0.4 t/ha" using tabular figures; if the engine publishes no unit, show "value 4.2 ± 0.4 (unit not published)" rather than a bare number.
- **Tip drawer** (the existing Sheet): *The tip* (claim, topic, source with crest, value, band, made day, expires day, lag), *Published* (accuracy as a band plus word, bias as arrow plus "leans optimistic/cautious", cost, owner hours, "absolute error = how far the tip was from the truth, in either direction" as a one-time explanation), *Withheld* ("The true value behind this tip is kept by the farm office. You see its band, never the truth."), *Settlement check* with the field named.
- **Compare sources** as a second drawer block: a question picker (the read's topic by default), then one row per advisor with accuracy band, bias arrow and word, price, lag, owner hours, "covered by your subscription" when covered, and "last heard: not published" as an honest state.
- **Ask again** dialog: an advisor select grouped by topic (each option: name, last-heard or "not published", confidence band), a question picker, and one deal block above Review - "Fee $150.00 (waived by the Grain Wire subscription) · 1 owner hour · reply expected day 14 · accuracy 86%, leans optimistic". Add a `get_advice` case to `actionSummaryLines`.
- **Pin to plan:** a tip chip in the plan tray carrying source, topic and age; informational only, never auto-running a chore. **Mark to check:** a settlement-day picker bounded to the chosen field's settlement window, defaulting to the next settlement, creating a check card in the journal.
- **Settlement check card:** advice value, realized value, absolute error with unit and a quiet verdict ("called it", "close", "missed it"), never a celebration; the field and subject are named in words, and a cross-field match is refused with a link to the matching field.
- **Primary flow:** open Info desk → read a slip → open the drawer → compare two sources → pin or ask again → confirm the fed action in the normal dialog → read the settlement card.
- **Empty state:** "No advice yet. Advisors publish tips during the morning phase - open the source catalog to see who is available." **Unavailable state:** "This advisor does not publish a numeric error. Treat the tip as qualitative."

## Data and server needs

- Publish a `unit` beside each advice read's value and error band (`observe.ts:2948-2988`) so the UI can stop printing a bare ±.
- Add a field or subject id to the advice read and join settlement on it, not on `topic` alone (`observe.ts:4203-4205`).
- Project `adviceAlerts` (message, days to expiry, enabling tool) into `desks.information` so the inbox can show the expiring state without reading the global Alerts tab.
- Expose a last-heard day per source, or keep the explicit "not published" state; the catalog already has accuracy, bias, cost and lag (`observe.ts:4179-4188`).
- Add the delivered-signal fields already returned by `get_advice` (`decisionUsable`, `dueAt`, `signalExpiry`, `capBps`) to the read projection if the drawer is to separate a provisional read from a decision-usable one (`info-advice.ts:660-700`).
- No new Elysia route is needed if the desk projection grows; otherwise a read-only `GET /sessions/:id/information/advice` mirroring the desk shape.

## Accessibility

- Confidence and age are text chips, never colour alone; bias is an icon plus the word "optimistic" or "cautious".
- Numbers keep units and tabular figures - "±0.4 t/ha", "3 days old", "day 14" - never a bare "0.4".
- The Sheet drawer traps focus, closes on Escape and returns focus to the tip row (`evidence-drawer.tsx:39-153`).
- Rows read as "source, claim, confidence, age" to screen readers; the crest is `aria-hidden`.
- Reduced motion turns the settlement draw into its final frame; sound is opt-in and never the only channel.
- At 360 px the inbox and drawer stack in one column; Evidence and Ask again are 44 px targets.
- "Absolute error" is explained once; the Withheld block is plain text, not a locked icon alone.

## Player mental model and learnability

- **Prerequisites:** the student knows advice can be wrong, that a source has a track record, and that an estimate is not a promise.
- **Likely misconception:** "If I know the error and the outcome, I can work out the true value." The Withheld block says the published error is a band, not an equation, and the true value stays private.
- **First success:** opening one tip, finding its source in the catalog and pinning it to the plan queue.
- **Teaching order:** what a tip is → who said it → how old it is → how wrong it has been → what to do with it → how it turned out.
- **Safe practice:** Practice mode with a replayable tip set; checking a tip against settlement costs nothing.

## Usability risks

- **An old tip is treated as fresh** - prevention: age on every slip, amber from the warning window, red past expiry; recovery: one click asks the source for a fresh read.
- **A confidence chip is read as a chance of profit** - prevention: the chip says "confidence in the estimate", not "chance of success"; recovery: the settlement card shows what confidence actually tracked.
- **A precise-looking ± band is read as a guarantee** - prevention: the band carries its unit and an estimate label and sits beside the source's accuracy; recovery: the check card compares it with realized outcomes.
- **Trust risk: a source ranking looks like truth** - prevention: no hidden-truth column exists, and the drawer names what is withheld; recovery: switching sources shows the disagreement.
- **An advisor is greyed out with no reason** - prevention: an unavailable advisor stays in the list with its phase and a reason line; recovery: the drawer offers a reminder for the phase it returns.

## Emotional experience and pacing

- **Before:** curiosity, the pleasant clutter of opinions on the kitchen table.
- **During:** judgment - comparing, discarding, committing to one tip.
- **After:** a small, honest reckoning at settlement: right, wrong or close.
- **Peak and ending:** the peak is a check that lands close after a hard call; the ending is a calibration strip that feels earned. Remove the feeling of being second-guessed by an invisible system.

## Juice and feedback moments

- **Tip arrives** (level 1): a paper slip rises into the inbox with the source crest; reduced motion: it appears; sound: none.
- **Settlement check lands** (level 2): the error bar draws from advice to realized and settles on the exact number; reduced motion: final bar; sound: one soft stamp, opt-in.
- **Advisor calibration milestone** (level 3): a small ribbon on the source row after five checked tips; reduced motion: static ribbon; sound: a short chime, opt-in.

## Open questions

- Should students see numeric bias, or only a word like "optimistic"?
- How many advisors can disagree before the inbox becomes noise rather than a lesson?
- Does a "withheld" marker build trust, or make students hunt for the hidden value?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every advice row shows its source name, confidence and age, and the value carries a unit or an honest "unit not published".
- [ ] No screen, tooltip or journal line exposes the concealed truth, directly or by reconstruction.
- [ ] A tip without a published error shows an honest qualitative state, not a made-up number.
- [ ] Settlement checks compare advice with realized outcomes on the same field.
- [ ] No advisor id, tip id or raw tool name appears in the inbox, drawer or journal; sources read as the catalog's name and topic.
- [ ] The settlement-day input is bounded to the field's window and defaults to the next settlement.
- [ ] The "Ask again" preview shows fee or waiver, accuracy band and bias before the player spends, and the drawer keeps a receipt afterwards.
- [ ] A test asserts that published error plus a later outcome cannot reconstruct the concealed truth.
- [ ] At 360 px the inbox, catalog and drawer have no horizontal overflow, and axe is clean with the drawer open.

## Core dependencies (out of scope)

- Advice accuracy, bias and absolute error are produced by the engine's advice simulation (`info-network.ts`, `info-advice.ts`); the UI displays them and never recomputes or fills them in.
- The hidden truth stays engine-owned: the UI can show a withheld marker but cannot show the value.
- Settlement values come from the engine's settlement and persisted forecast outcomes; the check card compares them and does not estimate them.
- A tip's unit and field identity must be published by the engine projection before the UI can label them honestly.
- A last-heard date and a per-source measured hit rate are engine data; until published, the UI keeps the explicit "not published" state.
