# Ancillary dominance guard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/05-ancillary-dominance-guard-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the data layer, largely unsupported on the player surface. Two ingredients exist: the Side income card shows a single remaining seasonal cap (`src/_astro/src/components/game/people-desk.tsx:820-831`; `src/_elysia/app/src/protocol.ts:1496-1502`), and the Integrity desk renders a guard summary of identical-failure counts and locked tools (`src/_astro/src/components/game/integrity-desk.tsx:228-255`; `src/_elysia/app/src/protocol.ts:4682-4694`). The client also has a line naming the dominance idea ("Side income dominates the farm result. The guard caps what ancillary work can count": `src/_astro/src/game/language.ts:422`). But nothing joins them: there is no cap meter with a dominance marker, no "cap is not a rejection - no strike" copy, no outcome history distinguishing Paid / Paid in part / Refused / Locked, no preview of posted amount before Take, and no receipt that cites the ledger line. A capped-but-accepted job is indistinguishable from a failure.

## What the prompt asks for

- **Real cash under a cap:** a capped-but-accepted job still posts cash, never zero and never a bare notice.
- **Dominance guard:** side income cannot outweigh the core farm result; the guard is enforced live and explained.
- **Cap before strikes:** hitting the cap is not a rejection, never increments a strike or triggers a lockout.
- **Headroom visible:** phase cap, season room and strike status before calling.
- **Offer clarity:** each offer shows pay, hours and the clipped amount.
- **Reconciliation:** history shows each call as paid, paid in part or refused, with reasons.
- **Surfaces:** Side income panel with cap meters, offer list, strike badge, settlement receipt, history table, season-share chart.
- **Feedback:** preview states posted, capped and unchanged strike count before Take; capped receipts are neutral in tone.
- **Accessibility:** meters with text and pattern, outcome words spelled, tabular money, 360 px stacked meters, 44 px Take.
- **Progression:** one offer and one cap -> first capped payment -> dominance guard -> genuine rejection -> strike and lockout.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Phase cap and season room meters | no | no | no | The Side income card prints one "season cap left" figure (`src/_astro/src/components/game/people-desk.tsx:824-829`); `capCents` is a single nullable field (`src/_elysia/app/src/protocol.ts:1499-1500`) |
| Dominance share shown | no | no | no | The language layer names the idea (`src/_astro/src/game/language.ts:422`), but no share value is projected or rendered |
| Strike status visible before calling | partial | no | partial | `GuardSummary` lists locked tools and failure counts (`src/_astro/src/components/game/integrity-desk.tsx:228-255`; `src/_elysia/app/src/protocol.ts:4682-4694`), but it lives in Integrity, not beside the offer |
| Offer shows pay, hours and clipped amount | partial | no | partial | Offers show rate and units only (`src/_astro/src/components/game/people-desk.tsx:838-861`; `src/_elysia/app/src/protocol.ts:1482-1489`) |
| Preview: posted, capped and strike unchanged | no | no | no | Generic Review stage (`src/_astro/src/components/game/action-dialog.tsx:474-506`), no income preview block |
| Capped-but-accepted job posts positive cash | partial | partial | partial | Engine owns posting; envelopes expose `status`, `ok`, `navCents` (`src/_elysia/app/src/protocol.ts:4794-4806`) but no cap/strike outcome fields |
| Receipt splits gross, capped, posted and ledger line | no | no | no | Generic ToolReceipt over top-level primitives (`src/_astro/src/components/game/action-dialog.tsx:984-1012, 1043-1090`) |
| Cap distinct from genuine rejection | no | no | no | No outcome words exist in the UI; tool availability gives only a `reason` title (`src/_astro/src/components/game/people-desk.tsx:751-762`) |
| History table with outcome words | no | partial | no | Session history lists turns (`src/_astro/src/islands/PlayScreen.tsx:1039-1046`); no ancillary outcome column |
| Lockout lists affected tools and reset | partial | no | partial | `GuardLockView.clearingPhase` names the clearing phase (`src/_elysia/app/src/protocol.ts:4683-4689`), rendered in the guard summary (`integrity-desk.tsx:243-250`) |
| Findings for an invalid call | partial | no | partial | `FindingsCard` acknowledges/reports findings (`src/_astro/src/components/game/integrity-desk.tsx:1153-1212`), not wired to ancillary outcomes |
| Side income copy | yes | partial | partial | Catalog label "Record side income" (`src/_astro/src/game/action-catalog.ts:1312-1315`); panel titled "Side income" (`people-desk.tsx:816`) |
| Automation tagged when it posts side income | no | no | partial | No rule produces ancillary income in the UI; automation rules carry field/herd/asset ids only (`src/_elysia/app/src/protocol.ts:2164-2176`) |
| Accessible meters and 44 px Take | no | no | no | Offers use `h-6` buttons (`people-desk.tsx:853`); no meters exist |

