# Biogas digester - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/energy-03-biogas-digester.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Needs core work. The digester can still be built, settled and its digestate applied only through generic actions, while the herd gate, the digester card, the digestate card and the NAV reconciliation the prompt is built around are not projected to the dashboard at all. Since the previous report, `ALREADY_SETTLED`, `ALREADY_BUILT` and `ALREADY_APPLIED` now have copy (`language.ts:387,390,419`), the digester record is visible in the Water desk's record browser (`water-desk.tsx:376`, `records.ts:108-119`), the digestate lot can be read as a raw `lot` record in the Storage desk (`storage-desk.tsx:21,563-585,896-949`), and `retire_enterprise` plus `repair_structure` exist as tools (`diversification.ts:641-726`, `machinery-repair.ts:502`). Still missing: any head-gate surface, a digester identity card, a digestate card with Apply, a pre-apply N/P/K preview, a flat-payment statement that is always visible, and an itemised NAV line.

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
| Build the digester | partial | partial | partial | Curated `action-catalog.ts:1279-1284` over `build_digester` (`diversification.ts:322-346`); no inputs, no gate, no deal shown. |
| Head-size requirement chip/dialog | no | no | no | `DIGESTER_MIN_HEAD` (`diversified-enterprises.ts:259-260`) is never sent to the dashboard; the gate data (`1127-1138`) and `digesterStatus` (`diversification.ts:505-543`) are unread in `src/_astro`. |
| Digester card: condition, due date, last payment | no | partial | no | The digester record appears in the Water desk record browser (`water-desk.tsx:376`) with raw fields; no joined card shows condition, due date or last payment. |
| Digestate inventory card | no | partial | no | The lot is readable as a raw `lot` record in the Storage desk record browser (`storage-desk.tsx:21,563-585,896-949`) and folded into its product/value totals (`566-574,637-641`); there is no digestate card and no Apply beside it. |
| Apply digestate with field picker and preview | partial | partial | partial | Specialist form `diversification.ts:381-420` over `applyDigestate` (`diversified-enterprises.ts:1550-1659`); the field picker is the plain list (`entity-options.ts:171-211`); dry run returns kg, value and N (`diversified-enterprises.ts:1650-1658`) but the receipt keeps only cents keys (`settlement-preview.ts:63-64`). |
| Settlement with receipt and repeat sentence | partial | partial | partial | `settle_biogas_revenue` (`diversification.ts:347-380`); `ALREADY_SETTLED` copy exists but is generic (`language.ts:419`); no due date or settled chip exists. |
| Flat annual payment stated as yearly | partial | partial | no | Only `water-desk.tsx:1397-1402` prints "Digester annual revenue", and only when the export meter has kWh (`observe-views.ts:1790-1801`); the engine declares the payment flat (`diversified-enterprises.ts:295-300`). |
| NAV recorded once with its value | partial | partial | partial | NAV is in the header (`view-model.ts:359-365`) and the Finance NAV breakdown (`finance-desk.tsx:1432-1465`); the digester is not itemised, and its one-season delta is exactly zero (`diversified-enterprises.ts:1089-1096`). |
| Map structure | no | no | no | `view-model.ts:302-321` maps housings only. |
| Queue/advisor/copilot settlement | no | no | partial | The Plan tray batches chores for one round (`plan-tray.tsx:15-128`); `suggestions.ts` has no energy rule and no scheduler rule targets biogas settlement. |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`RunDetail.tsx` decision trace).

## Gaps

