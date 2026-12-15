# Side income that can't swallow the season - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/05-ancillary-dominance-guard-farmer.md`. Focus: ancillary income is capped so it cannot dominate a season, yet every accepted call still posts real cash.

## Player fantasy

You found a profitable side gig and you are tempted to lean on it - but the farm should stay a farm. You want the cap to feel like a fair referee, not a wall: each accepted job pays you something real, the meter tells you when you are near the ceiling, and nothing you legitimately do ever counts against you as a mistake. You should never be afraid to call the tool.

## Goals

- **Real cash under a cap:** a capped-but-accepted job still posts cash (never zero and never a bare notice).
- **Dominance guard:** side income cannot outweigh the season's core farm result; the guard is enforced on the live path and explained.
- **Cap before strikes:** hitting the cap is not a rejection and never increments a strike counter or triggers a lockout.
- **Headroom visible:** the player sees the phase cap, the season room and their strike status before calling.
- **Offer clarity:** each offer shows what it pays, what it costs in hours and how much of it the cap would clip.
- **Reconciliation:** the history shows each call as paid, paid-in-part or refused, with reasons.

## Where it appears

- **Guided Farm:** the **Side income** panel (cap meters, offer list, strike status); the Finance desk; the season summary's ancillary share; the journal.
- **Manual:** `record_ancillary_income` and custom-job forms with a cap/headroom readout; a history table.
- **AI cockpit:** each call with requested amount, cap applied, posted cash, and whether a strike was recorded.

## Core loop

1. **Notice** the Side income panel: "Phase cap: $400 of $1,000 used - season room: $3,200".
2. **Choose** an offer; the row shows gross pay, hours, and "cap would pay $120 of $200".
3. **Confirm** after the preview states paid vs capped amounts and that no strike applies to a cap.
4. **See** the receipt: cash posted, capped portion noted, strike status unchanged.
5. **Plan** around the cap - spread jobs across phases or stop for the season - using the room meters.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read headroom | Side income panel | Phase, season | Cap, used, remaining, dominance share |
| Enumerate offers | Offer list | Filter | Offers with pay, hours, cap impact |
| Take an offer | Offer row > Take | Offer id | Preview then settlement |
| Inspect a settlement | History row | - | Gross, cap, posted, strike status |
| Check strike status | Strike badge | - | Count, reason, reset rule |
| Filter history | History | Outcome (Paid, Paid in part, Refused, Locked), date range | Rows with their word and reason |

## Screens and panels

- **Cap meters:** two bars - phase and season - with used, remaining and a marker for where the dominance guard begins.
- **Offer list:** each row shows enterprise icon, job name, hours, gross pay, and a clipped amount when the cap would bite.
- **Settlement receipt:** gross, capped, posted, ledger line, hours used, and the sentence "A cap is not a rejection - no strike was recorded."
- **Strike badge:** current count with a plain explanation and how it resets; a lockout state lists the tools affected and the recovery.
- **History table:** date, offer, gross, capped, posted, outcome word (Paid, Paid in part, Refused).
- **Empty state:** "No side work right now. Offers appear through the season."

## Feedback and consequences

- **Before commitment:** exact paid and capped amounts, hours used, and whether the dominance guard would block the call entirely.
- **After commitment:** a receipt and journal line; the cap meters move; the strike badge does not.
- **Guard block:** "Side income is already large for this season. This job would be refused - your farm result still counts." with the current share.
- **Rejection:** a genuine rejection names the cause (bad hours, missing evidence, unknown offer) and may record a strike - the copy says so distinctly.
- **Never hide:** the difference between capped, refused and locked out.
- **Deal before commitment:** the preview shows gross, the capped amount, the posted amount, the cap meters after, and the strike count after ("unchanged") before Take.
- **Receipt:** the settlement receipt stays: gross, capped, posted, ledger line, hours used and "A cap is not a rejection - no strike was recorded", until dismissed.

## Progression and unlocks

- **New player:** one small offer, one cap bar; the concept is simply "there is a limit".
- **Early:** the first capped payment teaches that a cap still pays.
- **Mid:** the dominance guard is explained with the season summary's share chart.
- **Later:** the student manages the full season cap and can compare a side-income-heavy season with a farm-heavy one.
- Strike status appears only once the student has seen one genuine rejection, so it is not scary early.

## Failure and recovery

