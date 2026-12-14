# Biogas digester - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-03-biogas-digester.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the digester can be built, settled and its digestate spread through generic tool forms, but the herd gate, the Digester and Digestate cards, the NAV line and the settlement receipt that make the loop feel like a closed circle are missing.

## What the prompt asks for

- Build a digester only when the herd is large enough, with the gate shown honestly before commitment.
- Settle one flat annual revenue payment with a receipt and an "already settled" state.
- Treat digestate as a real byproduct: a quantity, a value and a field application path.
- Keep the digester on the NAV books without double counting.
- Teach the difference between a capital asset and an annual cash flow.
- Guided Farm: a Shop Energy card with a 100-head chip, a Digester card in holdings, a Digestate card in inventory.
- Manual: build, settle, digestate work order and NAV record.
- AI cockpit: the head-gate check, build, settlement and application with cash and NAV after each.
- Explain insufficient herd, insufficient cash, duplicate build or settlement, and a blocked digestate application with a next action.
- Keep the digester, its NAV and its cash durable across save and year boundary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build the digester | partial | partial | partial | `Build a digester` action with no inputs (`action-catalog.ts:859`); `build_digester` (`diversification.ts:325`) |
| Herd gate dialog with count vs 100 | no | no | no | `digesterStatus` with `herdHead`, `requiredHead`, `headShortfall` is only in `get_enterprise_status` (`diversification.ts:505-543`); refusal is `SCALE_NOT_MET` (`diversified-enterprises.ts:1083-1090`) |
| Shop Energy card with 100-head chip | no | no | no | Shop > Equipment is one machinery button (`shop-dialog.tsx:124-131`) |
| Digester card (condition, due date, last payment, digestate, next action) | no | no | no | No card; generic `digester` record and `Energy export` raw slice (`market-desk.tsx:730`) |
| Settle the flat annual revenue | yes | yes | partial | `settle_biogas_revenue` specialist tool (`diversification.ts:350`) |
| Settlement receipt and repeat state | no | partial | no | Flat and coproduct fields arrive in `details` (`diversification.ts:1303-1313`); no ticket (`settlement-preview.ts:148-200`) |
| Digestate card (kg, value, Apply) | no | partial | no | Inventory rows aggregate it (`holdings-card.tsx:123-146`; `storage-desk.tsx:265-275`); no dedicated card |
| Apply digestate with a field preview | partial | partial | partial | `apply_digestate` specialist form with a field select (`diversification.ts:384`); engine applies nitrogen only (`diversified-enterprises.ts:1590-1594`) |
| NAV record without double counting | partial | partial | no | NAV total in `finance-desk.tsx:225-283`; no per-enterprise line (`finance-plan.ts:432-477`) |
| Duplicate build/settlement explained | partial | partial | partial | `ALREADY_BUILT`/`ALREADY_SETTLED` fall back to title case (`language.ts:36-43`) |
| Structure visible on the map | no | no | no | Map buildings are housings only (`view-model.ts:227-245`) |
| Persist digester, NAV and cash | yes | yes | partial | Session persistence in `manager.ts`; cockpit shows logs, not state |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The gate is invisible until it fails. `build_digester` has no inputs and no pre-check, so a player with 64 head learns the rule only from `SCALE_NOT_MET`; the `requiredHead` and `currentHead` in the result details are hidden inside a collapsed table (`journal-panel.tsx:202-220`).
- There is no "Grow your herd" recovery link. Herds are on the map and in the Animals desk, but the refusal carries only `enablingTool: 'buy_livestock'` (`diversified-enterprises.ts:1092`), which the outcome banner renders as a tool name.
- No Digester card: condition, settlement due day, last payment, digestate inventory and the next enabling action live in separate raw places or not at all.
- Digestate has no card and no product identity. `DIGESTATE_PRODUCT_ID` is a synthetic id (`diversified-enterprises.ts:291`) absent from the product catalog, so inventory lists show `digestate` and the Storage Desk only counts it.
- The application has no preview of kg or N. The engine applies `min(lot, max(1, acres))` kg and only nitrogen (`diversified-enterprises.ts:1590-1594`); the form shows a field picker and nothing about the rate, and there is no rate input at all despite the prompt's "rate too high" failure.
- NAV has no digester line. `navBreakdown` only reads records whose kind matches `/nav|balance|ledger|asset|liabilit/` (`finance-plan.ts:432-450`), so neither the digester nor its decommission payable appears as a bucket.
- The settlement receipt is undressed: `flatCashCents`, `digestateCoproductCents` and the handling cost are raw details, and the annual cadence is a code (`ALREADY_SETTLED`) rather than a due-date state.
- The power dependency is unexplained: `buildDigester` refuses when power is unavailable (`diversified-enterprises.ts:1094-1104`) but no panel says the digester needs a live grid or generator.
- `apply_digestate` is buried in More tools; there is no suggested action after settlement even though digestate must be spread before spring.
- The Office Water & Energy tab (`office-dialog.tsx:122`) lists digester records among generic energy records with no ordering or explanation (`water-desk.tsx:32,446`).

