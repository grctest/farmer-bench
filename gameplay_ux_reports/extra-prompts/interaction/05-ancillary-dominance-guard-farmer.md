# Side income that can't swallow the season - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/05-ancillary-dominance-guard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine caps ancillary income per phase and season, returns paid/capped/dominance details and never turns a cap into an error, but there is no Side income panel, cap meter or history, no strike or lockout system exists to reconcile, and a guard-blocked call can return OK with zero cash.

## What the prompt asks for

- **Real cash under a cap:** a capped-but-accepted job still posts cash - never zero and never a bare notice.
- **Dominance guard:** side income cannot outweigh the season's core farm result; the guard is enforced on the live path and explained.
- **Cap before strikes:** hitting the cap is not a rejection and never increments a strike counter or triggers a lockout.
- **Headroom visible:** the player sees the phase cap, the season room and their strike status before calling.
- **Offer clarity:** each offer shows what it pays, what it costs in hours and how much of it the cap would clip.
- **Reconciliation:** the history shows each call as paid, paid-in-part or refused, with reasons.
- **Where it appears:** Guided Farm's Side income panel, Finance desk, season summary ancillary share and journal; Manual's `record_ancillary_income` and custom-job forms with a cap/headroom readout and a history table; the AI cockpit's requested amount, cap applied, posted cash and strike status.
- **Core loop:** notice "Phase cap: $400 of $1,000 used - season room: $3,200" -> choose an offer showing "cap would pay $120 of $200" -> confirm after the preview states paid vs capped and that no strike applies -> read the receipt -> plan around the cap.
- **Screens:** two cap meters with a dominance marker; offer rows; a settlement receipt ending "A cap is not a rejection - no strike was recorded."; a strike badge with reset rule and lockout recovery; a history table with Paid / Paid in part / Refused; empty state.
- **Never hide:** the difference between capped, refused and locked out.
- **Estimates vs settled:** the cap preview is an estimate; the posted cash is settled.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Real cash under a cap | partial | partial | no | `recordedCents = min(capped, remainingPhase, remainingSeason)` (`finance.ts:2894-2899`); when every cap is exhausted the tool can return `OK` with `recordedCents: 0` (`finance.ts:2931-2951`) |
| Dominance guard enforced and explained | partial | partial | no | `ancillaryDominanceGuard` (`ancillary-income.ts:182-192`) drives `dominanceTripped` and `dominanceBlocked` (`finance.ts:2887-2900`); returned only as tool details (`finance.ts:3086-3100`) |
| Cap is not a rejection | partial | partial | no | A capped call returns `OK`, never an error code (`finance.ts:3086-3100`); no UI distinguishes it from a normal success |
| Strike status | no | no | no | No strike counter or lockout exists in the engine or session layer; the only "strike" is an options strike price (`market-depth.tsx:727`, `glossary.ts:299`) |
| Headroom visible before calling | no | partial | no | Caps are engine constants (`ancillary-income.ts:17-32`); the tool details report them after the call, not before |
| Offer list with pay, hours and clip | no | no | no | No offer projection in the protocol (`protocol.ts:931-962`); the custom-job market is engine-only (`custom-job-market.ts:300-405`) |
| Side income panel with cap meters | no | no | no | `finance-desk.tsx` has no ancillary or side-income section |
| Settlement receipt | partial | partial | no | Generic result `Receipt` (`action-dialog.tsx:249-336`, `game-ui.tsx:126-167`), not labelled as side income and without an outcome word |
| History table with outcome words | no | no | no | No ancillary history view; the journal stores generic turn entries (`journal-panel.tsx:107`) |
| Guard-block explanation with share | no | no | no | The block is a boolean detail; the season share is never computed or shown |
| Lockout state and recovery | no | no | no | No lockout system exists |
| Empty state | no | no | no | No surface to hold one |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- There is no side-income surface: no panel, no meters, no offer rows and no history in `finance-desk.tsx` or any other desk.
- The outcome vocabulary is missing. A capped call and a guard-blocked zero-cash call both come back as generic success; nothing turns `recordedCents`, `cappedCents` and `dominanceBlocked` into Paid / Paid in part / Refused.
- The zero-cash case is a real trust problem: when `remainingCap` or `remainingSeasonCap` is zero the tool returns `OK` with `recordedCents: 0` and a notice (`finance.ts:2931-2951`, `:3041-3056`), which can read as "accepted but paid nothing".
- The dominance guard is cap-based, not farm-result-based: it trips when gross reaches the phase cap or season income reaches the season cap (`ancillary-income.ts:182-192`). The prompt's "cannot outweigh the season's core farm result" and its "18% of the season" stamp need a published farm result or share that does not exist.
- No strike or lockout policy exists anywhere, so the strike badge, reset rule and lockout recovery card have nothing to show; the UI must not invent a counter to reassure the player.
- Headroom is not visible before a call. The player cannot see phase cap, season room or what an offer would clip until after the tool runs.
- There are no offers in the protocol, so "each offer shows pay, hours and clip" has no data source.
- `language.ts` has no copy for ancillary outcomes or caps (`language.ts:4-31`).

