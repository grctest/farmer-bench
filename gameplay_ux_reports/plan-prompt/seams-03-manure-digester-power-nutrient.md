# Manure digester, power and nutrient chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already enforces the herd gate, the one-digester rule, the once-a-year biogas settlement that mints one digestate lot, digestate application through the soil path and a lien block on power export, but the dashboard shows only a generic `Build a digester` action, a single digester-revenue line in the water desk's export meter and a glossary entry for digestate: there is no digester card, no herd gauge, no digestate lot identity, no spread dialog, no chain checklist and no lien badge on the power card.

## What the prompt asks for

- One legible chain: herd feedstock → digester → biogas cash + digestate lot → field nutrients → metered power export.
- An honest build gate: minimum herd shown with the gap, one digester per farm, capital posted once.
- A flat annual biogas settlement with a receipt and exactly one digestate lot sized from the herd.
- Digestate as real inventory: valued once in NAV, never relabelled as saleable grain, applied through the normal nutrient path with no second credit and no typed nutrient value.
- A power-export card with meter, tariff and dollars plus a lien badge that blocks export while the energy site is pledged and names the release action.
- Guided Farm surfaces (Digester card in Holdings → Energy, feedstock gauge, settlement calendar, digestate lot, spread action, power card), Manual tools, and an AI trace of the whole sequence including the lien block.
- Deal-before-commit previews and in-dialog receipts for build, spread and export.
- Failure copy for a small herd, an existing digester, a settled year, a relabel attempt, no field, a lien block, no meter and short cash.
- Accessibility: number-plus-word gauges, explicit units, a text chain checklist, lien as text plus icon plus colour, focus-trapping dialogs, reduced motion, 360 px wrapping and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Digester card with herd gauge and lock | no | no | partial | Only a catalog action (`action-catalog.ts:1275-1279`); engine returns `requiredHead`/`currentHead` on refusal (`diversified-enterprises.ts:1082-1096`); no component reads `digesterStatus` |
| Build once, capital once | partial | partial | partial | Engine `ALREADY_BUILT` and cash check (`diversified-enterprises.ts:1107-1135`); generic action form has no herd or NAV preview |
| Annual biogas settlement with receipt | no | partial | partial | `settle_biogas_revenue` tool (`diversification.ts:337-380`) is reachable only through All farm tools; revenue is one line in `water-desk.tsx:1397-1399` |
| Digestate lot card | no | no | no | Glossary only (`glossary.ts:601-605`); the inventory table shows the raw `productId` and value (`market-depth.tsx:1010-1046`) |
| Spread digestate with N/P/K preview | no | partial | partial | `apply_digestate` tool (`diversification.ts:384-412`) is not in the action catalog; engine applies a fixed kg figure and returns nitrogen only (`diversified-enterprises.ts:1560-1590`) |
| Power export card with lien badge | no | partial | partial | Export meter and Settle button (`water-desk.tsx:1352-1420`); engine lien block with `release_lien` (`diversification.ts:78-93,109-123`); no lien word in `water-desk.tsx` |
| Chain view | no | no | no | `chain-view` is a failure-carrier inspector (`chain-plan.ts:1-25`), not the four-link digester chain |
| NAV counts digester, digestate and power receivable once | no | partial | no | Generic asset/liability buckets (`finance-desk.tsx:1436-1470`); no digester or digestate row is named |
| Second year repeats without double counting | no | partial | partial | Engine once-key and `ALREADY_SETTLED` (`diversified-enterprises.ts:1225-1233`); no receipt to inspect |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **The digester has no home.** The only dashboard reference is `digesterAnnualRevenueCents` inside the "Energy & export" card (`water-desk.tsx:493-494,1395-1399`); the manure desk never mentions a digester, so a player who owns one cannot find its condition, settlement date or output.
- **The herd gate is invisible until refusal.** `buildDigester` returns `SCALE_NOT_MET` with `requiredHead`, `currentHead` and `enablingTool: buy_livestock` (`diversified-enterprises.ts:1082-1096`), but the catalog entry carries no gate copy (`action-catalog.ts:1275-1279`).
- **No settlement receipt.** The settlement posts cash, inventory, production and handling ledger lines (`diversified-enterprises.ts:1240-1300`), yet the UI offers no "Settle biogas" action, no year marker and no receipt.
- **Digestate has no identity.** It is a lot with `productId: 'digestate'`, kg and value (`diversified-enterprises.ts:1302-1326`); the UI calls it by product id, never says "not a grain lot", and offers no Apply verb.
- **The spread has no preview and no choice.** `applyDigestate` consumes the first digestate lot, applies `min(lot.quantity, max(1, round(acres)))` kg and returns only `nitrogenKgHa` (`diversified-enterprises.ts:1545-1590`); there is no quantity control, no field picker, no before/after and no P/K despite the prompt.
- **Power export hides the lien.** The water desk enables Settle whenever the action exists (`water-desk.tsx:1408-1420`); the `SALE_REQUIRES_LIEN_RELEASE` refusal and its `release_lien` path arrive only in the outcome banner.
- **`energyExport` is an untyped bag.** The protocol declares it `unknown` (`protocol.ts:1450`) and the desk re-parses it defensively (`water-desk.tsx:489-500`), so a new field cannot be trusted end to end.
- **The AI trace loses three of four calls.** `settle_biogas_revenue` maps to market by prefix, but `build_digester`, `apply_digestate` and `release_lien` all fall to `other` in `decision-trace.ts:55-100`.

