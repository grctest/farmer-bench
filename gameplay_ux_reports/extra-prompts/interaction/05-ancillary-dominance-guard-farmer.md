# Side income that can't swallow the season - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/05-ancillary-dominance-guard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine caps phase and season income and reports a dominance flag in its result, but the player sees only a season-cap remainder, has no cap or strike meter, no preview of paid versus capped, and the dominance notice is technical copy rather than an explanation.

## What the prompt asks for

- **Real cash under a cap:** a capped-but-accepted job still posts cash, never zero and never a bare notice.
- **Dominance guard:** side income cannot outweigh the season's core farm result; the guard is enforced on the live path and explained.
- **Cap before strikes:** hitting the cap is not a rejection and never increments a strike counter or triggers a lockout.
- **Headroom visible:** phase cap, season room and strike status are visible before calling.
- **Offer clarity:** each offer shows what it pays, what it costs in hours, and how much the cap would clip.
- **Reconciliation:** history shows each call as paid, paid-in-part or refused, with reasons.
- **Where it appears:** the Side income panel (cap meters, offer list, strike status), the Finance desk, the season summary's ancillary share and the journal; Manual's `record_ancillary_income` and custom-job forms with a cap/headroom readout plus a history table; the AI cockpit's requested amount, cap applied, posted cash and strike recorded.
- **Never hide:** the difference between capped, refused and locked out.
- **Deal before commitment:** gross, capped, posted, cap meters after, and strike count after ("unchanged") before Take.
- **Receipt:** gross, capped, posted, ledger line, hours used and "A cap is not a rejection - no strike was recorded", until dismissed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capped call still posts real cash | yes | yes | partial | The engine posts `recordedCents` to the ledger (`finance.ts:3030-3135`); the journal receipt is generic (`journal-panel.tsx:192-251`) |
| Cap meter: phase | no | no | no | Phase caps exist in the engine ($60/$90/$45/$30, `ancillary-income.ts:16-27`) but no phase value is rendered anywhere |
| Cap meter: season | partial | partial | partial | Side income panel shows "season cap left $X" (`people-desk.tsx:826-831`) from `customHire.capCents` (`protocol.ts:1389-1395`, `observe-views.ts:1834-1837`) |
| Dominance guard explained | partial | partial | partial | `ancillaryDominanceGuard` exists (`ancillary-income.ts:182-198`); the result reports `dominanceTripped` and `dominanceBlocked` (`finance.ts:2989-3006`, `3050-3058`); the only player-facing trace is a notice with "high-severity: ancillary income reached a dominance ceiling; further capped work earns nothing" (`finance.ts:3154-3168`) |
| Guard enforced on the live path | yes | yes | yes | `dominanceBlocked` gates a zero post when a remaining cap is already 0 (`finance.ts:3005-3006`); there is no separate share-based block |
| Cap never counts as a strike | partial | partial | partial | A cap returns `code: 'OK'` with a reduced `recordedCents` (`finance.ts:3010-3030`), so it is not a failed envelope; the UI never says so and the generic guard strip shows per-tool failures (`farm-summary.tsx:119-155`) |
| Strike badge with reason and reset rule | partial | partial | partial | `GuardStrip` and `GuardSummary` show failures, locked state and clearing phase (`farm-summary.tsx:119-155`, `integrity-desk.tsx:237-279`); no ancillary-specific badge, last reason or reset rule |
| Lockout card with affected tools | no | no | no | No lockout card exists; only the per-tool guard line |
| Offers show pay, hours and cap clip | partial | partial | partial | Offers show id, rate and units (`people-desk.tsx:839-864`); no hours and no clipped amount |
| Preview: gross, capped, posted, meters after, strike after | no | no | no | `actionSummaryLines` has no ancillary case (`action-summary.ts:470-487`); the generic dry-run prints raw details (`action-dialog.tsx:467-506`) |
| Receipt: neutral, splits paid and capped, cites ledger | partial | partial | partial | The settlement ticket is generic (`settlement-preview.ts:62-92`, `175-217`); `cappedCents` matches the cents filter and can be classed as a credit row (`settlement-preview.ts:37-45`, `140-147`); no "no strike" sentence and no ledger id |
| History: Paid / Paid in part / Refused / Locked | no | no | no | No history table of ancillary calls exists in the UI |
| Distinct words for capped vs refused vs locked | partial | partial | partial | Error codes have plain copy (`language.ts:160-180`); a capped call has no word at all because it is `OK` |
| Automated side income tagged | no | no | no | The automation log lives in the Equipment desk (`equipment-desk.tsx:367`); nothing tags side income as automated |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **No cap meters.** The phase cap is never shown, and the season cap only as a remaining sentence in the People desk (`people-desk.tsx:826-831`); the dominance marker has no visual.
- **A capped call can be a bare notice.** When `recordedCents`, costs and liability are all zero, the engine returns `OK` with `recordedCents: 0` and `cappedCents: grossCents` (`finance.ts:3010-3030`) - exactly the zero-cash, bare-notice outcome the prompt forbids.
- **The dominance guard is not explained.** `dominanceTripped` and `dominanceBlocked` are in the result data (`finance.ts:3050-3058`, `3210-3211`) but no panel shows the current share or why this job would be blocked; the notice itself (`finance.ts:3154-3168`) is jargon.
- **A cap and a refusal look alike in the receipt.** Both surface as a generic ticket; `cappedCents` can even be styled as a credit (`settlement-preview.ts:37-45`, `140-147`), and the journal shows a code sentence (`journal-panel.tsx:192-251`).
- **No strike model surfaced.** The prompt promises a strike badge and lockout card; the UI has only the generic per-tool guard (`farm-summary.tsx:119-155`), with no "last reason" and no reset rule, and the ancillary path itself records no separate strike counter that I can find.
- **No history table.** Paid, paid-in-part and refused calls are not listed together, so reconciliation is impossible without reading the journal.
- **Offers are bare.** Rate and units only (`people-desk.tsx:839-864`); no hours, no pay range, no cap clip, no evidence requirement.
- **No automation tag.** If a night rule ever posts side income, nothing marks it as automated in the history.
- **The Side income panel is in People.** The prompt expects it in Finance; `FinanceDesk` has no ancillary section (`finance-desk.tsx:1029-1984`).