## Proposed UX

- **Side income panel (Finance desk):** two meters - phase and season - each with used, remaining and the cap in text, plus a small marker where the dominance guard begins. A one-line summary: "Phase $400 of $1,000 used · season room $3,200."
- **Offer list:** rows with an enterprise icon, job name, hours, gross pay and a clipped note when the cap would bite ("cap would pay $120 of $200"). Each row has a Take action and a disclosure for the cap arithmetic.
- **Take-offer dialog:** hours (pre-filled), gross, cap applied, paid, hours after, and a plain outcome line: "This will pay $120 of $200. A cap is not a mistake - it never counts against you." If the guard would block entirely, the primary button becomes disabled with the reason and the current share.
- **Settlement receipt:** gross, capped, posted, ledger line, hours used, and the outcome word. Paid in part uses a neutral-warm treatment, never an error tone.
- **Strike line:** today the honest statement is "Side income caps never count as a strike." No badge, counter or lockout card is shown because none exists; the line is static reassurance, not a fake system.
- **Guard-block card:** "Side income is already large for this season. This job would be refused - your farm result still counts." with the phase and season figures that triggered it.
- **History table:** date, offer, source, hours, gross, capped, posted and the outcome word, with a filter for Paid in part.
- **Empty state:** "No side work right now. Offers appear through the season."
- **Primary flow:** read the meters -> pick an offer -> read the preview and outcome word -> confirm -> read the receipt and watch the meter move -> later review the history.

## Data and server needs

- Add a `sideIncome` projection to `TurnContext` (or `DeskViews.finance`): `phaseCapCents`, `phaseUsedCents`, `seasonCapCents`, `seasonUsedCents`, `seasonRemainingCents`, `dominanceThresholdCents` and `offers` (see the owner-hours report for the offer fields).
- Add an outcome classifier to the result details: `outcome: 'paid' | 'paid_in_part' | 'refused_cap' | 'refused_guard' | 'refused'` derived from `recordedCents`, `cappedCents`, `dominanceBlocked` and the error code (`finance.ts:3086-3100`).
- Publish the season's core farm result (or the ancillary share) if the dominance guard is ever to be explained as a share; today the guard is cap-based (`ancillary-income.ts:182-192`).
- Add `record_ancillary_income` to the Guided catalog with offer entity options, and surface `get_owner_status` as a read-only action.
- Add an ancillary settlement history projection (or tag ledger entries so the client can list them).
- Add plain copy for `CAPACITY_EXCEEDED`, `NO_WORK_EVIDENCE`, `NO_OFFER` and `LICENCE_REQUIRED` in `language.ts`.
- Do not add a strike counter unless the engine gains one; if it does, publish count, reason and reset rule together.
- Keep seed redaction unchanged.

## Accessibility

- Cap meters use text plus a pattern fill, and the remaining amount is always written out.
- Outcome words are spelled (Paid, Paid in part, Refused, Locked) and never conveyed by colour only.
- Money is tabular with a currency unit; capped amounts show both parts side by side.
- Keyboard: offer rows are focusable with a Take action; the cap explanation is a disclosure reachable before the first call.
- Reduced motion: meters snap; a capped row is outlined rather than shaken (`global.css:216-227`).
- Plain copy: "dominance" is explained as "side income is getting too big a share of the season".

## Player mental model and learnability