## Gaps

- **[Critical] Cap and strike are never connected.** The cap is one number in one panel (`people-desk.tsx:824-829`); strikes are tool failure counts in another tab (`integrity-desk.tsx:228-255`). The prompt's most important guarantee - a cap does not increment a strike - has no surface on which to be shown or tested.
- **[Critical] No cap-aware preview or receipt.** `CustomHireOfferView` has rate, units and licence (`protocol.ts:1482-1489`), and the receipt reduces settled details to top-level primitives (`action-dialog.tsx:984-1012`). A player cannot see "posted $120, capped $80, strike unchanged" before or after Take.
- **[High] No dominance share.** The language layer has the sentence (`language.ts:422`) but no number. The prompt needs a season-share chart with a cap line and "Side income: 18% of the season".
- **[High] No outcome vocabulary.** Nothing in the client spells Paid, Paid in part, Refused or Locked. The only status data is a generic `status` on tool envelopes (`protocol.ts:4796-4806`), not projected as an outcome word.
- **[High] No phase cap.** `capCents` is a single seasonal figure (`protocol.ts:1499-1500`), so the phase meter and "next phase preview" cannot exist.
- **[Medium] Strike badge is misplaced.** The guard summary belongs to Integrity (`integrity-desk.tsx:228-255`), not beside the offer where the prompt requires it before calling.
- **[Medium] History has no ancillary column.** Session history is a generic turn list (`PlayScreen.tsx:1039-1046`); there is no reconciliation of submitted, posted and capped amounts.
- **[Medium] Take and quick actions are small.** Offer buttons use `size="sm"` and `h-6` (`people-desk.tsx:850-859, 865-890`).

## Proposed UX

- **Side income panel with two cap meters.** Reuse the existing card (`people-desk.tsx:796-895`): a phase bar and a season bar, each with used, remaining and a dominance marker drawn only from engine values. Both meters carry text ("used $400 of $1,000, $600 remaining") and a pattern fill.
- **Offer rows with clipped pay.** Add hours and "cap would pay $120 of $200" to each row (`people-desk.tsx:838-861`). Keep the licence badge as a word.
- **Strike badge beside the offers.** Reuse `GuardSummary` data (`integrity-desk.tsx:228-255`) in a compact badge: count, last reason and reset rule, hidden until the student has seen a genuine rejection. A lockout card lists affected tools and the clearing phase (`protocol.ts:4683-4689`).
- **Take preview.** Reuse the ActionDialog Review stage (`action-dialog.tsx:474-506`): posted amount, capped remainder, cap meters after and "strike count unchanged". Take is enabled only when the deal is visible.
- **Neutral capped receipt.** Extend the receipt stage (`action-dialog.tsx:1043-1090`) with gross, capped, posted, ledger line, hours used and the sentence "A cap is not a rejection - no strike was recorded." Genuine rejections use a visibly different, error-toned card that names the cause and says a strike applies.
- **Outcome history.** A table with date, offer, gross, capped, posted and outcome word, using the same vocabulary as the receipt; a "Paid in part" row is not red.
- **Season-share chart.** A small single-slice chart with the cap line and "Side income: 18% of the season" from the engine's published share, not a client formula.
- **Empty state and off-farm draw.** Keep "No side work right now. Offers appear through the season." and link to the Owner's day card (`people-desk.tsx:720-794`) so the shared hours are visible.

