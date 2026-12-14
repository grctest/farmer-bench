# Grazing disaster aid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-07-grazing-disaster-aid.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Grazing claims run through the same real engine path as feed claims - pasture documents, its own $15,000 pool, the shared recovery cap and the 45-day receivable - but nothing in the dashboard distinguishes the two programs, shows pasture evidence or explains double recovery, so the player cannot even discover that grazing aid exists.

## What the prompt asks for

- A grazing-loss notice in the inbox when a forage event hits, with the event kind, loss day, 30-day window and pasture affected.
- A program comparison strip with two columns - Feed aid / Grazing aid - showing each program's event kinds, rate, pool and documents so they are visibly different.
- A pasture evidence panel with pasture acres from the farm, recorded forage condition, the qualifying event, and a warning when evidence does not match the loss.
- A claim form restricted to qualifying forage events, with a read-only loss summary, document rows, a state-derived estimate and a confirmation.
- A recovery overlap panel listing every source (feed aid, grazing aid, insurance) and a "remaining eligible" figure so double payment is impossible.
- A tracker notice → filed → approved → payment due → paid with a pool bar beside it.
- Warnings for no active forage event, wrong program chosen, closed window, missing document, duplicate claim, exhausted pool and double-recovery cap.
- An AI trace that shows the model choosing grazing aid for a forage event, filing pasture evidence and handling the recovery check.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grazing notice with window | no | partial | no | Events are in `state.events`; `disasterAidStatus(state, 'grazing')` lists only events already filed with pasture documents (`engine/disaster-aid.ts:255-313`); no frontend reads events (`protocol.ts:1191-1219`) |
| Feed vs grazing comparison strip | no | partial | no | Both kinds and their rates/pools exist (`engine/disaster-aid.ts:7-40`); `get_disaster_aid_status` defaults `kind` to `feed` and shows one tab at a time (`quotes.ts:922-926`); no comparison UI exists |
| Pasture evidence panel | no | partial | no | `KIND_DOCUMENTS.grazing = ['pasture_records']` (`tools/registry/disaster-aid.ts:27-30`) and `aidRequiredDocuments` (`:223-228`); pasture acres come from field state (`:117-125`); the client shows no pasture evidence |
| Claim form restricted to forage events | no | partial | partial | `claim_disaster_aid` validates the event and documents (`tools/registry/disaster-aid.ts:87-342`); the picker is a free-form `eventId` field in the generated schema (`input-schema-fallbacks.json`) |
| Recovery overlap panel | no | partial | no | `disasterRecoveryKey` and prior recovery (`engine/disaster-aid.ts:161-221`), cap at the highest rate (`:29-32`, `:219-221`), payment capped by remaining recovery (`:500-518`); no panel names the sources |
| Tracker with pool bar | no | partial | no | Pool remaining (`engine/disaster-aid.ts:230-238`) and the scheduled `grant_payment` (`:302-314`, `observe-alerts.ts:471-490`); no tracker or bar |
| Duplicate claim refused with link | no | partial | no | Dedupe key and `ALREADY_FILED` (`tools/registry/disaster-aid.ts:72-79`, `:250-263`); `language.ts` has no entry for that code (`language.ts:3-30`) |
| Payment receipt with pool after | no | partial | partial | Ledger posting (`tools/registry/disaster-aid.ts:264-280`) and night settlement (`transfers-night.ts:259-294`); the journal shows a code sentence and details (`journal-panel.tsx:159-224`) |
| AI trace of program choice | no | no | partial | `DecisionTracePanel` aggregates tool counts and errors by domain (`decision-trace.ts:166-241`); the transcript shows calls, codes and summaries (`RunDetail.tsx:607-620`) |

Legend: yes = the mode has a working, feature-specific path; partial = reachable only through a generic desk, form or trace; no = no mode-specific support.

## Gaps