## Proposed UX

- **Holdings → Energy → Digester card** with a four-step chain checklist across the top (Feedstock · Biogas · Digestate · Power), each step a text row with a tick, a value and a receipt link.
- **Feedstock gauge:** "Herd 120 of 100 head · gate met" or "Herd 64 of 100 · 36 short" with a `Grow your herd` link; the build button prints its own block reason and the capital line shows cash after.
- **Settlement strip:** "Last settled Y2 · $10,000 biogas + 1,200 kg digestate on day 365", a next-date countdown and a `Settle` button that opens a receipt dialog (flat amount, lot kg and value, handling cost, ledger line, `Do another` disabled once settled).
- **Digestate lot card** in Inventory: "Digestate · 1,200 kg · N 90 / P 18 / K 36 kg (est.)", book value, "Not saleable as grain", and `Apply to field`.
- **Application dialog:** eligible-field picker with current soil N, a kg stepper bounded by the lot, per-field suggested rate, N/P/K applied, handling cost, cash after, and an in-dialog receipt on confirm.
- **Power export card:** meter kWh, tariff, amount due, lien badge (`clear` / `Pledged to Northside Bank`), and when pledged a one-click `Release lien at the lender desk` beside a disabled Settle with the same sentence.
- **NAV breakdown rows** named "Digester asset", "Digestate inventory" and "Power receivable", each with `counted once` and a link to its source.

## Data and server needs

- Add action-catalog entries for `settle_biogas_revenue`, `apply_digestate` with `fieldId` and `quantityKg`, and `release_lien`, so none depends on All farm tools.
- Project `digesterStatus` (installed, herdHead, requiredHead, headShortfall, gateMet, annualRevenueCents, settlementDueDay, lastSettledYearIndex, digestateLots, enablingTool) from `diversification.ts:505-540` into the sales or water slice.
- Type `energyExport` in `protocol.ts:1450` and add `lienStatus`, `lienReleased`, `lenderName`, `lienCents` and a `blockedReason` from `powerExportLienBlock`.
- Expose a digestate lot view with nutrient analysis, book value and a `saleable: false` flag; today the lot carries only id, product, kg and value.
- Return a settlement receipt from `settle_biogas_revenue` (year, flat amount, digestate kg and value, handling cost, ledger entry id) and an application receipt from `apply_digestate` (field, kg, N/P/K, cost).
- Accept `quantityKg` in `apply_digestate` and return all three nutrients; today the quantity is `min(lot, acres)` and only nitrogen is applied.
- Map `build_digester`, `apply_digestate`, `settle_biogas_revenue` and `release_lien` explicitly in `decision-trace.ts` so the AI trace reads as a chain.

## Accessibility

- The herd gauge and chain checklist are text first: "120 of 100 head, gate met", "Digestate: 1,200 kg, valued $24" - never a bar alone.
- Units are explicit at every number: head, kg, N/P/K kg, kWh, ¢/kWh, dollars.
- The lien badge pairs the word `Pledged` with an icon, the lender name and a colour; the accessible name includes the amount.
- Spread dialog: Tab reaches field picker → quantity → confirm; Escape closes with a discard guard and returns focus to the lot card; the receipt is announced.
- At 360 px the N/P/K table and chain checklist stack into one column with 44 px controls and no horizontal overflow.
- Reduced motion stops the digester fan and gauge fills; the status text and final values remain.

## Player mental model and learnability

