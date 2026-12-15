# Grazing disaster aid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-07-grazing-disaster-aid.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine treats grazing as its own aid kind with its own rate, pool and pasture document, and the Disaster desk shows the event, pool and recovery ledger, but there is no grazing-versus-feed comparison, no pasture-evidence chip, no claim form and no per-source recovery arithmetic.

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
| Grazing notice with event kind, loss day and window | partial | partial | partial | Disaster desk event cards show severity, days active/remaining and affected systems (`disaster-desk.tsx:75-88`); the notice deadline appears only when a filing exists (`disaster-recovery-view.ts:222-230`); no inbox notice |
| Distinguish grazing from feed aid | no | no | no | Both kinds share one desk and one event list (`disaster-desk.tsx:226-284`); no comparison strip or per-kind event labelling |
| Program terms: grazing rate, pool, cap, documents | partial | partial | partial | Aid pools card lists pool remaining, acre cap and required documents per kind (`disaster-desk.tsx:262-284`); the $60/acre rate and $15,000 pool total are not shown as terms |
| Pasture evidence from state | partial | partial | partial | `pasture_records` is a required document id (`disaster-aid.ts:27-30`, `:36-56`); the event card lists it as a raw mono id (`disaster-desk.tsx:124-135`); no pasture acres or forage-condition panel |
| File a claim for a forage event | partial | partial | partial | `claim_disaster_aid` is a specialist action (`office-dialog.tsx:609-620`, `action-catalog.ts:2664-2705`); the generic form takes raw `kind`, `eventId`, `lossDay`, `filedDocuments` |
| Estimated aid from state, never typed | no | no | partial | The engine computes the payment (`disaster-aid.ts:166-182`, `:328-335`); no UI shows it before filing |
| Pending receivable with 45-day due day | no | no | partial | A `grant_payment` is scheduled (`disaster-aid.ts:302-314`); no tracker renders it |
| Recovery overlap by source (feed, grazing, insurance) | partial | partial | partial | Recovery ledger lists `aid` and `insurance` sources (`disaster-desk.tsx:53-61`, `disaster-recovery-view.ts:190-202`); aid is one combined figure, not split by feed or grazing |
| Duplicate claim status with a link | partial | partial | partial | `ALREADY_FILED` is returned (`disaster-aid.ts:257-263`) and explained (`language.ts:99-100`); no link to the existing claim |
| Payment receipt with rate and pool after | partial | partial | partial | Generic receipt prints up to four cents fields (`action-dialog.tsx:883-975`); no grazing rate, pool-after or NAV line |
| AI trace of program choice and recovery check | no | no | partial | `claim_disaster_aid` has no domain prefix in `decision-trace.ts` (`:3-95`); the choice is not grouped or explained |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No comparison strip.** Feed and grazing are two kinds in one tool (`disaster-aid.ts:8-11`) but the desk never shows rate, pool or documents side by side (`disaster-desk.tsx:262-284` lists pools without a program frame).
- **No pasture-evidence panel.** The filing stores acres and documents (`disaster-aid.ts:60-75`), but no chip shows pasture acres from the farm, forage condition or whether evidence matches the loss.
- **No claim form.** The generic dialog exposes raw fields (`action-catalog.ts:2664-2705`); the event picker does not restrict to qualifying forage events, and the estimate is not previewed.
- **No program hint on the form.** A feed claim filed against a forage event is only rejected by the engine (`evaluateDisasterAid`); no UI explains the mismatch or offers the grazing program (`language.ts:97-124` has no such code).
- **Recovery is not per source.** The ledger's `aid` source is one number (`disaster-recovery-view.ts:190-202`), so "after $X insurance and $Y feed aid, $Z remains" cannot be rendered.
- **No tracker or receipt.** The scheduled payment is invisible (`disaster-aid.ts:302-314`) and the generic receipt has no pool-after line (`action-dialog.tsx:883-975`).
- **Documents are raw ids.** `pasture_records` and `loss_evidence` print in mono (`disaster-desk.tsx:120`, `:132`) with no source or status beyond missing.
- **No teaching.** No grazing objective (`tutorial.ts:97-173`), no glossary entry for double recovery, no hint (`hints.ts:3-42`).

## Proposed UX

