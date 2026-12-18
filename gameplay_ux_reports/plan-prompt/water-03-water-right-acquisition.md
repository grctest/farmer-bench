# Water-right acquisition - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/water-03-water-right-acquisition.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - a right can still be bought and renewed from the Water desk with real field and source pickers, the rights list shows the id, source, expiry badge, remaining ML, acres, limit, used ML, tariff, curtailment and priority (`water-desk.tsx:915-1095`), a renewal table shows expiry and remaining volume (`:1001-1093`), and every refusal is non-destructive with the engine's next tool (`registry/water.ts:383-442`, `outcome-banner.tsx:147-148`). Two things moved: the shared tool receipt now formats every `*cents*` detail as money (`settlement-preview.ts:120-127`), and the desk now explains in words that Renew rebuys the right and restarts expiry (`water-desk.tsx:993-999`). But there is still no purchase wizard, no price breakdown before Review, no feasibility checklist, no expiry reminder before lapse and no right dossier; acres is validated and then ignored (`registry/water.ts:361-367`, `water-rights.ts:325-333`), and the renewal table promises a days-left count and a renewal fee that the engine never publishes (`water-plan.ts:548-620`).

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
| Buy a right from a field or desk | partial | partial | no | `buy_water_right` is an uncovered specialist action (`action-catalog.ts:2694-2715`, `registry/water.ts:315-517`); the desk's Renew prefills field, source and one year (`water-desk.tsx:968-988`, `:441-461`). |
| Right as a dated asset | partial | partial | no | Rights card shows id, source badge, expiry badge, remaining ML, acres, limit, used, tariff, curtailment and priority (`water-desk.tsx:915-1095`); no dossier and no "serves Field 2" wording. |
| Price as line items before purchase | no | no | no | No `buy_water_right` case in the summary switch (`action-summary.ts:466-484`); the engine formula lives server-side (`registry/water.ts:368-372`) and only `costCents` comes back in the dry-run details. |
| Bounded sizing controls | partial | partial | no | Acres is validated against the field (`registry/water.ts:339-346`) but always rewritten to the whole field (`water-rights.ts:325-333`) and echoed as ignored (`registry/water.ts:361-367`); years is bounded 1-10 (`:48`, `:347-359`); the annual limit is fixed by the catalog source (`water-rights.ts:329`). |
| Feasibility check with reasons | partial | partial | no | Gates for cash (`registry/water.ts:383-393`), drought (`:394-424`) and capacity regression (`:425-442`); the dialog shows the dry-run result but no checklist of gates. |
| Renewal teaching | partial | partial | no | Expiry badge (`water-desk.tsx:113-135`, `:933-936`), renewal table (`:1001-1093`), `rightExpiryNotice` wording (`water-plan.ts:632-646`), Renew note (`water-desk.tsx:993-999`). |
| Expiry reminder before lapse | no | no | no | `namedDeadlines` has no water-right entry (`observe-alerts.ts:590-829`) and no alert exists; expiry only appears on the card or as a refused-pass code (`language.ts:197-198`). |
| Field chip `No right` / `Well right` | no | partial | no | The field card shows soil water but no water-right chip (`field-stand-card.tsx:317-340`); the record list is the only per-right view (`water-desk.tsx:2126-2214`). |
| Non-destructive refusal | partial | partial | no | The engine returns a code and leaves state untouched (`registry/water.ts:383-442`); the banner explains the code and offers the enabling tool (`outcome-banner.tsx:147-148`, `:560-562`). |
| Human money and units in the receipt | partial | partial | no | The tool receipt formats `*cents*` details as money (`settlement-preview.ts:120-127`); the outcome banner still prints remaining details as raw strings (`outcome-banner.tsx:596-609`) and acres stay unitless. |
| No raw id on a player surface | partial | partial | no | Field options are bare ids (`entity-options.ts:176`); source options read `surface (river_surface_right)` (`:341-350`). |

## Gaps

- No acquisition wizard: the Shop does not sell rights (no water-right entry exists outside the water desk), and the whole flow is the generic specialist form, including a "More arguments" search over every schema key (`action-dialog.tsx:672-699`). The prompt's steps 1/2/3 and its price card do not exist.
- The price is invisible until Review: no line items, no per-year cost, no bold total, no cash-after line (`action-summary.ts:466-484`). The engine formula is `annualLimit × 2,500 × years + maxFlow × 100 × years + acres × 1,000` (`registry/water.ts:368-372`).
- Sizing is partly a fiction: acres is always the whole field and a supplied value is ignored with an `ignoredArgs` echo (`registry/water.ts:361-367`, `water-rights.ts:325-333`); the annual limit is fixed by the catalog source, not the player (`water-rights.ts:329`).
- No feasibility checklist: the cash, drought and capacity-regression gates appear only as a single dry-run outcome (`registry/water.ts:383-442`), and the drought refusal is a `VALIDATION_ERROR` with a nested `rejectionCode` (`:410-424`).
- No expiry line with days and a reminder date, and no inbox reminder: an expired right only shows as `expired` on the card or as `WATER_RIGHT_EXPIRED` when a pass is refused (`language.ts:197-198`).
- No right dossier with irrigation history; the records list is a raw key/value dump capped at 14 fields (`records.ts:167`, `:216-232`).
- No `Acquire right` action on the field card and no `No right` chip; the player learns about the gap from a refused pass.
- Capacity regression is still an unexplained gate in the UI, though the tool now returns a warning string when the flag is omitted (`registry/water.ts:425-442`, `:497-511`).
- The receipt's money formatting improved (`settlement-preview.ts:120-127`) - fixed for the tool receipt - but the outcome banner still prints raw detail values and unitless acres (`outcome-banner.tsx:596-609`).
- The empty state says "No water-right records reported" (`water-desk.tsx:918-921`) instead of naming the acquisition path.
- Renew is still a fresh purchase that restarts expiry (`water-rights.ts:325-333`), not "extends expiry from the current year"; the desk now discloses this (`water-desk.tsx:993-999`) but claims remaining ML resets, while `usedMl` is carried into the new right.
- (new) The rights list and the renewal table are regex heuristics over capped entity records (`water-desk.tsx:227-283`, `water-plan.ts:548-620`): a right whose record loses a key to the 14-field cap silently becomes `remaining unknown` or `no expiry countdown`.
- (new) The renewal table promises `Days left` and `Renewal fee` (`water-desk.tsx:1022-1030`) but the engine publishes neither (no renewal-fee key exists in the water state; `water-plan.ts:572-594` reads them heuristically), so both columns normally read "—".
- (new) Renew's disabled reason lives only in a hover `title` (`water-desk.tsx:972-975`).