- **Prerequisites:** the student knows a herd produces manure and that a field takes nutrient applications.
- **Likely misconception:** biogas pays monthly or per animal. It is one flat annual settlement, so the card must say "annual", show the next settlement day and never imply a per-head tariff.
- **First success:** pass the herd gate, build once, and see the first settlement post cash plus one digestate lot in the same receipt.
- **Teaching order:** herd gate, build once, annual settlement, spread digestate, export power, then the lien.
- **Safe practice:** the digester card stays visible-but-locked before the herd is ready, and the spread dialog previews N/P/K before any commitment.

## Usability risks

- **Expecting a second digester or a second payment** - prevention: "One digester per farm" and a settled-this-year state on the card; recovery: the settlement receipt with its day and year.
- **Trying to sell digestate as grain** - prevention: the lot card says "Not saleable as grain"; recovery: the refusal offers Apply to field or Store.
- **Spreading blind** - prevention: the dialog shows kg, N/P/K, handling cost and the field's before/after levels; recovery: cancel leaves the lot and soil untouched.
- **Surprised by the lien** - prevention: the badge appears on the power card before the attempt; recovery: Release lien sits one click from the disabled Settle.
- **A missing meter read as $0 due** - prevention: "Not metered - no export meter on this site" with the enabling tool; recovery: the metering action is linked while the lien state stays visible.
- **A disabled Export with no visible reason** - prevention: the disabled button carries the lien or no-tariff sentence inline; recovery: the release or meter action is adjacent.

## Emotional experience and pacing

- **Before:** builder's ambition and curiosity about how the four links connect.
- **During:** satisfaction as each chain step ticks with a receipt and the digestate lot becomes real.
- **After:** pride in a closed loop, then tension when the lien appears.
- **Peak and ending:** the first power-export settlement is the peak; the second-year repeat with no double counting is the ending. Remove the worry that the same dollar was counted twice.

## Juice and feedback moments

- **Chain link completes** (level 2): the checklist row ticks with its receipt; reduced motion: instant check; sound: soft mechanical click, opt-in.
- **Annual settlement** (level 3): the biogas amount and digestate lot appear together in the receipt; reduced motion: final values; sound: cash plus a low fan hum, opt-in.
- **Spreading digestate** (level 2): the field nutrient bars rise as the lot shrinks; reduced motion: instant values; sound: none.
- **Lien block** (level 1): the power card dims while the release path stays highlighted; reduced motion: same; sound: none.

## Open questions

- After one settlement, can a student see manure as three products, or does the chain need a diagram rather than a checklist?
- Should digestate have a market alternative, or is apply-only the honest design?
- How visible should the lender lien be before the player hits it - a badge from the start, or only once pledged?

## Acceptance criteria

- [ ] A student can build a digester, see the annual payment and spread digestate without reading JSON or a tool name.
- [ ] The herd minimum is shown before the build and the gap links to the herd action.
- [ ] Only one digester can exist and capital is charged once.
- [ ] The biogas payment posts once per year and a second settlement is refused in the receipt.
- [ ] Digestate appears as inventory, reaches NAV once, and cannot be relabelled as grain.
- [ ] Spreading digestate applies N/P/K through the normal nutrient system with no double credit.
- [ ] Power export is blocked while pledged and the release path is one click from the block.
- [ ] The whole chain repeats in a second year without double counting.
- [ ] The digester, digestate and power surfaces show no raw tool name, JSON or domain id; the lot is named "Digestate".
- [ ] The spread quantity is bounded by the lot, unit-labelled in kg, defaulted, and the field is chosen from a picker.
- [ ] Build, spread and export dialogs show the deal (capital, N/P/K, handling cost, kWh × tariff, lien) before confirm is enabled.
- [ ] Each settlement ends in an in-dialog receipt with its journal line, and a second attempt is refused there.
- [ ] A test names the no-double-count behaviour: digestate reaches NAV once and a second annual settlement adds nothing.

## Core dependencies (out of scope)

- Biogas rate, digestate nutrient composition and handling cost, power tariff, lien rules, settlement timing and NAV valuation are engine-owned; the UI must present them faithfully.
- Herd head count and manure volumes come from the livestock system; field nutrient levels come from the soil system.
- The lender's pledge and release authority belongs to the credit/lender system; the UI only consumes its state.
- `applyDigestate` must accept a quantity and return P/K as well as N before the preview can be honest.
- A digestate NAV line and a power receivable must exist in the engine's net-worth calculation before the breakdown can show them.