- The two aid kinds are indistinguishable in the UI: both are the same `claim_disaster_aid` button in the specialist wall (`action-catalog.ts:1222-1243`), and the only status tool defaults to feed (`quotes.ts:922-926`).
- There is no grazing notice. The 30-day window is not a deadline, and `get_disaster_aid_status` hides an event until the player has already filed pasture documents (`engine/disaster-aid.ts:271-284`).
- Pasture evidence has no surface: pasture acres are summed from fields (`engine/disaster-aid.ts:117-125`), but no panel shows which pasture record supports the loss or what forage condition it reports.
- The recovery overlap is computed but never shown: prior recovery already includes settled insurance (`engine/disaster-aid.ts:171-217`), and the cap is acres × the maximum of the two rates (`:29-32`), so a feed claim can silently consume a grazing claim's headroom.
- `claim_disaster_aid` takes `kind`, `eventId`, `lossDay`, `acres` and `filedDocuments` as free text in a form with dozens of unrelated fallback keys; the estimate is not visible before filing.
- The pool bar is absent; pool remaining only appears inside the tool result, and `programHints` shows the raw application string (`market-desk.tsx:727`, `observe-views.ts:1253-1263`).
- Claims are string keys in `programsState.applications`, so `collectEntityRecords` never turns them into records (`records.ts:189-224`) and the Programs desk and claim history cannot list them.
- `language.ts` lacks `ALREADY_FILED`, `FUNDS_EXHAUSTED`, `MISSING_DOCUMENT`, `DEADLINE_PASSED`, `NO_LOSS_RECORD` and `CLAIM_DENIED` entries, so refusals read as generic humanized codes (`language.ts:32-38`).
- No hint, glossary entry or suggestion mentions grazing aid (`hints.ts:3-32`, `glossary.ts`, `suggestions.ts:97-341`); the engine opportunity (`profit-opportunities.ts:266-271`) is not surfaced.
- The claim's receivable surfaces only as a `grant_payment` deadline with an amount and no enabling tool (`observe-alerts.ts:471-490`).

## Proposed UX

- **Grazing notice card:** `🐄 forage loss` event kind, loss day, "Notice window closes day 118", pasture affected and `File grazing claim`.
- **Program comparison strip** at the top of the Disaster aid desk: two columns, Feed aid and Grazing aid, each with event kinds, rate per acre, pool with remaining, required documents and a "this one applies when…" line. The strip stays open during the first claim.
- **Pasture evidence panel:** pasture acres from the farm, recorded forage condition, the qualifying event and a warning chip when the evidence does not match the loss.
- **Claim review:** event restricted to qualifying forage events, read-only loss summary, document rows, a calculated estimate, the recovery overlap line and a confirmation.
- **Recovery overlap panel:** a small table - Insurance settled $X, Feed aid $Y, Grazing aid $Z - and a bold "Remaining eligible $R" with the cap that produced it.
- **Tracker:** notice → filed → approved → payment due → paid, with the pool bar beside it and the exact due day.
- **Primary flow:** (1) the forage notice arrives; (2) the comparison strip explains why this is grazing aid; (3) the pasture evidence panel names what is missing; (4) filing shows the estimate and the overlap; (5) the tracker shows the 45-day due day; (6) the payment posts and the pool drops.

## Data and server needs

- Add a `disasterAid` projection for both kinds: active events, filings, documents, pool remaining, recovery cap and prior recovery split into insurance, feed aid and grazing aid, claim status and due day.
- Extend `disasterAidStatus` to include unfiled events and to return both kinds in one payload so the comparison strip needs one call (`engine/disaster-aid.ts:255-313`).
- Expose `insuredRecoveryCentsForEvent` (`engine/disaster-aid.ts:171-197`) and the recovery key value (`:199-221`) as named rows rather than summing them invisibly.
- Project pasture acres, forage condition and the pasture record reference from field/herd state next to the claim.
- Turn filings into structured records or desk rows instead of string keys (`tools/registry/disaster-aid.ts:288-299`).
- Add `enablingTool` and a plain label to the `grant_payment` deadline (`observe-alerts.ts:471-490`).
- Surface the `risk_disaster_aid` opportunity (`profit-opportunities.ts:266-271`) and keep the provisional-rate label from `DISASTER_AID_RATES_CENTS` (`engine/disaster-aid.ts:21-27`).
- No new hidden data is needed; the existing tool outputs already carry rates, caps and pool figures.

## Accessibility

- The comparison strip is a real table with headers, not colour-coded columns.
- Countdowns read as text ("11 days left").
- Money and acres use tabular figures with units.
- The recovery panel has a plain-language summary line above the table.
- Form errors attach to their fields.
- Reduced motion removes the pool-bar animation; the numbers remain.

## Player mental model and learnability

- **Prerequisites:** the student owns livestock and pasture and has seen the feed-aid program.
- **Likely misconception:** grazing aid is feed aid under another name. The comparison strip must show different event kinds, rate, pool and documents side by side.
- **First success:** pick grazing aid for a forage event from the comparison strip and see the pasture evidence accepted.
- **Teaching order:** which program fits the event, pasture evidence, filing, then the recovery overlap.
- **Safe practice:** the comparison strip stays open during the first claim and the estimate is previewed before the confirm.

## Usability risks

