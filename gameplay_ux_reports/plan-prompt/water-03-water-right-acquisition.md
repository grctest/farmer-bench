# Water-right acquisition - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-03-water-right-acquisition.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a right can be bought and renewed from the Water & Energy desk with real field and source pickers, the rights list shows acres, limit, remaining ML, tariff and an expiry badge, the renewal table shows days left and fee, and every refusal is non-destructive with the engine's next tool; but there is no purchase wizard, no price breakdown before Review, no feasibility checklist, no expiry reminder before lapse, and no right dossier.

## What the prompt asks for

- Make a right an understandable, dated asset: `WR-<field>` or `WELL-<field>`, acres, annual limit, expiry and remaining volume.
- Show the price as plain line items before purchase so limit, flow, years and acres can be reasoned about.
- Run a feasibility check before money moves and never take cash for an application that cannot work.
- Teach renewal: an expiring right turns irrigation off, and the reminder arrives before that.
- Keep every refusal non-destructive, specific and paired with the next valid action.
- Provide a rights list, a three-step wizard (field and source, sizing, review), a price card, an expiry line, a feasibility checklist, a right dossier and an empty state.
- Bound acres at the field size, the annual limit to the catalog band, and years to 1-10, each with a unit and a live price effect.
- Pick the source from two cards and the field from a named picker, never a typed id.
- Confirm with the cash delta and the expiry on the button; end on a receipt or the failing checklist row.
- Warn when the right is smaller than the field, when the limit is below one flowering pass, and when a right already exists.
- Recover from no setup, acreage mismatch, used-up limit, burst, saturated soil and insufficient cash.

## Current UX support

Legend: yes = the surface does the player-facing job today; partial = something adjacent exists but the job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy a right from a field or desk | partial | partial | no | `buy_water_right` exists as a specialist action with a generic form (`action-catalog.ts:2674-2704`, `registry/water.ts:313-515`); the desk's Renew button prefills field, source and one year (`water-desk.tsx:966-986`, `:439-459`) |
| Right as a dated asset | partial | partial | no | Rights card shows id, source badge, expiry badge, remaining ML, acres, limit, used, tariff (`water-desk.tsx:913-993`); no dossier and no "serves Field 2" wording |
| Price as line items before purchase | no | no | no | No `buy_water_right` case in the summary builder (`action-summary.ts:449-489`); the engine formula lives only server-side (`registry/water.ts:366-370`) and appears as `costCents` in the dry-run details |
| Bounded sizing controls | partial | partial | no | Acres is engine-bounded to the field (`registry/water.ts:337-344`) but always rewritten to whole-field (`water-rights.ts:245-253`) and returned as an ignored arg (`registry/water.ts:359-365`); years is bounded 1-10 (`:48`, `:345-357`) |
| Feasibility check with reasons | partial | partial | no | The engine gates drought capacity, cash, acreage and capacity regression (`registry/water.ts:381-440`); the dialog shows the dry-run result but no checklist of gates |
| Renewal teaching | partial | partial | no | Expiry badge (`water-desk.tsx:111-133`, `:931-934`), renewal table with days left and fee (`:999-1091`), `rightExpiryNotice` wording (`water-plan.ts:630-644`) |
| Expiry reminder before lapse | no | no | no | No water-right entry in named deadlines (`observe-alerts.ts:576-790`) and no alert; the expiry only appears after it matters |
| Field chip `No right` / `Well right` | no | partial | no | Field card shows no water-right chip; the record list is the only per-right view (`water-desk.tsx:2123-2212`) |
| Non-destructive refusal | partial | partial | no | The engine returns a code and leaves state untouched (`registry/water.ts:327-440`); the banner explains the code and offers the enabling tool (`outcome-banner.tsx:464-561`) |
| Human money and units in the receipt | partial | partial | no | Receipt money lines format `*Cents` keys (`action-dialog.tsx:905-934`); the banner's generic detail rows print raw values (`outcome-banner.tsx:595-608`) |
| No raw id on a player surface | partial | partial | no | Field options are bare ids (`entity-options.ts:141-156`, `:176`); source options read `surface (river_surface_right)` (`:339-348`) |

## Gaps