- **Grazing notice card (Inbox and plan queue):** "Forage loss event: drought, day 96. Grazing notice window closes day 126." with pasture affected and one "File grazing claim" verb.
- **Program comparison strip:** a real two-column table with row and column headers - Feed aid / Grazing aid - showing event kinds, rate per acre, pool total and remaining, documents and the unit each pays on. On the first claim it stays open beside the form.
- **Pasture evidence panel:** pasture acres from the farm, recorded forage condition, the qualifying event, and a warning when the evidence does not match the loss; missing pasture reads "no pasture record - loss not measured", never 0 acres.
- **Claim form:** Event (qualifying forage events only, kind and loss day, never an event id), Evidence (read-only pasture acres and loss summary with units), Documents (rows with plain names, source and status), Review (event kind, loss day, pasture acres, documents, state-calculated estimate, remaining eligible after other recoveries), Confirm. No amount field.
- **Recovery overlap panel:** a small table with one row per source (grazing aid, feed aid, insurance) and the amount already paid, a plain summary "after $X insurance and $Y feed aid, $Z remains", and the remaining-eligible figure repeated on the receipt.
- **Claim tracker:** `notice -> filed -> approved -> payment due -> paid` with the claim reference, due day and the pool bar beside it.
- **Payment receipt:** grazing rate x acres, pool after, NAV delta and the recovery arithmetic, kept until dismissed.
- **Manual path:** Records -> Programs -> Disaster aid -> Grazing, herd/pasture detail, the claim form, read-only status and the ledger receipt.
- **AI cockpit:** a trace card that shows the program chosen for the event kind, the pasture evidence read and the recovery check; a second filing on the same event shows the rejection and no ledger change.

## Data and server needs

- Split the recovery ledger by aid kind: the farm-scoped recovery key currently aggregates aid (`disaster-recovery-view.ts:190-202`, `disaster-aid.ts:183-205`); expose feed aid and grazing aid separately alongside insurance.
- Project `get_disaster_aid_status` (`quotes.ts:915`) per kind with rate, pool, acre cap, documents, notice deadline and filed events.
- Publish pasture acres and forage-condition evidence on the event record (`disaster-aid.ts:60-75`).
- Curate `claim_disaster_aid` inputs (event picker, document rows) instead of the generic schema (`action-catalog.ts:2664-2705`).
- Publish the scheduled receivable to the desk (`disaster-aid.ts:302-314`).
- Map `claim_disaster_aid`, `file_disaster_aid_documents` and `get_disaster_aid_status` into `decision-trace.ts` (`:3-95`).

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
- **Likely misconception:** grazing aid is feed aid under another name. The comparison strip must show different event kinds, rate, pool and documents side by side.
- **First success:** pick grazing aid for a forage event from the comparison strip and see the pasture evidence accepted.
- **Teaching order:** which program fits the event, pasture evidence, filing, then the recovery overlap.
- **Safe practice:** the comparison strip stays open during the first claim and the estimate is previewed before the confirm.

## Usability risks

- **Choosing feed aid for a forage event** - prevention: the event kind drives a program hint on the claim form; recovery: the form explains the mismatch and offers the grazing program.
- **Double recovery with insurance or feed aid** - prevention: the recovery panel lists every source before filing; recovery: "remaining eligible" shrinks to zero with an explicit explanation.
- **Missing pasture evidence** - prevention: an evidence chip names what is required; recovery: a link to where the pasture record is kept.
- **Filing a duplicate claim** - prevention: claimed events are excluded from the picker; recovery: a link to the existing claim and its status.
- **The remaining-eligible figure read as a fresh payment** - prevention: each source and amount is shown above the figure with the sentence "after $X insurance and $Y feed aid, $Z remains"; recovery: the receipt repeats the arithmetic.
- **A missing pasture record read as no loss** - prevention: the panel says "no pasture record" and "loss not measured", never 0 acres; recovery: a link to record pasture.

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
- [ ] No raw tool name, JSON, event id or rejection code appears on a player surface.
- [ ] The review step shows the event kind, loss day, pasture acres, documents, calculated estimate and remaining eligible amount before confirm.
- [ ] Filing and payment each end in a receipt stage with a next step, in one shell with the program page and tracker.
- [ ] The comparison strip is a real table with headers and collapses to labelled lists at 360 px with no horizontal overflow; targets are 44 px, axe is clean, and a test names the double-recovery cap.
- [ ] A missing pasture record reads "loss not measured", never 0 acres.

## Core dependencies (out of scope)

- Forage event generation, loss evaluation, rates, pools, acreage caps, posting and recovery-stacking rules are engine-owned (`disaster-aid.ts:8-56`, `:166-205`).
- Insurance overlap is settled by the insurance system; the UI reports the combined outcome but does not decide it.
- Pasture condition is derived from the environmental systems; the UI shows what they publish.