## Data and server needs

- Extend `CustomHireDeskView` (`protocol.ts:1496-1502`) with `phaseCapCents`, `phaseUsedCents`, `seasonUsedCents`, `dominanceSharePct`, `capMarkerPct`, `strikeStatus` and `offers[].hours`, `offers[].clippedCents`, `offers[].outcome`.
- Tool envelopes need explicit `outcome: paid|paid-in-part|refused|locked`, `postedCents`, `cappedCents`, `strikeDelta` and `ledgerLineId`; the current envelope has only `ok`, `status`, `code`, `navCents` (`protocol.ts:4794-4806`). The client must never infer "cap" from a rejection code.
- A `GuardStateView` projection beside the offers is needed (`protocol.ts:4692-4694`); today it is only read in Integrity (`integrity-desk.tsx:1377`).
- Season share and the dominance guard are engine-owned; the UI shows the published share, not a computed ratio (`language.ts:422`).
- History needs a server-published outcome per ancillary call; the generic session history does not carry it (`PlayScreen.tsx:1039-1046`).
- Redaction: ledger and worker ids are internal; show a short copyable reference and the worker by name.

## Accessibility

- Cap meters use text plus pattern fill and always write the remaining amount; outcome words are spelled, never colour-only. Today there are no meters and no outcome words.
- Money is tabular with a currency unit; capped amounts show paid and unpaid parts side by side. The panel already uses `tabular-nums` (`people-desk.tsx:819-831`).
- Keyboard: offer rows are focusable with a Take action and the strike explanation is a disclosure reachable before the first call. Today rows are `li` with small buttons (`people-desk.tsx:838-861`).
- Reduced motion: meters snap and a capped row is outlined rather than shaken; juice stays at level 1-2 in Guided Farm and lower elsewhere (`src/_astro/src/game/juice.ts:6-16`).
- Plain copy: "dominance" becomes "side income is getting too big a share of the season"; the internal word exists only in `language.ts:422`, not on the surface.
- At 360 px the two meters stack with their remaining amounts, offer rows become cards, and Take is a 44 px target. Current `h-6` buttons (`people-desk.tsx:853`) fail. Axe cleanliness with the panel open is `unverified static` until run.
- Names match visible content: "Take offer - $200 gross, $120 posted, $80 capped" rather than a bare "Record the job".

## Player mental model and learnability