## Proposed UX

- **Field chip**: on each field card, `💧 Well right · 12.4 ML left` or `No water right · Irrigate blocked`, with `Acquire right` as the chip's action. The chip is the entry point, not a wizard hunt.
- **Right wizard** (three steps, one column):
  1. **Field and source** - a field picker with acres, current right and soil water; two source cards `Well · 150 LPM · 92% · 12¢/kWh` and `River · 420 LPM · 75% · 11¢/kWh`, each with a one-line `best for` sentence.
  2. **Sizing** - years stepper 1-10 with the new expiry beside it; acres shown as `28 ac (the whole field - a right always covers the field)`; annual limit shown as the source's fixed `25 ML/yr` with `this year's remaining` beside it; a live hint `Covers 28 ac, enough for about 3 passes at flowering`.
  3. **Review** - the price card with separate lines (`Annual limit 25 ML × 2,500¢ × 1 year`, `Flow 150 LPM × 100¢ × 1 year`, `Acres 28 × 1,000¢`), a bold total, `Cash 128,000¢ → 50,000¢ after`, the expiry line `Expires at the start of year 2 (in 365 days)` and the feasibility rows.
- **Feasibility checklist**: `Parcel can be irrigated`, `Right covers the field`, `Cash`, `No active burst`, `Soil not saturated`, `Drought capacity`. Each row is always visible with an icon, a sentence and, on failure, its fix button (`Increase years`, `Wait for the new year`, `Use the river`, `Borrow on the operating line`).
- **Deal on the confirm button**: `Buy WR-2 · 78,000¢ now · expires year 4`.
- **Receipt**: the right's name, covered acres, limit, expiry and the cash posted once, with `Buy another` / `Done`; a refusal ends on the failed checklist row, not a toast.
- **Right dossier** in the desk: the same facts as a permanent card plus the last three passes from `waterBudget.irrigation` (`observe-alerts.ts:3738-3770`) and a `Renew` that shows the new expiry and fee.
- Primary flow: field chip → wizard step 1 → step 2 (live price) → Review (lines + checklist) → Confirm → receipt → dossier.

## Data and server needs

- Publish the price components per source and the computed total so the wizard can render lines without re-deriving the engine formula (`registry/water.ts:368-372`): at minimum `annualLimitMl`, `maxFlowLpm`, `acres`, `years`, `costCents`.
- Include `cashCents` and the `cashAfterCents` estimate in the session context (cash is already published for other actions, `action-summary.ts:210-224`; the refusal also returns `requiredCents`/`cashCents`, `registry/water.ts:383-393`).
- Project the right's `expiresYearIndex`, `acres`, `annualLimitMl`, `usedMl`, `energyCostCentsPerKwh`, `curtailmentPct` and `priorityYear` directly rather than through the 14-field record cap (`records.ts:167`, `:216-232`).
- Add a deadline entry for right expiry so it reaches the deadline wall and inbox before lapse (`observe-alerts.ts:590-829`, `observe-views.ts:5120-5150`).
- Return the feasibility rows as structured data rather than one nested `VALIDATION_ERROR` (`registry/water.ts:339-442`).

## Accessibility

- The wizard is fully keyboard navigable with a progress list and focus trap; each step keeps its inputs when revisited (`action-dialog.tsx:166`, `:262-271`, draft restore `:436-445`).
- Pass/fail rows use icon and text, never colour alone; each row's sentence is the accessible name.
- Money is unit-bearing and grouped (`money`, `water-desk.tsx:937-941`) with tabular figures; the price card needs a plain-language summary for screen readers.
- Escape cancels with a discard guard when inputs changed (`action-dialog.tsx:256-271`).
- Many buttons are `size="sm"` = 28 px (`button.tsx:25`), below the 44 px target the prompt asks for.
- At 360 px each step is one column; the tables use `overflow-auto` (`water-desk.tsx:1006`), so they scroll rather than reflow. No axe run was made in this audit (static reading only).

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
- **Trusting the Renew note** - prevention: the note should say prior use carries and the expiry restarts, matching `water-rights.ts:325-333`; recovery: the dossier shows used and remaining before and after.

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

- Do students reason about acres × limit × years, or accept the guided default?
- Is expiry clearer as a day count or as a year number?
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

- The price formula components and source flow/limit values are catalog and engine truth (`registry/water.ts:368-372`, `catalog/water.ts:41-57`); the UI renders the lines.
- Expiry arithmetic and the year boundary are engine rules (`water-rights.ts:195-213`, `:302-357`).
- Feasibility gate order and rejection codes are engine rules (`registry/water.ts:339-442`, `water-rights.ts:718-859`); the UI maps them to sentences.
- Whole-field coverage and the capacity-regression guard are engine policy (`water-rights.ts:325-333`, `registry/water.ts:425-442`).
- NAV treatment of rights is engine scoring.
