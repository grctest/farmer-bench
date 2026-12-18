# Grazing disaster aid - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/program-07-grazing-disaster-aid.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - grazing is a real aid kind with its own rate ($60/acre), pool ($15,000), required document (`pasture_records`) and a kind-aware claim tool, and the Disaster desk shows both kinds, the event, the recovery ledger and the acre cap. But nothing shows the two programs side by side with rates, pool totals or event kinds, there is no pasture-evidence chip, no claim form, no per-source recovery arithmetic and no tracker; the event set is identical for feed and grazing, and the state-backed filing demands all three documents even for a grazing claim. Since the previous report the claim tool gained kind-specific documents, the scheduled payment's due day appears as a generic deadline, and the receipt can show the pool after - but the rate still never appears on a receipt.

## What the prompt asks for

- Make grazing aid visibly distinct from feed aid: different rate, pool, documents and event kinds.
- Require a qualifying forage-disaster event on the loss day and pasture records from state, not a self-attested loss.
- Enforce the same discipline: 30-day notice, 45-day payment lag, one claim per event.
- Teach the double-recovery rule: feed aid, grazing aid and insurance cannot all pay for the same loss.
- Post one state-derived payment from the grazing pool and keep it durable through the year boundary and NAV.
- Let a second season reuse nothing from the first.
- Guided Farm: a grazing-loss notice in the inbox, a "Grazing aid vs feed aid" comparison strip, a pasture-evidence chip and the claim tracker.
- Manual: Records -> Programs -> Disaster aid -> Grazing, herd/pasture detail, the claim form, read-only status and the ledger receipt.
- AI cockpit: a trace of choosing grazing for a forage event, filing pasture evidence and handling the double-recovery check.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grazing notice with event kind, loss day and window | partial | partial | partial | Event cards show severity, days active/remaining and affected systems (`disaster-desk.tsx:68-90`); the notice deadline appears only when a filing exists (`:99-108`, computed `disaster-recovery-view.ts:222-229`); no inbox notice |
| Distinguish grazing from feed aid | no | partial | partial | The aid pools card lists both kinds with their own required documents (`disaster-desk.tsx:263-285`, documents from `disaster-aid.ts:240-245`), and the status tool takes a `kind` (`quotes.ts:922-925`), but there is no comparison strip, rate, pool total or per-kind event labelling |
| Program terms: grazing rate, pool, cap, documents | partial | partial | partial | Documents and acre cap show (`disaster-desk.tsx:275-277`); the $60/acre rate and $15,000 pool total are engine constants (`disaster-aid.ts:22-41`) never shown |
| Pasture evidence from state | partial | partial | partial | `pasture_records` is a required document (`disaster-aid.ts:28-31`, `:240-245`); it renders as a raw mono id (`disaster-desk.tsx:125-135`); the Animals desk has drought forage factor and forage cover (`animals-desk.tsx:1787-1801`) but the disaster card does not read them |
| File a claim for a forage event | partial | partial | partial | `claim_disaster_aid` is a generic specialist form (`disaster-aid.ts:81-335`); the filing tool is another generic form (`logistics.ts:2167-2256`); the event picker is not restricted by kind |
| Estimated aid from state, never typed | no | no | partial | The engine computes `min(acres x rate, pool, remaining cap)` (`disaster-aid.ts:517-524`); no UI shows it before filing |
| Pending receivable with 45-day due day | partial | partial | partial | The claim schedules `grant_payment` with `dueDay`/`dueYearIndex` (`disaster-aid.ts:274-307`) and returns them (`:321-328`); the due item appears as a generic deadline (`observe-alerts.ts:546-571`); no tracker |
| Recovery overlap by source (feed, grazing, insurance) | partial | partial | partial | The recovery ledger lists `aid` and `insurance` (`disaster-desk.tsx:54-62`, `disaster-recovery-view.ts:178-201`); aid is one combined figure, not split by feed or grazing |
| Duplicate claim status with a link | partial | partial | partial | `ALREADY_FILED` returns only key/kind/event/field (`disaster-aid.ts:248-256`); the sentence is generic (`language.ts:104-105`); no link |
| Payment receipt with rate and pool after | partial | partial | partial | The shared receipt is detail-driven (`action-dialog.tsx:1043-1133`, `settlement-preview.ts:37-49`); `paymentCents` and `poolRemainingCents` can show (`disaster-aid.ts:321-322`); no grazing rate or eligible amount |
| AI trace of program choice and recovery check | no | no | partial | No disaster mapping in `decision-trace.ts:5-103`; `claim_disaster_aid`, `file_disaster_aid_documents` and `get_disaster_aid_status` all group as `other` |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No comparison strip.** Feed and grazing are two kinds in one tool (`disaster-aid.ts:8-11`) but the desk never shows rate, pool total or documents side by side (`disaster-desk.tsx:263-285` lists pools without a program frame).
- **No pasture-evidence panel.** The filing stores acres and documents (`logistics.ts:2167-2256`), but no chip shows pasture acres from the farm, forage condition or whether the evidence matches the loss; the forage readings that exist live on another desk (`animals-desk.tsx:1787-1801`).
- **No claim form.** The generic dialog exposes raw fields (`disaster-aid.ts:81-335`); the event picker does not restrict to qualifying forage events, and the estimate is not previewed.
- **No program hint on the form.** A feed claim filed against a forage event is not distinguished by the engine, and no UI explains a mismatch or offers the grazing program (`language.ts` has no such code).
- **Recovery is not per source.** The ledger's `aid` source is one number (`disaster-recovery-view.ts:189-200`), so "after $X insurance and $Y feed aid, $Z remains" cannot be rendered.
- **No tracker or receipt.** (partially fixed) The due day is now a generic deadline (`observe-alerts.ts:546-571`) and the receipt can show the pool after (`disaster-aid.ts:321-322`), but there is no status ladder, no grazing rate and no NAV delta.
- **Documents are raw ids.** `pasture_records` and `loss_evidence` print in mono (`disaster-desk.tsx:125-135`) with no source or status beyond missing.
- **No teaching.** No grazing objective in `tutorial.ts:99-175`, no glossary entry for double recovery in `glossary.ts` (1-1124), no hint in `hints.ts:4-54`.
- **(new) The event set is the same for both programs.** `FORAGE_DISASTER_EVENTS` is one list used for feed and grazing alike (`disaster-aid.ts:13-20`, `:169-175`), so the "different event kinds" the comparison strip should teach do not exist in the engine.
- **(new) The filing demands all three documents.** `REQUIRED_AID_DOCUMENTS` includes `feed_inventory`, `pasture_records` and `loss_evidence` (`disaster-aid.ts:57-59`; enforced at `logistics.ts:2227-2235`), while a grazing claim only needs pasture records and loss evidence (`disaster-aid.ts:28-31`, `:154-158`). A grazing claimant must file feed inventory anyway.
- **(new) The "Acre cap" is farm acreage.** `maxAcres` sums field and pasture acres (`disaster-aid.ts:133-141`) and is labelled "Acre cap" (`disaster-desk.tsx:274-276`), which can read as a program limit.
- **(new) The status tool defaults to feed.** `get_disaster_aid_status` falls back to `feed` when no kind is passed (`quotes.ts:922-925`), so a grazing player must know to ask for it.