- "This job would be refused by the season guard. Nothing was paid and no strike was recorded." -> the season share explanation and a suggestion to do farm work first.
- "Capped: $90 of $250 paid. The rest is not carried over." -> the history entry and next phase's reset.
- "Strike recorded: unknown offer. 1 of 3." -> the offer list refreshes; the reset rule is stated.
- "Ancillary tools are locked after repeated invalid calls." -> the lockout card lists affected tools, the reset time and a support action.
- Every outcome stays visible in the history with its word and reason.

## Workers and automation

- Side work draws the same owner hours as chores; the Owner's day card shows the squeeze, and hired crew cover the chores while the owner is away.
- No automation may call ancillary offers silently; if a night rule posts side income, it appears in the history tagged as automated with the same cap rules.

## Accessibility and comfort

- Cap meters use text plus a pattern fill, and the remaining amount is always written out.
- Outcome words are spelled (Paid, Paid in part, Refused, Locked) and never conveyed by color only.
- Money is tabular with a currency unit; capped amounts show both parts side by side.
- Keyboard: offer rows are focusable with a Take action; the strike explanation is a disclosure reachable before the first call.
- Reduced motion: meters snap; a capped row is outlined rather than shaken.
- Plain copy: "dominance" is explained as "side income is getting too big a share of the season".
- 360 px: the two cap meters stack with their remaining amounts, offer rows become cards, and Take is a 44 px target.
- Axe: no serious/critical violations on the panel and the strike disclosure; the meter's accessible value reads "used $400 of $1,000, $600 remaining", not a bare bar.

## Player mental model and learnability

- **Prerequisites:** the student knows side income exists and that seasons have totals.
- **Likely misconception:** a capped call failed and the player should stop calling. The receipt must say "paid in part - no strike" in the same place the player looks for errors.
- **First success:** a capped job that still puts cash in the bank.
- **Teaching order:** cap meter -> capped payment -> dominance guard -> genuine rejection -> strike and lockout.
- **Safe practice:** Practice mode where the cap is small and the guard can be reached without a real loss.

## Usability risks

- **A cap is read as a rejection** - prevention: distinct words, a green-neutral receipt and the explicit "no strike" line; recovery: the history explains each entry.
- **The player is afraid of the tool** - prevention: headroom is always visible and the preview says what will happen; recovery: a help card with examples of capped vs refused.
- **Strikes accumulate from legitimate calls** - prevention: the strike badge shows its last reason; recovery: a dispute action in the lockout card.
- **Trust risk: cash shown differs from the ledger** - prevention: the receipt cites the ledger line; recovery: a one-tap open of that ledger entry.
- **Take is disabled during a guard block with no reason** - prevention: the block sentence with the current share sits under the button; recovery: a suggestion to do farm work first.
- **A missing cap value reads as unlimited** - prevention: "unavailable" beside the meter, never a full bar; recovery: the tooltip's last update.

## Emotional experience and pacing

- **Before:** temptation with a hint of caution.
- **During:** the satisfaction of working the cap efficiently.
- **After:** financial gain without guilt that the farm was neglected.
- **Peak and ending:** the peak is the last capped job of a phase still paying real money; the ending is the season chart showing side income as a healthy slice, not the whole pie. Remove fear of the strike system.

## Juice and feedback moments

- **Capped payment posts** (level 2): the receipt splits gross into paid and capped, and the cash figure settles at the posted value; reduced motion: instant split; sound: soft coin, opt-in.
- **Cap meter fills** (level 2): the bar reaches the marker and the next phase preview appears; reduced motion: static marker; sound: none.
- **Guard holds at season end** (level 3): the summary chart stamps "Side income: 18% of the season" with the cap line drawn; reduced motion: static stamp; sound: quiet chime, opt-in.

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
- [ ] The strike badge names its last reason and its reset rule, and a lockout lists the affected tools.
- [ ] History rows distinguish Paid, Paid in part, Refused and Locked in words.
- [ ] A test would fail if hitting the cap incremented a strike.

## Core dependencies (out of scope)

- Cap arithmetic, the dominance guard and strike policy are engine-owned; the UI displays their outcome and never re-derives it.
- The ledger posting for ancillary cash is the engine's authority; the receipt mirrors it.
- Season scoring is engine-owned; the summary only shows the side-income share the engine publishes.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