- **Choosing feed aid for a forage event** - prevention: the event kind drives a program hint on the claim form; recovery: the form explains the mismatch and offers the grazing program.
- **Double recovery with insurance or feed aid** - prevention: the recovery panel lists every source before filing; recovery: "remaining eligible" shrinks to zero with an explicit explanation.
- **Missing pasture evidence** - prevention: an evidence chip on the claim names what is required; recovery: a link to where the pasture record is kept.
- **Filing a duplicate claim** - prevention: claimed events are excluded from the picker; recovery: a link to the existing claim and its status.
- **Trusting a pool number that is only in a tool response** - prevention: the pool bar is on the page with a "provisional" label; recovery: the receipt shows the pool after the payment (`tools/registry/disaster-aid.ts:324-329`).

## Emotional experience and pacing

- **Before:** worry about the herd and the burned pasture.
- **During:** comparison and evidence gathering; a sense of doing it properly.
- **After:** relief at the payment; trust because the overlap was shown, not hidden.
- **Peak and ending:** the grazing-pool payment is the peak; the recovery-overlap panel is the ending. Remove the suspicion that insurance already ate the aid silently.

## Juice and feedback moments

- **Comparison strip opens** (Guided Farm level 1, Manual 1, AI cockpit 0): two columns fill with each program's own rate, pool and documents; reduced motion: same; sound: none.
- **Claim filed** (Guided Farm level 2, Manual 1): the tracker advances with the claim reference; reduced motion: instant; sound: stamp, opt-in.
- **Recovery overlap settles** (Guided Farm level 2, Manual 1): the remaining-eligible figure resolves in plain arithmetic beside each source; reduced motion: final number; sound: none.
- **Payment posted** (Guided Farm level 3 as a rare milestone, Manual 1, evidence 0): the receipt posts and the pool bar drops by the amount; reduced motion: final values; sound: cash, opt-in.

## Open questions

- Can students reliably tell the two disaster programs apart, and does the comparison strip fix it?
- Should insurance recovery be shown before the player files, or only after the claim is assessed?
- Can a student read and trust the forage-condition record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell grazing aid apart from feed aid without reading JSON or a tool name.
- [ ] A claim requires a real forage event and pasture evidence from the farm.
- [ ] The amount is calculated, never entered.
- [ ] The 30-day notice and 45-day lag are visible at the right moments.
- [ ] A duplicate claim is refused with a link to the existing one.
- [ ] The recovery overlap panel prevents double payment with feed aid or insurance.
- [ ] One payment posts from the grazing pool and survives the year boundary and NAV.
- [ ] Past claims remain inspectable after the event ends.

## Core dependencies (out of scope)

- Forage event generation, loss evaluation, rates, pools, acreage caps, posting and recovery-stacking rules are engine-owned.
- Insurance overlap is settled by the insurance system; the UI reports the combined outcome but does not decide it.
- Pasture condition is derived from the environmental systems; the UI shows what they publish.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The two aid kinds are indistinguishable in the UI: both are the same `claim_disaster_aid` button in the specialist wall (`action-catalog.ts:1222-1243`), and the only status tool defaults to feed (`quotes.ts:922-926`). - still open
  - There is no grazing notice. The 30-day window is not a deadline, and `get_disaster_aid_status` hides an event until the player has already filed pasture documents (`engine/disaster-aid.ts:271-284`). - still open
  - Pasture evidence has no surface: pasture acres are summed from fields (`engine/disaster-aid.ts:117-125`), but no panel shows which pasture record supports the loss or what forage condition it reports. - still open
  - The recovery overlap is computed but never shown: prior recovery already includes settled insurance (`engine/disaster-aid.ts:171-217`), and the cap is acres × the maximum of the two rates (`:29-32`), so a feed claim can silently consume a grazing claim's headroom. - still open
  - `claim_disaster_aid` takes `kind`, `eventId`, `lossDay`, `acres` and `filedDocuments` as free text in a form with dozens of unrelated fallback keys; the estimate is not visible before filing. - still open
  - The pool bar is absent; pool remaining only appears inside the tool result, and `programHints` shows the raw application string (`market-desk.tsx:727`, `observe-views.ts:1253-1263`). - still open
  - Claims are string keys in `programsState.applications`, so `collectEntityRecords` never turns them into records (`records.ts:189-224`) and the Programs desk and claim history cannot list them. - still open
  - `language.ts` lacks `ALREADY_FILED`, `FUNDS_EXHAUSTED`, `MISSING_DOCUMENT`, `DEADLINE_PASSED`, `NO_LOSS_RECORD` and `CLAIM_DENIED` entries, so refusals read as generic humanized codes (`language.ts:32-38`). - still open
  - No hint, glossary entry or suggestion mentions grazing aid (`hints.ts:3-32`, `glossary.ts`, `suggestions.ts:97-341`); the engine opportunity (`profit-opportunities.ts:266-271`) is not surfaced. - still open
  - The claim's receivable surfaces only as a `grant_payment` deadline with an amount and no enabling tool (`observe-alerts.ts:471-490`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