- No acquisition wizard: the Shop does not sell rights and the whole flow is the generic specialist form, including a "More arguments" search over every schema key (`action-dialog.tsx:623-692`). The prompt's step 1/2/3 and its price card do not exist.
- The price is invisible until Review: no line items, no per-year cost, no bold total, no cash-after line (`action-summary.ts:198-225`, `:449-489`). The engine formula is `annualLimit × 2,500 × years + maxFlow × 100 × years + acres × 1,000` (`registry/water.ts:366-370`).
- Sizing is partly a fiction: acres is always the whole field and a supplied value is ignored with an `ignoredArgs` echo (`registry/water.ts:359-365`, `water-rights.ts:245-253`); the annual limit is fixed by the catalog source, not the player (`water-rights.ts:249`).
- No feasibility checklist: the drought, cash and capacity-regression gates appear only as a single dry-run outcome, and the drought refusal is a `VALIDATION_ERROR` with a nested `rejectionCode` (`registry/water.ts:392-422`).
- No expiry line with days and a reminder date, and no inbox reminder: an expired right only shows as `expired` on the card or as `WATER_RIGHT_EXPIRED` when a pass is refused (`language.ts:191-192`).
- No right dossier with irrigation history; the records list is a raw key/value dump capped at 14 fields (`records.ts:217-233`).
- No `Acquire right` action on the field card, and no `No right` chip; the player learns about the gap from a refused pass.
- Capacity regression is an unexplained gate: buying a 420 LPM river right over the 3,000 LPM provisional default can return a regression warning (`registry/water.ts:424-440`, `:495-510`).
- The receipt prints `costCents` as money but other detail values (required cents, cash cents, acres) as bare strings (`outcome-banner.tsx:595-608`).
- The empty state says "No water-right records reported" (`water-desk.tsx:916-919`) instead of naming the acquisition path.
- Renew is implemented as a fresh purchase that resets remaining ML and restarts expiry (`water-desk.tsx:992-997`), which is not the same promise as "extends expiry from the current year" in the prompt.

## Proposed UX