- **Prerequisites:** the student knows side income exists and that seasons have totals; the Side income card teaches both (`people-desk.tsx:816-831`).
- **Likely misconception:** a capped call failed and the player should stop calling. The receipt must say "paid in part - no strike" where the player looks for errors; today nothing says it.
- **First success:** a capped job that still puts cash in the bank, with the strike badge unchanged.
- **Teaching order:** cap meter -> capped payment -> dominance guard -> genuine rejection -> strike and lockout.
- **Safe practice:** the practice flag at session start (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a small cap; no such scenario exists.

## Usability risks

- **A cap is read as a rejection** - prevention: distinct words, a neutral receipt and an explicit "no strike" line; recovery: the history explains each entry. Today no outcome words exist.
- **The player is afraid of the tool** - prevention: headroom always visible and a preview of what will happen; recovery: a help card with capped-vs-refused examples. Today headroom is one number (`people-desk.tsx:824-829`).
- **Strikes accumulate from legitimate calls** - prevention: the strike badge shows its last reason; recovery: a dispute action in the lockout card. Today strikes are unrelated tool counters (`integrity-desk.tsx:228-255`).
- **Trust risk: cash shown differs from the ledger** - prevention: the receipt cites the ledger line; recovery: one-tap open of that entry. No ledger line is currently projected for ancillary income.
- **Take disabled during a guard block with no reason** - prevention: the block sentence with the current share under the button; recovery: a suggestion to do farm work first.
- **A missing cap value reads as unlimited** - prevention: "unavailable" beside the meter, never a full bar; recovery: the tooltip's last update time (`integrity-desk.tsx:300-308` provides the pattern).

## Emotional experience and pacing

- **Before:** temptation with a hint of caution; the meters make both explicit.
- **During:** the satisfaction of working the cap efficiently; decisions stay at level 1 (`juice.ts:6-16`).
- **After:** financial gain without guilt that the farm was neglected; a cap is not a mistake.
- **Peak and ending:** the peak is the last capped job of a phase still paying real money; the ending is the season chart showing side income as a healthy slice. Remove fear of the strike system.
- **Today:** because strike data lives in a different desk, the dominant feeling is unexplained risk rather than a fair referee.

## Juice and feedback moments

- **Capped payment posts** (level 2): the receipt splits gross into paid and capped and the cash figure settles at the posted value; reduced motion: instant split; sound: soft coin, opt-in.
- **Cap meter fills** (level 2): the bar reaches the marker and the next-phase preview appears; reduced motion: static marker; sound: none.
- **Guard holds at season end** (level 3): the share chart stamps "Side income: 18% of the season" with the cap line; reduced motion: static stamp; sound: quiet chime, opt-in. Manual/AI cap this at 1-0 (`juice.ts:6-16`).

## Open questions

- Should the dominance guard ever block a job the player could really do, or only warn and cap? The language layer says it "caps what ancillary work can count" (`language.ts:422`) but no block rule is projected.
- Is a strike system the right model for side income at all, or should invalid calls simply be refused? Current guard counters are per tool (`protocol.ts:4683-4689`).
- How should a student understand "dominating the score" without seeing the scoring formula? No share is published today.
- Would a single Side income panel plus Owner's day card be enough, or does the guard need its own desk? The two currently duplicate offers (`people-desk.tsx:796-895`; `market-depth.tsx:928-995`).

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - offer ids are printed raw (`people-desk.tsx:844`).
- [ ] Every expensive or irreversible action has a preview and confirmation. **Unmet** - no cap-aware preview.
- [ ] The result is visible in the journal/inbox and inspectable. **Unmet** - no ancillary receipt or history outcome.
- [ ] A capped-but-accepted call posts a positive cash amount and reports the capped portion. **Unmet on the surface** - no posted/capped fields.
- [ ] Hitting the cap never increments a strike or triggers a lockout. **Unmet on the surface** - no joined cap/strike view.
- [ ] A genuine rejection is visually and verbally distinct from a cap. **Unmet**.
- [ ] The player can see phase cap, season room and strike status before calling. **Unmet** - one seasonal number (`people-desk.tsx:824-829`).
- [ ] The preview states posted, capped and strike unchanged before Take. **Unmet**.
- [ ] The receipt is neutral in tone and cites the ledger line. **Unmet** - generic receipt (`action-dialog.tsx:1043-1090`).
- [ ] The strike badge names its last reason and reset rule; a lockout lists affected tools. **Partial** - guard summary shows counts and locks (`integrity-desk.tsx:228-255`).
- [ ] History rows distinguish Paid, Paid in part, Refused and Locked in words. **Unmet**.
- [ ] A missing cap value reads "unavailable", not unlimited. **Unmet** - the cap is a nullable number with copy "season cap not published" (`people-desk.tsx:826-828`), which is close but not a meter.
- [ ] At 360 px meters stack, Take is 44 px and axe is clean. **Unmet** - `h-6` buttons.
- [ ] A test would fail if hitting the cap incremented a strike. **Unmet on the client** - no joined view to assert against.

## Core dependencies (out of scope)

- Cap arithmetic, the dominance guard and strike policy are engine-owned; the UI displays outcomes and never re-derives them (`protocol.ts:4692-4694`).
- Ledger posting for ancillary cash is engine authority; the receipt mirrors it.
- Season scoring is engine-owned; the summary shows only the share the engine publishes (`language.ts:422`).
- Phase cap, outcome codes and `strikeDelta` must be published before the panel can be honest (`protocol.ts:1496-1502, 4794-4806`).
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate (`integrity-desk.tsx:300-308`).