## Proposed UX

- **Shop > Energy > Biogas digester card**: digester glyph, a `Requires 100 head` chip showing "your herd: 64", "$20,000 capital", "$10,000/year contracted (flat)", "produces digestate for your fields", and a decommission note. The chip turns from amber to green at the gate.
- **Head-gate dialog** on Build: "Your herd: 64 head. The digester needs 100." with a herd breakdown by species and a primary `Grow your herd` button that opens the Animals desk. When the gate passes, the dialog becomes the build preview: capital, NAV delta, annual payment, digestate estimate, decommission.
- **Digester card** in the Water & Energy desk and a small Guided rail: structure icon, condition, `Settled for year N` or `Payment due`, the flat amount, digestate kg and value on hand, and two actions - `Settle revenue` and `Spread digestate`.
- **Digestate card** in the inventory/holdings list: kg on hand, dollar value, "enough for N acres", and `Apply` with a field picker. Fields already treated this day are disabled with the date.
- **Application preview**: field, acres, kg to apply, nitrogen kg/ha added, residue, consumed value, and a note that handling cost was already paid at settlement. It never claims P/K because the engine applies only nitrogen.
- **Settlement receipt**: flat contracted payment, digestate booked to inventory, digestate handling cost, and the net cash effect, each on its own line, plus the ledger line and an already-settled state that links to the earlier receipt.
- **NAV line** in the Finance Desk: "Biogas digester $X" as one asset row and "Decommission payable $Y" as one liability row, so the build reconciles cash and NAV in one place.
- Primary flow: pass the herd gate -> build -> see the structure and NAV line -> settle the year -> read the receipt -> apply digestate to a field before spring -> see the field nutrient change.

## Data and server needs

- Project `digesterStatus` (installed, digesterId, herdHead, requiredHead, headShortfall, gateMet, flatRevenue, annualRevenueCents, decommissionLiabilityCents, condition, settlementDueDay, lastSettledYearIndex, digestate lots) from `get_enterprise_status` (`diversification.ts:505-543`) into `TurnContext`.
- Project digestate lots with a display name, unit and value; either add digestate to the product catalog or add a `productName` fallback in the inventory view.
- Expose `lastDigestateDay`/`lastDigestateYearIndex` per field and the field's nitrogen before/after so the preview can be honest.
- Add a `BiogasSettlementView` receipt shape (flatCashCents, digestateCoproductCents, handlingCents, netCashCents) from the data already returned at `diversification.ts:1303-1313`.
- Surface the power precondition and its enabling tools in the build action's reason, not only in the failure payload.
- Add NAV buckets for diversified enterprises and their decommission payable, or project the digester value into the finance desk view (`protocol.ts` `FinanceView`).
- Keep `apply_digestate` in the main action list with a field target and a preview; the engine already supports dry run through the markets domain (`registry.ts:218-231`).
- No new route: `GET /api/sessions/:sessionId` already carries the context; keep seed redaction in `observation.ts#redactSeeds`.

## Accessibility

- Herd count, payment and digestate are announced with units ("64 head of 100", "$10,000 per year", "1,240 kg").
- The gate state uses text plus icon ("Gate open" / "20 head short"), never color alone.
- Keyboard path: Energy card -> gate dialog -> build preview -> digester card -> settle -> digestate card -> field preview -> apply, with focus restored after each dialog.
- The digestate inventory chart, if any, has a text summary; reduced motion keeps the map marker and counters static.

## Player mental model and learnability

- **Prerequisites:** the student has a herd, has seen an Energy shop card and a NAV line in the Finance Desk.
- **Likely misconception:** the digester is a cash machine, or the digestate is free fertilizer. The gate dialog and receipt must frame it as a capital asset with one flat annual payment and a valued byproduct.
- **First success:** pass the 100-head gate, build, settle one year, and spread digestate on a field before spring.
- **Teaching order:** herd gate -> capital and NAV -> flat annual settlement -> digestate inventory and application -> comparison with solar and wind.
- **Safe practice:** the gate dialog shows exact numbers before the build, and the digestate preview shows kg, nitrogen and consumed value before it is spread.
- **Mode clarity:** the advisor may remind and the copilot may propose settlement labelled as advice; the AI cockpit shows the model's own calls and must not present them as the player's decision.

## Usability risks

