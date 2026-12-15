# Biogas digester - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-03-biogas-digester.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work. The digester can be built, settled and its digestate applied only through generic specialist actions, while the herd gate, the digester card, the digestate card and the NAV reconciliation the prompt is built around are not projected to the dashboard at all.

## What the prompt asks for

- A Shop card under Energy ("Biogas digester") with a herd-size requirement chip, $20,000 capital, $10,000/year expected revenue and a digestate note.
- A head-gate dialog that reads "64 of 100 head, 36 short", keeps Build disabled until it passes, and puts "Grow your herd" beside it; capital shown with the NAV line it creates.
- A Digester card in holdings: condition, settlement due date, last payment, digestate inventory, next enabling action.
- A Digestate card in inventory: kg on hand, value, and Apply with a field picker.
- An application preview: kg applied, N/P/K contribution, field, handling cost - before Apply.
- A settlement receipt: annual payment, already-settled sentence, ledger line, "spread on another field".
- Digestate accumulation visible over the season, and applying it changing the field's nutrient card.
- Failures in plain sentences: herd short, cash short, duplicate build or settlement, blocked application with the next valid field.
- NAV honesty: the digester recorded once, no double counting; a flat annual payment that never reads as monthly.
- Map presence for the structure and a settlement that can be queued or proposed by the advisor.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build the digester | partial | partial | partial | `action-catalog.ts:1274-1281` "Build a digester" over `build_digester`; `diversification.ts:322-346`; no inputs, no gate shown |
| Head-size requirement chip/dialog | no | no | no | `DIGESTER_MIN_HEAD = 100` (`diversified-enterprises.ts:262`) is never sent to the dashboard; refusal data `requiredHead`/`currentHead` exists (`diversified-enterprises.ts:1081-1092`) but only appears after submit |
| Digester card: condition, due date, last payment | no | no | no | `digesterStatus` (`diversification.ts:505-543`) is a tool payload; the observation carries no digester slice |
| Digestate inventory card | no | partial | no | Digestate is a lot in `context.inventory` (`diversified-enterprises.ts:1315-1330`); the Storage desk only aggregates product ids and value (`storage-desk.tsx:566-578`) |
| Apply digestate with field picker and preview | partial | partial | partial | `apply_digestate` (`diversification.ts:381-420`, `diversified-enterprises.ts:1512-1625`) reaches the dialog as a specialist action; no N/P/K or cost preview (`action-summary.ts:449-486` has no case) |
| Settlement with receipt and repeat sentence | partial | partial | partial | `settle_biogas_revenue` (`diversification.ts:347-380`); generic receipt shows cents keys (`action-dialog.tsx:883-940`); `ALREADY_SETTLED` has no copy in `language.ts` |
| Flat annual payment stated as yearly | partial | partial | no | `water-desk.tsx:1395-1400` prints "Digester annual revenue" only when the export meter has kWh (`observe-views.ts:1779`) |
| NAV recorded once with its value | partial | partial | partial | `navCents` is in the header (`view-model.ts:357-363`) and Finance NAV breakdown (`finance-desk.tsx:1297-1320`); the digester is not itemised |
| Map structure | no | no | no | `buildingTiles` maps only housings (`view-model.ts:300-318`) |
| Queue/advisor/copilot settlement | no | no | partial | Plan tray runs arbitrary staged calls (`plan-tray.tsx:15-120`); no digester suggestion in `suggestions.ts` |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`AIScreen.tsx`, `RunDetail.tsx` decision trace).

## Gaps

- The head gate is discovered only by failing. `buildDigester` returns `SCALE_NOT_MET` with exact counts (`diversified-enterprises.ts:1081-1092`), but `language.ts` has no entry, so the banner reads "Scale not met." and the raw detail rows.
- No digester identity card exists. Condition lives on a structure record, settlement on `lastSettledYearIndex`, and neither is joined into one surface.
- Digestate is invisible as a resource: the inventory value is folded into a storage total (`storage-desk.tsx:566-578`), and no surface prints kg on hand.
- The apply form cannot preview N (0.075 kg N per kg applied, `diversified-enterprises.ts:1596`), because the engine computes it only on execution; there is no rate input - the engine applies `min(lot, max(1, acres))` kg (`diversified-enterprises.ts:1558-1562`) - so the prompt's "bounded rate" is not a caller decision.
- The export block shows digester revenue next to the export meter, mixing two cash flows; and the guard `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0` (`observe-views.ts:1779`) hides it entirely in a year where no export was metered, because the one-season NAV delta of a digester is exactly zero (`diversified-enterprises.ts:1035-1045`: $10,000 + $12,000 resale − $20,000 − $2,000 decommission).
- The build action has no preview lines: "The deal" says "No cash moves" (`action-dialog.tsx:695-699`) for a $20,000 posting.
- No "requires power" explanation: `buildDigester` refuses when the power seam is down (`diversified-enterprises.ts:1094-1102`) with `reason: power_unavailable`.
- No map presence, no tutorial beat, no suggestion, and no glossary entry for digester economics beyond Digestate (`glossary.ts:601-607`).