- **Field chip**: on each field card, `💧 Well right · 12.4 ML left` or `No water right · Irrigate blocked`, with `Acquire right` as the chip's action. The chip is the entry point, not a separate wizard hunt.
- **Right wizard** (three steps, one column):
  1. **Field and source** - a field picker with acres, current right and soil water; two source cards `Well · 150 LPM · 92% · 12¢/kWh` and `River · 420 LPM · 75% · 11¢/kWh`, each with a one-line `best for` sentence.
  2. **Sizing** - years stepper 1-10 with the new expiry beside it; acres shown as `28 ac (the whole field - a right always covers the field)`; annual limit shown as the source's fixed `25 ML/yr` with `this year's remaining` beside it; a live hint `Covers 28 ac, enough for about 3 passes at flowering`.
  3. **Review** - the price card with separate lines (`Annual limit 25 ML × 2,500¢ × 1 year`, `Flow 150 LPM × 100¢ × 1 year`, `Acres 28 × 1,000¢`), a bold total, `Cash 128,000¢ → 50,000¢ after`, the expiry line `Expires at the start of year 2 (in 365 days)` and the feasibility rows.
- **Feasibility checklist**: `Parcel can be irrigated`, `Right covers the field`, `Cash`, `No active burst`, `Soil not saturated`, `Drought capacity`. Each row is always visible with an icon, a sentence and, on failure, its fix button (`Increase years`, `Wait for the new year`, `Use the river`, `Borrow on the operating line`).
- **Deal on the confirm button**: `Buy WR-2 · 78,000¢ now · expires year 4`.
- **Receipt**: the right's name, covered acres, limit, expiry and the cash posted once, with `Buy another` / `Done`; a refusal ends on the failed checklist row, not a toast.
- **Right dossier** in the desk: the same facts as a permanent card plus the last three passes from `waterBudget.irrigation` (`observe-alerts.ts:3746-3778`) and a `Renew` that shows the new expiry and fee.
- Primary flow: field chip → wizard step 1 → step 2 (live price) → Review (lines + checklist) → Confirm → receipt → dossier.

## Data and server needs

- Publish the price components per source and the computed total so the wizard can render lines without re-deriving the engine formula (`registry/water.ts:366-370`): at minimum `annualLimitMl`, `maxFlowLpm`, `acres`, `years`, `costCents`.
- Include `cashCents` and the `cashAfterCents` estimate in the session context (cash is already published for other actions, `action-summary.ts:210-224`).
- Project the right's `expiresYearIndex`, `expiresDay`, `acres`, `annualLimitMl`, `usedMl`, `energyCostCentsPerKwh` and `priorityYear` directly rather than through the 14-field record cap (`records.ts:217-233`).
- Add a deadline entry for right expiry so it reaches the deadline wall and inbox before lapse (`observe-views.ts:5130-5166`).
- Return the feasibility rows as structured data rather than one nested `VALIDATION_ERROR` (`registry/water.ts:337-440`).

## Accessibility

- The wizard is fully keyboard navigable with a progress list and focus trap; each step keeps its inputs when revisited (`action-dialog.tsx:137`, `:145-153`, draft persistence `:383-396`).
- Pass/fail rows use icon and text, never colour alone; each row's sentence is the accessible name.
- Money is unit-bearing and grouped (`money`, `water-desk.tsx:935-939`) with tabular figures; the price card has a plain-language summary for screen readers.
- Escape cancels with a discard guard when inputs changed (`action-dialog.tsx:215-224`).
- At 360 px each step is one column; source cards, slider and stepper buttons keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation needs a right and a right covers acres.
- **Likely misconception:** a right is a one-number purchase. The price card must show limit, flow, acres and years as separate lines.
- **First success:** choose a source, read the total, pass the checklist and receive the dossier.
- **Teaching order:** field and source → sizing → price lines → feasibility → expiry and renewal.
- **Safe practice:** the wizard can be cancelled with no change, and the tutorial right uses the guided default.

## Usability risks

- **Buying a right that cannot deliver** - prevention: the drought-capacity row shows `below cutoff` or the available share before confirm; recovery: `Use the river` / `Use the well`.
- **Not noticing expiry** - prevention: the expiry line with days and a reminder date, plus an inbox reminder; recovery: `Renew` from the dossier.
- **Ignoring a failed feasibility row** - prevention: every row expands to its fix; recovery: the failed row survives the refusal.
- **Reading the price as one opaque fee** - prevention: line items in words; recovery: the total is restated in one sentence.
- **A missing cash figure read as zero** - prevention: `Cash balance unavailable` instead of `0¢ available`, with the buy button disabled for that reason; recovery: refresh or borrow.

## Emotional experience and pacing

- **Before:** serious, permit-like.
- **During:** sizing deliberation while the checklist builds confidence.
- **After:** ownership pride at the dossier; fairness when refused.
- **Peak and ending:** the right appearing on the field chip is the peak; the renewal reminder is the ending. Remove confusion about what was bought.

## Juice and feedback moments

- **Right purchased** (level 2): the dossier slides out and the field chip flips from `No right` to `Well right`; reduced motion: instant chip swap; sound: paper stamp, opt-in.
- **Checklist row passes** (level 1): the icon flips with its sentence; reduced motion: same; sound: none.
- **Application refused** (level 1): the failed row stays highlighted with its fix; reduced motion: same; sound: none.

## Open questions

- Do students reason about acres x limit x years, or accept the guided default?
- Is expiry clearer as a day count or a year number?
- Should renewals be prompted automatically or always be a manual decision?

## Acceptance criteria

- [ ] A student can buy a right from a field card without reading JSON or a tool name.
- [ ] The price is broken into understandable lines before purchase.
- [ ] The covered acres and expiry are shown before and after purchase.
- [ ] A failed feasibility row is specific and offers the next action.
- [ ] A refused application posts no cash.
- [ ] The right appears in Holdings and on the field card immediately.
- [ ] Expiry produces an inbox reminder before it lapses.
- [ ] Renewing extends the expiry and shows the new date.
- [ ] The purchase appears in the journal and can be inspected.
- [ ] No raw tool name, JSON or right id appears on a player surface; the field and source are pickers and the right id is a hover title.
- [ ] Acres, limit and years are bounded, unit-labelled and defaulted; a test names that acres cannot exceed the field size.
- [ ] The confirm button states the cash delta and the expiry before purchase; the purchase ends on a receipt stage with the cash posted once.
- [ ] Every checklist row, passing or failing, has a visible sentence and a fix; a test names that a failed row survives a refusal.
- [ ] At 360 px no wizard step overflows horizontally, targets are 44 px and axe is clean.

## Core dependencies (out of scope)

- The price formula components and source flow/limit values are catalog and engine truth (`registry/water.ts:366-370`, `catalog/water.ts`); the UI renders the lines.
- Expiry arithmetic and the year boundary are engine rules (`water-rights.ts:121-139`, `:991-1005`).
- Feasibility gate order and rejection codes are engine rules (`registry/water.ts:327-440`, `water-rights.ts:643-779`); the UI maps them to sentences.
- Whole-field coverage and the capacity-regression guard are engine policy (`water-rights.ts:245-253`, `registry/water.ts:424-440`).
- NAV treatment of rights is engine scoring.
