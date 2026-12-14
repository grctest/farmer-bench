# Feed disaster aid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-06-feed-disaster-aid.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Document filing, event-linked claiming, pool and cap checks, duplicate refusal and the 45-day receivable all exist as engine tools, but no notice card, program page, checklist, pool bar or claim tracker reaches the player, so a storm produces an opaque tool call instead of a deadline they can see.

## What the prompt asks for

- A disaster notice card in the inbox and plan queue when an event hits, with a countdown chip for the 30-day window.
- A program page with the published rate, shared pool and remaining, recovery cap, required documents and my claims table.
- A documents checklist naming each required document, where to get it, and its missing / attached / rejected status with reasons.
- A claim form where the event is restricted to live events, the loss summary is read-only, the amount is state-calculated and never typed, and the pool remaining is shown.
- A claim tracker: notice → filed → approved → payment due → paid, with today's marker and the exact due day.
- A payment that posts once as other income, survives the year boundary, appears in NAV and is shown on a receipt with the pool after.
- A pool bar with used and remaining, and an exhausted-pool note.
- Empty states ("No disaster events right now", "No claims yet") and duplicate claims refused as `ALREADY_FILED` with a link, never a silent failure.
- Warnings for no qualifying event, closed window, missing document, duplicate, pool exhaustion and recovery-cap reached, each leaving cash, feed and prior claims untouched.
- An AI trace that shows the model reading the event, checking documents, filing and reading the pending receivable, or a specific rejection.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice card with 30-day countdown | no | partial | no | Events live in `state.events`; `disasterAidStatus` lists an event only after a filing with all required documents exists (`engine/disaster-aid.ts:271-313`); `TurnContext` has no event field (`protocol.ts:1191-1219`) |
| Program page with rate, pool, cap and documents | no | partial | no | Rates, pools, notice and lag are constants (`engine/disaster-aid.ts:21-58`); `get_disaster_aid_status` returns pool, documents and max acres (`quotes.ts:912-945`); `ProgramsDesk` cannot show claims because filings are string keys |
| Documents checklist | no | partial | no | `file_disaster_aid_documents` validates and returns `MISSING_DOCUMENT` with the missing ids (`logistics.ts:2151-2238`); there is no checklist row UI or per-document status |
| Claim form with calculated amount | no | partial | partial | `claim_disaster_aid` computes payment from acres, pool and remaining recovery (`tools/registry/disaster-aid.ts:87-342`); the form is the generated schema with dozens of unrelated fallback fields (`input-schema-fallbacks.json`) |
| Claim tracker with due day | no | partial | partial | A filed claim appends a `grant_payment` scheduled item (`tools/registry/disaster-aid.ts:302-314`), which appears in deadlines with an amount but no enabling tool (`observe-alerts.ts:471-490`, `observe-views.ts:4467-4470`) |
| Pool remaining visible | no | partial | no | `disasterAidPoolRemaining` (`engine/disaster-aid.ts:230-238`) is only reachable through the status tool; no bar exists |
| Payment receipt as other income with NAV | no | partial | partial | The filing posts receivable + government payments (`tools/registry/disaster-aid.ts:264-280`); `grantReceiptsNight` settles cash on the due day (`transfers-night.ts:259-294`); the journal shows a code sentence and raw details (`journal-panel.tsx:159-224`) |
| Duplicate refused as `ALREADY_FILED` with a link | no | partial | no | Dedupe key and refusal (`tools/registry/disaster-aid.ts:72-79`, `tools/registry/disaster-aid.ts:250-263`); `language.ts` has no `ALREADY_FILED` entry (`language.ts:3-30`) |
| Recovery overlap with insurance | no | partial | no | Prior recovery sums aid plus settled insurance (`engine/disaster-aid.ts:171-217`) and caps payment (`:500-518`); no panel shows which source paid |
| AI trace of the filing | no | no | partial | `DecisionTracePanel` aggregates tool counts and errors by domain (`decision-trace.ts:166-241`); the transcript lists calls, codes and summaries (`RunDetail.tsx:607-620`) |

Legend: yes = the mode has a working, feature-specific path; partial = reachable only through a generic desk, form or trace; no = no mode-specific support.

## Gaps