## Proposed UX

- One Digester card in the Water & Energy desk, placed directly under the Energy roster. Header: `Biogas digester · not built` or `Biogas digester · settled Y1`, with a single primary verb.
- Before the build the card is a gate, not a button: `Herd 64 / 100 head` with a thin progress bar, `36 short`, a `Grow your herd` link that opens the Animals desk, and the Build button disabled with the reason on its face.
- The build preview, when the gate passes, is a compact deal: capital $20,000, decommission $2,000, NAV line "$0 one-season net (revenue + resale − capital − decommission)", annual payment "$10,000 flat, once a year", digestate estimate "≈ 640 kg · $12.80 value · $6.40 handling". Every number labelled estimate except capital.
- After the build, the same card becomes the account: condition band, `Settlement due day 365`, `Last paid Y1 · $10,000`, digestate on hand with its value, and the next enabling action as a sentence ("Settle Y2 revenue" or "Spread digestate on a field").
- Digestate row: `Digestate 640 kg · $12.80` with Apply. Apply opens a dialog whose field picker lists every field with its eligibility (`fallow · 40 ac`, `energy site - not eligible`, `already applied today`), then a read-only preview: field, kg the engine will apply (acres-bounded), N contributed, handling already sunk. Apply is the only commit.
- Settlement: button `Settle Y2 biogas revenue · $10,000`; receipt stage in-dialog with the flat payment, digestate kg and value booked, handling cost, net cash, ledger line; the repeat attempt reads "Already settled for Y2 - the payment posted on day 365."
- The card carries a `flat, not monthly` caption once, and the receipt repeats the period.
- The structure appears in the FarmBoard as a building tile with a digester glyph, tapping through to the card.

## Data and server needs

- Project a `digester` desk slice: installed, id, condition, `lastSettledYearIndex`, `settlementDueDay`, `annualRevenueCents`, `flatRevenue`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, digestate lots (kg, value), `enablingTool` - most of this exists in `digesterStatus` (`diversification.ts:505-543`).
- Publish `DIGESTER_MIN_HEAD`, `DIGESTER_CAPITAL_CENTS`, `DIGESTER_ANNUAL_REVENUE_CENTS` and `BIOGAS_REVENUE_IS_FLAT` as a catalog slice instead of engine-only constants (`diversified-enterprises.ts:262-301`).
- Publish digestate value and handling cents per kg so the preview can label them (`diversified-enterprises.ts:290-294`).
- Add `language.ts` entries for `SCALE_NOT_MET` (with counts), `ALREADY_BUILT`, `ALREADY_SETTLED`, `ALREADY_APPLIED`, `NO_DIGESTATE_INPUT` and `FIELD_IS_ENERGY_SITE`.
- `apply_digestate` should return a dry-run preview (`nitrogenKgHa`, kg, field) - `DRY_RUN_DOMAINS` already includes markets (`registry.ts:234-246`), the handler just ignores `dry_run`.
- If the prompt's bounded rate is wanted, the engine must accept a rate argument; today it is fixed at `min(lot, max(1, acres))` (`diversified-enterprises.ts:1558-1562`).
- Itemise the digester in the NAV breakdown (`finance-desk.tsx:1297-1320`) so "no double count" is verifiable, not asserted.
- Add digester/settlement suggestions to `suggestions.ts` from the same slice.

## Accessibility