- The head gate is discovered only by failing. `buildDigester` returns `SCALE_NOT_MET` with exact counts (`diversified-enterprises.ts:1127-1138`), and the copy that exists describes a power-scale shortfall ("Add a power unit or shed load", `language.ts:894-895`), not a herd. The counts appear only as raw rows after Review (`outcome-banner.tsx:596-609`).
- No digester identity card exists. Condition lives on the structure record, settlement on `lastSettledYearIndex`, digestate on inventory lots, and nothing joins them into one surface (`diversification.ts:505-543` is tool-only).
- Digestate is not presented as a resource: it is a raw `lot` row in the Storage desk record browser (`storage-desk.tsx:563-585,896-949`) and contributes to the aggregate product/value badges (`566-574,637-641`), but no card names kg on hand, value or an Apply action.
- The apply form cannot preview N (0.075 kg N per kg, `diversified-enterprises.ts:1628`): the engine computes it on execution, the dry run returns it (`1650-1658`), but the receipt filter drops `digestateKg` and `nitrogenKgHa` (`settlement-preview.ts:63-64`). There is also no rate input - the engine applies `min(lot, max(1, acres))` kg (`1595-1598`) - so the prompt's "bounded rate" is not a caller decision.
- The export block shows digester revenue next to the export meter, mixing two cash flows; the guard `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0` (`observe-views.ts:1790-1801`) hides it entirely in a year with no export, because the one-season NAV delta of a digester is exactly zero (`diversified-enterprises.ts:1089-1096`).
- The build action has no deal lines: the Deal section is skipped when the summary is empty (`action-dialog.tsx:752-785`), and `actionSummaryLines` has no digester case (`action-summary.ts:445-485`). The dry run does return capital, annual revenue, NAV delta and decommission as raw rows (`diversified-enterprises.ts:1241-1254`).
- No "requires power" explanation: `buildDigester` refuses when the power seam is down (`diversified-enterprises.ts:1140-1150`) with `reason: power_unavailable`, which `OutcomeBanner` prints as raw text (`outcome-banner.tsx:490-517`); `PRECONDITION_FAILED` and `POWER_UNAVAILABLE` copy exist but are generic (`language.ts:46-47,207-208`).
- No map presence (`view-model.ts:302-321`), no tutorial beat (`tutorial.ts:99-175`), no suggestion (`suggestions.ts:103-117`) and no glossary entry beyond Digestate (`glossary.ts:601-607`).
- Fixed: `ALREADY_SETTLED`, `ALREADY_BUILT` and `ALREADY_APPLIED` now have copy (`language.ts:387,390,419`), and retirement/repair have real tools (`diversification.ts:641-726`, `machinery-repair.ts:502`).
- (new) The no-digestate failure is unreadable: the engine returns `NO_DIGESTATE_INPUT` when no digestate lot is on hand (`diversified-enterprises.ts:1584-1594`), the tool remaps it to `INVENTORY_SHORT` with `engineCode` in details (`diversification.ts:407-415`), and neither code has correct copy - the `NO_DIGESTATE_INPUT` text talks about feedstock ("Feed it feedstock first", `language.ts:795-796`) and `INVENTORY_SHORT` has no entry, so the player sees "Inventory short." (`language.ts:1064-1079`).
- (new) Energy fields are still offered in the digestate field picker (`entity-options.ts:176`); the refusal `FIELD_IS_ENERGY_SITE` only arrives after submit (`diversified-enterprises.ts:1566-1568`), though its copy now exists (`language.ts:591-592`).

## Proposed UX