- The notice the prompt centres on cannot exist yet: `get_disaster_aid_status` filters out any event without an already-filed, fully documented filing (`engine/disaster-aid.ts:271-284`), so the 30-day clock is invisible before the player files.
- There is no event projection in `TurnContext` (`protocol.ts:1191-1219`), no notice in the journal (events appear only in the previous day's recap at `observe-alerts.ts:310-322`), and no countdown chip anywhere.
- Filings are stored as string keys in `programsState.applications` (`tools/registry/disaster-aid.ts:288-299`); `collectEntityRecords` walks objects only (`records.ts:189-224`), so claims never appear in Programs, Records or the All-records list.
- The pending receivable appears as a bare `grant_payment` deadline with an amount and no enabling tool or "other income" label (`observe-alerts.ts:471-490`).
- The pool bar, recovery cap and prior recovery are only inside the tool result; `EngineSlice`-style rendering of `programHints` shows the raw application string (`market-desk.tsx:727`, `observe-views.ts:1253-1263`).
- No document status model reaches the client: missing, attached and rejected documents exist only as error payloads (`logistics.ts:2208-2216`).
- `language.ts` has no entries for `ALREADY_FILED`, `FUNDS_EXHAUSTED`, `MISSING_DOCUMENT`, `DEADLINE_PASSED`, `NO_LOSS_RECORD`, `DISASTER_PREREQUISITE_MISSING` or `RATES_PENDING`, so every refusal falls back to a humanized code (`language.ts:32-38`).
- `hints.ts` has no disaster hint (`hints.ts:3-32`), `glossary.ts` has no disaster-aid, notice-window or pool entry, and `suggestions.ts` never proposes a claim (`suggestions.ts:97-341`).
- The engine's own profit opportunity "Claim feed or grazing disaster aid" (`profit-opportunities.ts:266-271`) is not read by any frontend component.
- The claim form cannot show an estimate before commitment; `paymentCents` is returned only after the ledger entry is posted.

## Proposed UX

- **Disaster notice card** in the inbox and the Guided plan queue: event name and kind, loss day, "Notice window closes day 118 (17 days)", affected feed summary and a primary `Start claim` button. A calm amber chip inside 7 days.
- **Disaster aid page** (Office → Programs → Disaster aid): two tabs, Feed and Grazing; each shows the published rate per acre, a pool bar with used and remaining, the recovery cap, required documents and a claims table (event, filed day, status, amount, due day).
- **Documents checklist:** one row per required document (`feed_inventory`, `loss_evidence`) with its source, a status chip and the rejection reason; `Get it` opens the source.
- **Claim review:** event picker restricted to live events, read-only loss summary (loss day, acres, farm acreage cap), a calculated estimate labelled "Calculated by the program - not entered by you", the pool after the claim, the insurance-overlap line and a final confirmation.
- **Claim tracker:** a text timeline notice → filed → approved → payment due (45 days) → paid, with today's marker and the exact due date.
- **Receipt:** rate × eligible acres, capped amount, pool after, `Other income: $X` and the NAV delta.
- **Primary flow:** (1) the notice lands with the countdown; (2) the document checklist names what is missing; (3) filing requires a filed acreage report and active insurance, each linked; (4) the claim is filed with a reference; (5) the tracker shows the due day; (6) the payment posts and the notice is marked paid; (7) the claim history keeps the event.

## Data and server needs

- Add a `disasterAid` projection: active events (eventId, kind, lossDay, noticeClosesDay, affected feed), filings, required and filed documents, pool remaining, recovery cap, prior recovery split by source, existing claim status, due day and year.
- Change `disasterAidStatus` to include unfiled events (or add a separate notice view) so the countdown can render before a filing (`engine/disaster-aid.ts:271-313`).
- Surface filings as structured desk rows or records instead of string keys (`tools/registry/disaster-aid.ts:288-299`).
- Add `enablingTool` and a plain label to the `grant_payment` deadline (`observe-alerts.ts:471-490`).
- Include insurance recovery per event from `insuredRecoveryCentsForEvent` (`engine/disaster-aid.ts:171-197`) so the overlap row can name the source.
- Publish `DISASTER_AID_RATES_CENTS`, pool totals and `DISASTER_AID_LAG_DAYS` with an explicit "provisional" label (`engine/disaster-aid.ts:21-58`).
- Feed the `risk_disaster_aid` opportunity (`profit-opportunities.ts:266-271`) into the client suggestions.
- Keep the existing inbox `details` extraction (`manager.ts:172-192`); no new hidden data is required.

## Accessibility

- Countdowns are text plus a day number, never colour alone.
- Money uses tabular figures with units; rates are labelled per acre or per head as published.
- The claim timeline is a text list with statuses.
- Document rows are keyboard operable and announce their status.
- Errors are tied to the document or field that caused them.
- Reduced motion stops the countdown pulse; the number remains.

## Player mental model and learnability

- **Prerequisites:** the student knows a weather event can hit the farm and that a claim needs documents.
- **Likely misconception:** the player can claim whatever amount they type. The claim form must show a state-calculated amount with "calculated by the program, not entered by you".
- **First success:** open a notice, attach one document, and see the estimated payment calculated from the live event.
- **Teaching order:** the notice window, the documents, filing, the 45-day wait, then settlement.
- **Safe practice:** the claim tracker shows every stage before filing, and the review step restates the claim before the final confirm.

## Usability risks

- **Missing the 30-day notice window** - prevention: countdown chip on the notice card plus an inbox letter; recovery: a closed-window message that says what support, if any, remains.
- **Filing twice for the same event** - prevention: the event picker excludes events already claimed; recovery: `ALREADY_FILED` with a link to the existing claim.
- **Expecting cash on filing day** - prevention: the tracker shows the 45-day lag and the journal entry is a receivable, not cash; recovery: the exact due day on the tracker.
- **Pool exhaustion as a surprise** - prevention: the pool bar is visible before filing; recovery: a capped or unpaid explanation with the pool figures.
- **Trusting a provisional rate as final** - prevention: "provisional rate" beside every amount and the cap line on the receipt; recovery: the receipt shows the pool after and the cap that limited it.

## Emotional experience and pacing

- **Before:** stress and urgency - the storm already happened.
- **During:** focused, procedural work; each document tick is progress.
- **After:** relief at the receivable; patience for the lag.
- **Peak and ending:** the payment posting is the peak; the claim history is the ending. Remove helplessness by keeping a next step visible at every stage.

## Juice and feedback moments

- **Notice arrives** (Guided Farm level 2, Manual 1, AI cockpit 0): the inbox card slides in with the countdown; reduced motion: instant card; sound: alert chime, opt-in.
- **Claim filed** (Guided Farm level 2, Manual 1): the tracker advances to "filed" with a claim reference; reduced motion: instant; sound: stamp, opt-in.
- **Payment posted** (Guided Farm level 3 as a rare milestone, Manual 1, evidence 0): the other-income line and receipt land with the pool after, ending on the settled value; reduced motion: final values; sound: cash, opt-in.
- **Window warning** (Guided Farm level 1): the countdown turns amber inside 7 days; reduced motion: text only; sound: none.

## Open questions

- Is a 45-day lag too abstract in a game that runs a season, or is the wait exactly the lesson?
- Should pool competition from other claimants be visible, or stay anonymous?
- Which documents can we justify in-game without turning the claim into a form-filling chore?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can find a live event, see the deadline and file a claim without reading JSON or a tool name.
- [ ] The claim amount is always shown as calculated, never entered by the player.
- [ ] The 30-day notice window, required documents and 45-day lag are visible at the right moments.
- [ ] A duplicate claim is refused with a link to the existing one.
- [ ] The shared pool and recovery cap are visible before and after filing.
- [ ] One payment posts as other income, survives the year boundary and appears in the journal/NAV.
- [ ] Every rejection has a specific reason and a next valid action.
- [ ] Past claims remain inspectable after the event ends.

## Core dependencies (out of scope)

- Event generation, loss evaluation, rate and pool constants, acreage caps, the 45-day posting and recovery-stacking rules are engine-owned; the UI displays them and never computes an authoritative amount.
- Insurance and other recovery overlap is settled by the finance/insurance systems; the UI shows the combined outcome but does not decide it.
- Whether the pool is replenished is a core rule; the UI only reports the pool it is given.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The notice the prompt centres on cannot exist yet: `get_disaster_aid_status` filters out any event without an already-filed, fully documented filing (`engine/disaster-aid.ts:271-284`), so the 30-day clock is invisible before the player files. - still open
  - There is no event projection in `TurnContext` (`protocol.ts:1191-1219`), no notice in the journal (events appear only in the previous day's recap at `observe-alerts.ts:310-322`), and no countdown chip anywhere. - still open
  - Filings are stored as string keys in `programsState.applications` (`tools/registry/disaster-aid.ts:288-299`); `collectEntityRecords` walks objects only (`records.ts:189-224`), so claims never appear in Programs, Records or the All-records list. - still open
  - The pending receivable appears as a bare `grant_payment` deadline with an amount and no enabling tool or "other income" label (`observe-alerts.ts:471-490`). - still open
  - The pool bar, recovery cap and prior recovery are only inside the tool result; `EngineSlice`-style rendering of `programHints` shows the raw application string (`market-desk.tsx:727`, `observe-views.ts:1253-1263`). - still open
  - No document status model reaches the client: missing, attached and rejected documents exist only as error payloads (`logistics.ts:2208-2216`). - still open
  - `language.ts` has no entries for `ALREADY_FILED`, `FUNDS_EXHAUSTED`, `MISSING_DOCUMENT`, `DEADLINE_PASSED`, `NO_LOSS_RECORD`, `DISASTER_PREREQUISITE_MISSING` or `RATES_PENDING`, so every refusal falls back to a humanized code (`language.ts:32-38`). - still open
  - `hints.ts` has no disaster hint (`hints.ts:3-32`), `glossary.ts` has no disaster-aid, notice-window or pool entry, and `suggestions.ts` never proposes a claim (`suggestions.ts:97-341`). - still open
  - The engine's own profit opportunity "Claim feed or grazing disaster aid" (`profit-opportunities.ts:266-271`) is not read by any frontend component. - still open
  - The claim form cannot show an estimate before commitment; `paymentCents` is returned only after the ledger entry is posted. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