- Keyboard path: Water & Energy desk → Digester card → Build/Apply/Settle → dialog → receipt; Escape closes and returns focus (`useFocusTrap`, `action-dialog.tsx:130`).
- The gate line's accessible name is the visible line: "64 of 100 head, 36 short"; the bar is `role="progressbar"` with the same numbers.
- Head count, payment and digestate always carry units (head, $, kg).
- Gate state is text plus icon, never colour alone; the disabled Build button names its reason.
- At 360 px the card stacks its rows and the Apply/Settle buttons stay ≥ 44 px.
- Axe: the head-gate dialog is a labelled dialog, the digestate table has headers, and the receipt is a definition list.

## Player mental model and learnability

- **Prerequisites:** the student has a herd, has seen an Energy card and a NAV line in Holdings.
- **Likely misconception:** the digester is a cash machine. The gate and the receipt must present it as a capital asset with one flat annual payment and a byproduct, not a per-head income.
- **First success:** pass the 100-head gate, build, settle one year, and spread digestate on a field.
- **Teaching order:** the herd gate → capital and NAV → the flat annual settlement → digestate inventory and application → comparison with solar and wind.
- **Safe practice:** the gate shows the exact count versus the requirement, and the digestate preview shows the field, kg and N before it is spread.

## Usability risks

- **Building short of 100 head** - prevention: the gate dialog shows the count against the requirement and a herd link; recovery: the refusal repeats the numbers.
- **Counting the digester twice on the books** - prevention: one card with one NAV line, itemised in the Finance breakdown; recovery: the receipt shows cash and NAV before/after.
- **Applying digestate at the wrong field or rate** - prevention: the picker marks ineligible fields and the preview states the engine-applied kg; recovery: a refusal names the next valid field.
- **Settling twice** - prevention: the due date and a settled chip; recovery: the receipt explains the repeat in a sentence.
- **The flat payment read as monthly** - prevention: "flat $10,000 per year" on the card and receipt; recovery: the card shows the due date and the last payment.
- **An Apply disabled by an invisible reason** - prevention: the picker lists field reasons; recovery: the preview names the next valid field.

## Emotional experience and pacing

- **Before:** the appeal of closing a loop - manure to power to fertilizer - with a gate that makes the herd feel productive.
- **During:** steady stewardship; the structure and the digestate pile grow through the season.
- **After:** satisfaction at a settlement plus a field that got fed.
- **Peak and ending:** the first settlement is the peak; spreading digestate is the ending. Remove the set-and-forget feeling by keeping the digestate row and the next enabling action on the card.

## Juice and feedback moments

- **Digester built** (level 3): the structure appears on the map and cash and NAV update together; reduced motion: tile and numbers; sound: opt-in construction clunk.
- **Digestate accumulates** (level 1): the kg row ticks up at settlement; reduced motion: same numbers; sound: none.
- **Settlement posts** (level 2): the flat payment lands on the ledger line; reduced motion: final number; sound: opt-in register chime.

## Open questions

- Is 100 head the right gate to make the digester feel earned rather than locked?
- Does a flat $10,000/year stay interesting without variation, or does the digestate need to carry the variance?
- Should digestate value be shown in dollars, in N/P/K, or both - and does a rate input belong in the player's hands at all?

## Acceptance criteria

- [ ] A student can see why the digester is locked or available from the herd count alone.
- [ ] Building shows capital and the NAV line with no double count, and an itemised NAV entry.
- [ ] Settlement posts once and a repeat is explained in a sentence.
- [ ] Digestate is a visible inventory with a field application path and a pre-apply preview.
- [ ] Every rejection is specific and offers a next action.
- [ ] The digester, its NAV and its cash survive save and year boundary.
- [ ] The head gate shows current and required counts with a herd link and Build stays disabled until it passes.
- [ ] Capital, NAV and the flat annual payment are labelled and reconciled in a receipt.
- [ ] Digestate kg, value and N contribution are unit-labelled and previewed before Apply.
- [ ] The gate and digestate dialogs at 360 px have no overflow and no serious axe violations.
- [ ] The field picker marks ineligible fields with reasons; no surface accepts a typed field id.

## Core dependencies (out of scope)

- Herd head count, digestate inventory and soil application are server-side state.
- The flat revenue cadence and the once-per-year guard are engine rules the UI displays.
- NAV inclusion of the digester and digestate handling costs are core bookkeeping; the one-season NAV delta is exactly zero by construction.
- A player-chosen digestate rate would be an engine change; today the rate is acres-bounded.