## Proposed UX

- **Side income panel (Finance desk):** two meters - phase and season - with used, remaining and a small marker where the dominance guard begins. The phase meter resets visibly at the phase boundary; both meters write the amounts in text ("$400 of $1,000 used · $600 left").
- **Offer list:** each row shows the job name and enterprise icon, hours, gross pay and a clipped line when the cap would bite ("cap pays $120 of $200"). A "needs" chip shows missing evidence or a licence.
- **Take preview:** gross, capped, posted, hours used, both meters after, and "Strikes after: unchanged" before Take is enabled. A guard block shows the current share and the sentence "Side income is already large for this season. This job would be refused - your farm result still counts."
- **Settlement receipt:** a neutral ticket - gross, capped, posted, ledger line, hours used - ending "A cap is not a rejection - no strike was recorded." It stays until dismissed and is mirrored in the journal.
- **Strike badge:** count, the last reason and how it resets, as a disclosure reachable before the first call; a lockout card lists the affected tools, the reset time and a support action.
- **History table:** date, offer, hours, gross, capped, posted and an outcome word (Paid, Paid in part, Refused, Locked), filterable.
- **Season summary share:** a small stamp with the side-income share of the season and the cap line drawn, only when the engine publishes the share.
- **Empty state:** "No side work right now. Offers appear through the season."
- **Primary flow:** read the meters -> pick an offer -> read the preview -> take it -> read the receipt -> check history.

## Data and server needs

- Publish phase cap, phase used/remaining, season used/remaining and the dominance share on the observation, not only in the tool result (`ancillary-income.ts:16-42`; today only `customHire.capCents` reaches the UI, `protocol.ts:1389-1395`).
- Publish an ancillary call history (day, phase, offer, hours, gross, capped, posted, outcome, ledger line id) and a strike record with count, last reason and reset rule if the system keeps one.
- Add the ancillary branch to the action summary and the settlement preview with explicit labels: `grossCents` -> Gross, `cappedCents` -> Not paid (cap), `recordedCents` -> Posted to cash, and the caps as limits rather than credits (`action-summary.ts:449-489`, `settlement-preview.ts:62-92`).
- Return a ledger line id in the tool result so the receipt can cite it (`finance.ts:3030-3135` posts the entry but the receipt has no id).
- Tag automated postings in the history when a night rule is the caller (`equipment-desk.tsx:367` is the only automation log today).
- Map the dominance notice to plain words in `language.ts` and give it an enabling tool.