- **Building short of 100 head** - prevention: the gate dialog shows the count against the requirement with the shortfall; recovery: `Grow your herd` opens the Animals desk.
- **Counting the digester twice on the books** - prevention: one NAV asset line and one decommission liability line; recovery: the Finance Desk reconciles cash and NAV after the build.
- **Spreading digestate on the wrong field or twice in a day** - prevention: the field picker shows last application and the preview shows acres and kg; recovery: the blocked application names the field and the previous date and offers the next valid field.
- **Settling twice** - prevention: the card shows `Settled for year N` and the due day; recovery: the repeat opens the receipt with a sentence.
- **Trusting the flat payment as the net gain** - prevention: the receipt separates the $10,000 payment from the digestate handling cost and shows the net cash; recovery: the NAV line shows the asset and payable together.

## Emotional experience and pacing

- **Before:** the appeal of closing a loop - manure to power to fertilizer.
- **During:** steady stewardship; the structure and the digestate pile grow through the season.
- **After:** satisfaction at a settlement plus a field that got fed.
- **Peak and ending:** the first settlement is the peak; spreading digestate before spring is the ending. Remove the feeling that the digester is a set-and-forget building by making the annual cadence and the digestate debt visible.

## Juice and feedback moments

- **Digester built** (level 3 on the first build, level 2 after): the structure rises on the map and cash and NAV update together; reduced motion: map marker and numbers; sound: opt-in construction clunk.
- **Digestate accumulates** (level 1): the inventory kg ticks up with a text delta and no motion; reduced motion: the same numbers; sound: none.
- **Settlement posts** (level 2): the flat payment lands on the ledger line and the digestate lot appears, ending on the settled values; reduced motion: final numbers; sound: opt-in register chime.

## Open questions

- Is 100 head the right gate to make the digester feel earned rather than locked, given a starting herd may be far below it?
- Does a flat $10,000/year stay interesting without variation, or does the digestate byproduct carry enough of the story?
- Should digestate value be shown in dollars, in nitrogen kg/ha, or both, given the engine returns only nitrogen?

## Acceptance criteria

- [ ] A student can see why the digester is locked or available from the herd count alone, without reading a code.
- [ ] Building shows capital, NAV asset and decommission liability with no double count.
- [ ] Settlement posts once and a repeat is explained with a link to the receipt.
- [ ] Digestate is a visible inventory with a field application path and a preview.
- [ ] Every rejection - herd, cash, duplicate, blocked field - is specific and offers a next action.
- [ ] The digester, its NAV and its cash survive save and year boundary.

## Core dependencies (out of scope)

- Herd head count, digestate inventory and soil application must stay server-side state.
- Flat revenue cadence and the once-per-year guard are engine rules the UI only displays (`diversified-enterprises.ts:1214-1240`).
- NAV inclusion of the digester and digestate handling costs are core bookkeeping.
- Applying P/K as well as nitrogen would be an engine change; the UI must not promise it.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: power & backup card, automation asset cards, nightly log, infrastructure watch, energy site card, rule-bound state.
- **Still open** (this report's own Gaps):
  - The gate is invisible until it fails. `build_digester` has no inputs and no pre-check, so a player with 64 head learns the rule only from `SCALE_NOT_MET`; the `requiredHead` and `currentHead` in the result details are hidden inside a collapsed table (`journal-panel.tsx:202-220`). - still open
  - There is no "Grow your herd" recovery link. Herds are on the map and in the Animals desk, but the refusal carries only `enablingTool: 'buy_livestock'` (`diversified-enterprises.ts:1092`), which the outcome banner renders as a tool name. - still open
  - No Digester card: condition, settlement due day, last payment, digestate inventory and the next enabling action live in separate raw places or not at all. - still open
  - Digestate has no card and no product identity. `DIGESTATE_PRODUCT_ID` is a synthetic id (`diversified-enterprises.ts:291`) absent from the product catalog, so inventory lists show `digestate` and the Storage Desk only counts it. - still open
  - The application has no preview of kg or N. The engine applies `min(lot, max(1, acres))` kg and only nitrogen (`diversified-enterprises.ts:1590-1594`); the form shows a field picker and nothing about the rate, and there is no rate input at all despite the prompt's "rate too high" failure. - still open
  - NAV has no digester line. `navBreakdown` only reads records whose kind matches `/nav|balance|ledger|asset|liabilit/` (`finance-plan.ts:432-450`), so neither the digester nor its decommission payable appears as a bucket. - still open
  - The settlement receipt is undressed: `flatCashCents`, `digestateCoproductCents` and the handling cost are raw details, and the annual cadence is a code (`ALREADY_SETTLED`) rather than a due-date state. - still open
  - The power dependency is unexplained: `buildDigester` refuses when power is unavailable (`diversified-enterprises.ts:1094-1104`) but no panel says the digester needs a live grid or generator. - still open
  - `apply_digestate` is buried in More tools; there is no suggested action after settlement even though digestate must be spread before spring. - still open
  - The Office Water & Energy tab (`office-dialog.tsx:122`) lists digester records among generic energy records with no ordering or explanation (`water-desk.tsx:32,446`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