## Proposed UX

- **Grazing notice card (Inbox and plan queue):** "Forage loss event: drought, day 96. Grazing notice window closes day 126." with pasture affected and one "File grazing claim" verb.
- **Program comparison strip:** a real two-column table with row and column headers - Feed aid / Grazing aid - showing event kinds, rate per acre, pool total and remaining, documents and the unit each pays on. On the first claim it stays open beside the form.
- **Pasture evidence panel:** pasture acres from the farm, recorded forage condition (drought forage factor, cover days), the qualifying event, and a warning when the evidence does not match the loss; missing pasture reads "no pasture record - loss not measured", never 0 acres.
- **Claim form:** Event (qualifying forage events only, kind and loss day, never an event id), Evidence (read-only pasture acres and loss summary with units), Documents (rows with plain names, source and status), Review (event kind, loss day, pasture acres, documents, state-calculated estimate, remaining eligible after other recoveries), Confirm. No amount field.
- **Recovery overlap panel:** a small table with one row per source (grazing aid, feed aid, insurance) and the amount already paid, a plain summary "after $X insurance and $Y feed aid, $Z remains", and the remaining-eligible figure repeated on the receipt.
- **Claim tracker:** `notice -> filed -> approved -> payment due -> paid` with the claim reference, due day and the pool bar beside it.
- **Payment receipt:** grazing rate x acres, pool after, NAV delta and the recovery arithmetic, kept until dismissed.
- **Manual path:** Records -> Programs -> Disaster aid -> Grazing, herd/pasture detail, the claim form, read-only status and the ledger receipt.
- **AI cockpit:** a trace card that shows the program chosen for the event kind, the pasture evidence read and the recovery check; a second filing on the same event shows the rejection and no ledger change.

## Data and server needs

- Split the recovery ledger by aid kind: the farm-scoped recovery key aggregates aid (`disaster-recovery-view.ts:118-128`, `:178-201`; `disaster-aid.ts:178-234`); expose feed aid and grazing aid separately alongside insurance.
- Publish the grazing rate and pool total (`disaster-aid.ts:22-41`).
- Per-kind status is now available (`get_disaster_aid_status` at `quotes.ts:912-945`); the desk should use it rather than a second hand-built view (`disaster-recovery-view.ts:136-314`).
- Join pasture acres and forage-condition evidence from the Animals desk into the grazing evidence panel (`animals-desk.tsx:1787-1801`).
- Settle the document inconsistency between the filing set and the kind-specific claim set (`disaster-aid.ts:28-31`, `:57-59`, `:154-158`).
- Curate `claim_disaster_aid` inputs (event picker, document rows) instead of the generic schema (`disaster-aid.ts:81-335`).
- Publish the scheduled receivable to the desk (`disaster-aid.ts:274-307`).
- Map `claim_disaster_aid`, `file_disaster_aid_documents` and `get_disaster_aid_status` into `decision-trace.ts` (`:5-103`).