- **Prerequisites:** the student knows side income exists and that seasons have totals.
- **Likely misconception:** a capped call failed and the player should stop calling. The receipt must say "paid in part - no strike" in the same place the player looks for errors.
- **First success:** a capped job that still puts cash in the bank.
- **Teaching order:** cap meter -> capped payment -> dominance guard -> genuine rejection -> strike and lockout (only if they ever exist).
- **Safe practice:** Practice mode where the cap is small and the guard can be reached without a real loss.

## Usability risks

- **A cap is read as a rejection** - prevention: distinct words, a neutral-warm receipt and the explicit "no strike" line; recovery: the history explains each entry.
- **The player is afraid of the tool** - prevention: headroom is always visible and the preview says what will happen; recovery: a help card with examples of capped vs refused.
- **A zero-cash OK is read as a bug or a silent theft** - prevention: the outcome word "Refused by cap" with the reason and the figure that triggered it; recovery: the receipt keeps the zero and the cap values side by side.
- **Trust risk: cash shown differs from the ledger** - prevention: the receipt cites the ledger line; recovery: a one-tap open of that ledger entry.

## Emotional experience and pacing

- **Before:** temptation with a hint of caution.
- **During:** the satisfaction of working the cap efficiently.
- **After:** financial gain without guilt that the farm was neglected.
- **Peak and ending:** the peak is the last capped job of a phase still paying real money; the ending is the season chart showing side income as a healthy slice, not the whole pie. Remove fear of the strike system - and do not manufacture a strike system to remove.

## Juice and feedback moments

- **Capped payment posts** (level 2): the receipt splits gross into paid and capped and the cash figure settles at the posted value; reduced motion: instant split; sound: soft coin, opt-in.
- **Cap meter fills** (level 2): the bar reaches the marker and the next phase preview appears; reduced motion: static marker; sound: none.
- **Guard holds at season end** (level 3): the summary chart stamps "Side income: 18% of the season" with the cap line drawn; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- Should the dominance guard ever block a job the player could really do, or only warn and cap?
- Is a strike system the right model for side income at all, or should invalid calls simply be refused?
- How should a student understand "dominating the score" without seeing the scoring formula?
- Should a fully capped call be shown as OK-with-zero or as its own quiet refusal word?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A capped-but-accepted call posts a positive cash amount and reports the capped portion - or, when nothing can post, is labelled as refused by cap rather than as paid.
- [ ] Hitting the cap never increments a strike counter or triggers a lockout.
- [ ] A genuine rejection is visually and verbally distinct from a cap, and a strike is only recorded for a genuine rejection.
- [ ] The player can see phase cap, season room and strike status before calling the tool.

## Core dependencies (out of scope)

- Cap arithmetic, the dominance guard and strike policy are engine-owned; the UI displays their outcome and never re-derives it.
- The ledger posting for ancillary cash is the engine's authority; the receipt mirrors it.
- Season scoring is engine-owned; the summary only shows the side-income share the engine publishes.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - There is no side-income surface: no panel, no meters, no offer rows and no history in `finance-desk.tsx` or any other desk.
  - The outcome vocabulary is missing. A capped call and a guard-blocked zero-cash call both come back as generic success; nothing turns `recordedCents`, `cappedCents` and `dominanceBlocked` into Paid / Paid in part / Refused.
  - The zero-cash case is a real trust problem: when `remainingCap` or `remainingSeasonCap` is zero the tool returns `OK` with `recordedCents: 0` and a notice (`finance.ts:2931-2951`, `:3041-3056`), which can read as "accepted but paid nothing".
  - The dominance guard is cap-based, not farm-result-based: it trips when gross reaches the phase cap or season income reaches the season cap (`ancillary-income.ts:182-192`). The prompt's "cannot outweigh the season's core farm result" and its "18% of the season" stamp need a published farm result or share that does not exist.
  - No strike or lockout policy exists anywhere, so the strike badge, reset rule and lockout recovery card have nothing to show; the UI must not invent a counter to reassure the player.
  - Headroom is not visible before a call. The player cannot see phase cap, season room or what an offer would clip until after the tool runs.
  - There are no offers in the protocol, so "each offer shows pay, hours and clip" has no data source.
  - `language.ts` has no copy for ancillary outcomes or caps (`language.ts:4-31`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