## Accessibility

- Cap meters use text plus a pattern fill, and the remaining amount is always written out.
- Outcome words are spelled (Paid, Paid in part, Refused, Locked) and never conveyed by colour only.
- Money is tabular with a currency unit; capped amounts show both parts side by side.
- Keyboard: offer rows are focusable with a Take action; the strike explanation is a disclosure reachable before the first call.
- Reduced motion: meters snap; a capped row is outlined rather than shaken.
- Plain copy: "dominance" is explained as "side income is getting too big a share of the season".
- 360 px: the two cap meters stack with their remaining amounts, offer rows become cards, and Take is a 44 px target.
- Axe: no serious/critical violations on the panel and the strike disclosure; the meter's accessible value reads "used $400 of $1,000, $600 remaining", not a bare bar.

## Player mental model and learnability

- **Prerequisites:** the student knows side income exists and that seasons have totals.
- **Likely misconception:** a capped call failed and the player should stop calling; the receipt must say "paid in part - no strike" in the same place the player looks for errors.
- **First success:** a capped job that still puts cash in the bank.
- **Teaching order:** cap meter -> capped payment -> dominance guard -> genuine rejection -> strike and lockout.
- **Safe practice:** Practice mode where the cap is small and the guard can be reached without a real loss.

## Usability risks

- **A cap is read as a rejection** - prevention: distinct words, a neutral receipt and the explicit "no strike" line; recovery: the history explains each entry.
- **The player is afraid of the tool** - prevention: headroom always visible and the preview states what will happen; recovery: a help card with capped versus refused examples.
- **Strikes accumulate from legitimate calls** - prevention: the strike badge shows its last reason; recovery: a dispute action in the lockout card.
- **Cash shown differs from the ledger** - prevention: the receipt cites the ledger line; recovery: one tap opens that ledger entry.
- **Take is disabled during a guard block with no reason** - prevention: the block sentence with the current share under the button; recovery: a suggestion to do farm work first.
- **A missing cap value reads as unlimited** - prevention: "unavailable" beside the meter, never a full bar; recovery: the tooltip's last update.

## Emotional experience and pacing

- **Before:** temptation with a hint of caution.
- **During:** the satisfaction of working the cap efficiently.
- **After:** financial gain without guilt that the farm was neglected.
- **Peak and ending:** the peak is the last capped job of a phase still paying real money; the ending is the season chart showing side income as a healthy slice, not the whole pie. Remove fear of the strike system.

## Juice and feedback moments

- **Capped payment posts** (level 2): the receipt splits gross into paid and capped, and the cash figure settles at the posted value; reduced motion: instant split; sound: soft coin, opt-in.
- **Cap meter fills** (level 2): the bar reaches the marker and the next phase preview appears; reduced motion: static marker; sound: none.
- **Guard holds at season end** (level 3, earned): the summary chart stamps "Side income: 18% of the season" with the cap line drawn; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- Should the dominance guard ever block a job the player could really do, or only warn and cap?
- Is a strike system the right model for side income at all, or should invalid calls simply be refused?
- How should a student understand "dominating the score" without seeing the scoring formula?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A capped-but-accepted call posts a positive cash amount and reports the capped portion.
- [ ] Hitting the cap never increments a strike counter or triggers a lockout.
- [ ] A genuine rejection is visually and verbally distinct from a cap, and a strike is only recorded for a genuine rejection.
- [ ] The player can see phase cap, season room and strike status before calling the tool.
- [ ] The preview states the posted amount, the capped remainder and that no strike applies to a cap, before Take.
- [ ] A capped settlement's receipt is neutral in tone and never reads as an error.
- [ ] The strike badge names its last reason and reset rule, and a lockout lists the affected tools.
- [ ] History rows distinguish Paid, Paid in part, Refused and Locked in words.
- [ ] A test would fail if hitting the cap incremented a strike.

## Core dependencies (out of scope)

- Cap arithmetic, the dominance guard and strike policy are engine-owned (`ancillary-income.ts:16-42`, `182-198`; `finance.ts:2986-3006`); the UI displays their outcome and never re-derives it.
- The ledger posting for ancillary cash is the engine's authority; the receipt mirrors it.
- Season scoring is engine-owned; the summary only shows the side-income share the engine publishes.
- Whether a strike system exists at all for ancillary work is an engine policy question; the UI can only show what the engine records.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