- One Digester card in the Water & Energy desk, placed directly under the Energy roster. Header: `Biogas digester · not built` or `Biogas digester · settled Y1`, with a single primary verb.
- Before the build the card is a gate, not a button: `Herd 64 / 100 head` with a thin progress bar, `36 short`, a `Grow your herd` link that opens the Animals desk, and Build disabled with the reason on its face.
- The build preview, when the gate passes, is a compact deal: capital $20,000, decommission $2,000, NAV line "$0 one-season net (revenue + resale - capital - decommission)", annual payment "$10,000 flat, once a year", digestate estimate "~ 640 kg · $12.80 value · $6.40 handling". Every number labelled estimate except capital.
- After the build, the same card becomes the account: condition band, `Settlement due day 365`, `Last paid Y1 · $10,000`, digestate on hand with its value, and the next enabling action as a sentence ("Settle Y2 revenue" or "Spread digestate on a field").
- Digestate row: `Digestate 640 kg · $12.80` with Apply. Apply opens a dialog whose field picker lists every field with its eligibility (`fallow · 40 ac`, `energy site - not eligible`, `already applied today`), then a read-only preview: field, kg the engine will apply (acres-bounded), N contributed, handling already sunk. Apply is the only commit.
- Settlement: button `Settle Y2 biogas revenue · $10,000`; receipt stage in-dialog with the flat payment, digestate kg and value booked, handling cost, net cash and ledger line; a repeat attempt reads "Already settled for Y2 - the payment posted on day 365."
- The card carries a `flat, not monthly` caption once, and the receipt repeats the period.
- The structure appears in the FarmBoard as a building tile with a digester glyph, tapping through to the card.

## Data and server needs

- Project a `digester` desk slice: installed, id, condition, `lastSettledYearIndex`, `settlementDueDay`, `annualRevenueCents`, `flatRevenue`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, digestate lots (kg, value), `enablingTool` - most of it exists in `digesterStatus` (`diversification.ts:505-543`).
- Publish `DIGESTER_MIN_HEAD`, `DIGESTER_CAPITAL_CENTS`, `DIGESTER_ANNUAL_REVENUE_CENTS` and `BIOGAS_REVENUE_IS_FLAT` as a catalog slice instead of engine-only constants (`diversified-enterprises.ts:259-300`).
- Publish digestate value and handling cents per kg so the preview can label them (`diversified-enterprises.ts:289-293`).
- Add `language.ts` entries for `SCALE_NOT_MET` as a herd gate (with counts), `INVENTORY_SHORT` for digestate, and a `NO_DIGESTATE_INPUT` text that names the digestate lot rather than feedstock.
- Give `apply_digestate` a dry-run preview the receipt can render (`nitrogenKgHa`, kg, field); `DRY_RUN_DOMAINS` already includes markets (`registry.ts:235-247`), and the engine returns the data (`diversified-enterprises.ts:1650-1658`).
- If the prompt's bounded rate is wanted, the engine must accept a rate argument; today it is fixed at `min(lot, max(1, acres))` (`diversified-enterprises.ts:1595-1598`).
- Itemise the digester in the NAV breakdown (`finance-desk.tsx:1432-1465`) so "no double count" is verifiable, not asserted.
- Add digester and settlement suggestions to `suggestions.ts` from the same slice.

## Accessibility

- Keyboard path: Water & Energy desk -> Digester card -> Build/Apply/Settle -> dialog -> receipt; Escape closes and focus returns to the opener (`use-focus-trap.ts:7-59`, `action-dialog.tsx:166`).
- The gate line's accessible name is the visible line: "64 of 100 head, 36 short"; the bar is `role="progressbar"` with the same numbers.
- Head count, payment and digestate always carry units (head, $, kg).
- Gate state is text plus icon, never colour alone; the disabled Build button names its reason.
- At 360 px the card stacks its rows and the Apply/Settle buttons stay >= 44 px.
- Axe: the head-gate dialog is a labelled dialog, the digestate table has headers, and the receipt is a definition list.

## Player mental model and learnability

- **Prerequisites:** the student has a herd, has seen an Energy card and a NAV line in Holdings.
- **Likely misconception:** the digester is a cash machine. The gate and the receipt must present it as a capital asset with one flat annual payment and a byproduct, not per-head income.
- **First success:** pass the 100-head gate, build, settle one year, and spread digestate on a field.
- **Teaching order:** the herd gate -> capital and NAV -> the flat annual settlement -> digestate inventory and application -> comparison with solar and wind.
- **Safe practice:** the gate shows the exact count against the requirement, and the digestate preview shows the field, kg and N before it is spread.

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