## Accessibility

- The comparison strip is a real table with headers, collapsing to two labelled lists at 360 px rather than a squeezed table.
- Countdowns read as text ("11 days left"); money and acres use tabular figures with units.
- The recovery panel leads with a plain-language summary line above the table.
- Form errors attach to their fields; documents are labelled buttons announcing status.
- Reduced motion removes the pool-bar animation; the numbers remain.
- Keyboard path: comparison strip (read as a table) -> claim form (event -> document rows -> confirm); Escape closes with a discard guard and focus returns to the grazing notice.
- At 360 px rows and buttons are 44 px; axe is clean on program page, claim form and receipt; visible labels match accessible names ("File grazing claim", "View recovery overlap").

## Player mental model and learnability

- **Prerequisites:** the student owns livestock and pasture and has seen the feed-aid program.
- **Likely misconception:** grazing aid is feed aid under another name. The comparison strip must show different rate, pool and documents side by side - and honestly note where event kinds are shared.
- **First success:** pick grazing aid for a forage event from the comparison strip and see the pasture evidence accepted.
- **Teaching order:** which program fits the event, pasture evidence, filing, then the recovery overlap.
- **Safe practice:** the comparison strip stays open during the first claim and the estimate is previewed before the confirm.

## Usability risks

- **Choosing feed aid for a forage event** - prevention: the event kind drives a program hint on the claim form; recovery: the form explains the mismatch and offers the grazing program.
- **Double recovery with insurance or feed aid** - prevention: the recovery panel lists every source before filing; recovery: "remaining eligible" shrinks to zero with an explicit explanation.
- **Missing pasture evidence** - prevention: an evidence chip names what is required and what is missing; recovery: a link to where the pasture record is kept.
- **Filing a duplicate claim** - prevention: claimed events are excluded from the picker; recovery: a link to the existing claim and its status.
- **The remaining-eligible figure read as a fresh payment** - prevention: the recovery panel shows each source and amount above the remaining figure, with a sentence "after $X insurance and $Y feed aid, $Z remains"; recovery: the receipt repeats the arithmetic.
- **A missing pasture record read as no loss** - prevention: the evidence panel says "no pasture record" and "loss not measured", never 0 acres; recovery: a link to record pasture.
- **A grazing filing refused for a feed document** - prevention: the filing checklist says which documents the shared filing requires versus which the claim needs (`disaster-aid.ts:57-59`, `:154-158`); recovery: the row names the missing document and its source.

## Emotional experience and pacing

- **Before:** worry about the herd and the burned pasture.
- **During:** comparison and evidence gathering; a sense of doing it properly.
- **After:** relief at the payment and trust because the overlap was shown, not hidden.
- **Peak and ending:** the grazing-pool payment is the peak; the recovery-overlap panel is the ending. Remove the suspicion that insurance silently ate the aid.

## Juice and feedback moments

- **Comparison strip opens** (level 1): two columns fill with each program's own rate, pool and documents; reduced motion: same; sound: none.
- **Claim filed** (level 2): the tracker advances with the claim reference; reduced motion: instant; sound: stamp, opt-in.
- **Recovery overlap settles** (level 2): the remaining-eligible figure resolves in plain arithmetic beside each source; reduced motion: final number; sound: none.
- **Payment posted** (level 3): the receipt posts and the pool bar drops by the amount; reduced motion: final values; sound: cash, opt-in.

## Open questions

- Can students reliably tell the two disaster programs apart, and does the comparison strip fix it when the event kinds are shared?
- Should insurance recovery be shown before the player files, or only after the claim is assessed?
- Can a student read and trust the forage-condition record that currently lives on the Animals desk?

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
- [ ] No raw tool name, JSON, event id or rejection code appears on a player surface.
- [ ] The review step shows the event kind, loss day, pasture acres, documents, calculated estimate and remaining eligible amount before confirm.
- [ ] Filing and payment each end in a receipt stage with a next step, in one shell with the program page and tracker.
- [ ] The comparison strip is a real table with headers and collapses to labelled lists at 360 px with no horizontal overflow; targets are 44 px, axe is clean, and a test names the double-recovery cap.
- [ ] A missing pasture record reads "loss not measured", never 0 acres.

## Core dependencies (out of scope)

- Forage event generation, loss evaluation, rates, pools, acreage caps, posting and recovery-stacking rules are engine-owned (`disaster-aid.ts:22-54`, `:379-548`).
- Insurance overlap is settled by the insurance system; the UI reports the combined outcome but does not decide it.
- Pasture condition is derived from the environmental systems; the UI shows what they publish.
