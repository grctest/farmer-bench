# Reputation-as-collateral farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/114-reputation-as-collateral-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Counterparty panel already reads per-counterparty standing with a band, warnings, linked history and quick actions, and the Market desk shows buyer bands, multipliers, fee bands and blacklist/default markers, but there is no standing ledger on the Finance desk, no posted-versus-your-terms preview, no professional fee quote that says whether a discount was applied, and no persistent default record with a recovery plan.

## What the prompt asks for

- See standing per counterparty - elevator, input supplier, vet, nutritionist, contractor and buyer - each with its own card, band, multiplier and history.
- Understand what moves it: settled contracts, clean deliveries, paid bills and kept promises, and defaults.
- Spend the trust: better elevator terms, lower professional fees, fewer buyer-standing blocks.
- Protect it: a suspended buyer refuses a sale and the alternative outlet is one click away.
- Remember it: a default persists across seasons and cannot be cleared by a caller or a wish.
- Reconcile it: standing effects appear in NAV, and the desk distinguishes engine value from plain arithmetic.
- Never hide a multiplier that is published but not applied to a particular fee, or that a default cannot be cleared by asking.
- Every refusal stays in the journal with a plain-language code and the next valid action.
- Accessibility: bands as words plus icons, money tabular with units, a signed percentage multiplier, a text terms preview, a dismissible default banner that returns at season start, and reduced motion for band changes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-counterparty standing with band and multiplier | partial | partial | partial | `counterparty-panel.tsx:167-198` renders a Standing `StatusCard` with `MetricGauge`; `counterparty-plan.ts:337-357` derives the band; the multiplier is not shown on the card, only in the sale wizard and buyer board |
| Standing sources and history timeline | partial | partial | no | `counterpartyHistory` filters linked or mentioning records, capped at 12 (`counterparty-plan.ts:287-305`) and shown as a Day/Event table (`counterparty-panel.tsx:227-270`); no delta column and no source counts |
| Elevator terms preview, posted vs yours | no | partial | no | The sale wizard lists counterparty badges only (`grain-sale-wizard.tsx:151-168`); `SaleableLots` says net/unit already includes standing (`market-depth.tsx:208-211`) but never itemizes it |
| Professional fee quote with applied/not offered | no | partial | no | Fee bands render in `BuyerBoard` (`market-depth.tsx:322-336`); `reputationServiceFeeMultiplier` exists (`reputation.ts:127`) but no vet or nutritionist hire surface shows a quote |
| Buyer status card with alternative outlet | partial | partial | no | `MarketingSignals` prints blacklisted buyers and default markers as strings (`market-depth.tsx:552-561`); `buyerStandingBlock` returns `BUYER_SUSPENDED` with an enabling tool (`buyer-standing.ts:163-174`) but no card names the reason or the co-op alternative |
| Default record with retirement plan | partial | partial | no | Defaults are one text line in the market signals; no season, amount, status, payment plan or season-start banner |
| Plan a recovery | no | no | no | `counterpartyPlan` emits lines and warnings only (`counterparty-plan.ts:375-470`); no verb lists the actions that would raise the band |
| Standing effects reconciled in NAV | no | no | no | `navBreakdown` lists engine buckets and a residual pass/fail (`finance-desk.tsx:773-806`, `finance-plan.ts:441-477`); counterparty reputation is explicitly not valued (`reputation.ts:1-8`), while above-neutral neighbour standing is priced (`community.ts:486-500`) and never attributed |
| Season reputation summary | no | no | no | The season recap is score and money only (`season-recap.tsx:86-152`) |
| Suggestion cards for standing | no | no | no | `buildSuggestions` reads fields, herds, alerts, storage, market events, workers and deadlines (`suggestions.ts:97-341`); standing is not a source |
| Journal/inbox results and refusals | partial | partial | partial | `OutcomeBanner` explains codes and offers the enabling tool (`outcome-banner.tsx:179-237`); `language.ts:3-38` has no `BUYER_SUSPENDED` or standing-specific copy |
| AI cockpit standing calls and multipliers | no | no | partial | `AIScreen.tsx` shows a log stream and timeline only; no multiplier or rejected-sale view |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- The counterparty board lives in the Neighbours desk (`neighbours-desk.tsx:295`), not the Finance desk the prompt names; `office-dialog.tsx:191-215` has no counterparty tab under Money.
- `counterpartyPlan` only lifts contract and payment fields (`counterparty-plan.ts:318-323`, `424-436`); there are no source rows like "3 settled contracts, 0 late payments", no multiplier chip, and no "applied / not offered" label.
- `BuyerBoard` is called without a lot (`market-desk.tsx:700-703`), so the net-by-buyer comparison in `market-depth.tsx:284-321` never renders in the Market desk at all.
- The grain sale wizard shows no posted basis or price beside the player's terms, no dollars-per-bushel delta and no one-line cause.
- No vet or nutritionist fee quote exists, so the engine's service-fee multiplier is invisible; the same is true of elevator terms.
- `CounterpartyStandingView` carries only id, score, band and price multiplier (`observation.ts:242-247`); there is no source list, default count, suspension cause or applied-to-fee state.
- `reputation` is deliberately skipped when entity records are collected (`records.ts:17-30`), so the only reputation data reaching the UI is the bounded `desks.community` slice (`observation.ts:640-646`, `protocol.ts:937-941`).
- No default card or recovery plan exists, and no season-start banner returns a prior default to view.
- No suggestion, objective or tutorial step mentions standing (`suggestions.ts`, `tutorial.ts:70-107`).
- The season recap has no standing page, and the history desk has no standing filter.

## Proposed UX

- **Standing ledger (Finance desk):** a compact card above the NAV breakdown - one row per counterparty with a band word and icon (Trusted, Good, Neutral, Watch, Blacklisted), the score, a signed multiplier chip labelled "engine value", the last cause, and a protective next action. A "Counterparties" button opens the full board; the board stays out of the default view.
- **Counterparty board:** cards grouped by role (Elevator, Input supplier, Vet, Nutritionist, Contractor, Buyer), each with its band, up to three source rows, the multiplier chip, and a footer of open items. Selecting a card opens a detail pane with Terms, Warnings and History.
- **Terms preview (sale wizard):** a two-column table - posted basis/price on the left, your terms on the right - with the delta in $/bu, a cause line ("delivery history and 0 defaults"), and an "engine quote" tag on your side. The estimate ticket follows the same line order.
- **Fee quote (vet or nutritionist hire):** base fee, your multiplier, final fee, and an explicit "standing discount applied" or "no standing discount at this provider" sentence with the counterparty named.
- **Buyer card:** open or suspended with the reason (band or persisted blacklist), the outstanding balance if any, and a primary "Try the co-op" alternative that opens the correct sale channel.
- **Default record:** a persistent card with the season it happened, the amount, the remaining plan and the actions that retire it; it is dismissible but returns at season start.
- **Recovery planner:** "What raises this band" lists the candidate actions (a clean delivery, a bill settled, a professional hired) with engine-derived or clearly estimated deltas, and a plan button that stages the first one.
- **Primary flow:** notice a band change or fee move on the ledger -> open the counterparty -> read the cause and the plan -> act -> watch the delta in the ticket and history -> see the season standing page at year end.
- **Empty state:** "No counterparties yet. Your first delivery at the elevator starts a standing history."

## Data and server needs

- Project the per-counterparty reputation graph into `TurnContext` (a typed `desks.standing` slice or counterparty records), including band, score, price multiplier, terms multiplier, service-fee multiplier, source rows and last event day; `reputationReport` already exists in the engine but is not on the wire.
- Add suspension cause, outstanding balance, alternative outlet id and default plan to the buyer/contract views; `buyerStandingBlock` and `getBuyerStanding` already resolve the cause (`buyer-standing.ts:104-190`).
- Pass a lot to `BuyerBoard` or add a `buyerComparison` projection so the posted-versus-yours net estimate is actually visible.
- Expose the professional fee quote (base, multiplier, final, applied flag) from the consultation engine for vet and nutritionist hire.
- Add the default record fields (season, amount, status, plan steps, retire actions) and a season-start banner flag.
- Add `BUYER_SUSPENDED` and related codes to `language.ts` copy, and a standing source to `suggestions.ts`.
- Keep redaction: bands, multipliers and suspension reasons must survive seed redaction.

## Accessibility

- Keyboard path: Office button -> Money or Neighbours tab -> counterparty row (`aria-pressed`) -> detail -> action dialog -> confirm; the Office dialog traps focus (`office-dialog.tsx:305`) and the action dialog traps focus too (`action-dialog.tsx:64`).
- Bands are always a word plus an icon, never colour alone; the multiplier is a signed percentage with a text explanation, not just "×0.98".
- Money is tabular and unit-bearing ($/bu, $); the terms preview is a real table with headers, and a text sentence repeats the delta.
- History and source rows are tables with captions; the standing gauge carries its value as text.
- Reduced motion: the band change appears as a static badge with an `aria-live="polite"` announcement; no count-up is required for the multiplier.
- 8th-grade copy; basis, multiplier, default and standing are glossary-linked on first use.

## Player mental model and learnability

- **Prerequisites:** trust is built from kept promises, a buyer can refuse to deal, and terms differ by counterparty.
- **Likely misconception:** reputation is one number that can be reset, or a discount applies everywhere. The board must show per-counterparty bands and a per-provider "applied / not offered" label.
- **First success:** a clean delivery at the elevator returns a better term, visible as a delta on the ticket and one new history row.
- **Teaching order:** read standing -> make a clean sale -> watch the term change -> meet a block -> use the alternative -> retire a default.
- **Safe practice:** practice mode; every sale previews terms before commitment; a suspended buyer never destroys the lot, and the alternative outlet is staged with the same lot.

## Usability risks

- **A discount is assumed everywhere** - prevention: every fee card states applied or not offered and names the counterparty; recovery: the card explains the provider's rule.
- **A buyer block is mistaken for a bug** - prevention: the buyer card names the buyer, the cause and the remedy; recovery: the alternative outlet button opens the working channel.
- **A default is forgotten between seasons** - prevention: the persistent default card returns at season start; recovery: the card shows the retirement plan and the first action.
- **The score is read as exact** - prevention: the band and the source rows lead, the score is secondary; recovery: the history timeline explains each move.
- **Trust risk - a UI number is assumed to be engine math** - prevention: every multiplier carries an "engine value" tag and the posted column is separate; recovery: the source list and the ticket line agree.

## Emotional experience and pacing

- **Before:** alertness - reputation is an asset that can be lost.
- **During:** quiet pride when a counterparty recognizes the farm, worry when a buyer is suspended.
- **After:** relief when terms improve; resolve when a default must be paid down.
- **Peak and ending:** the peak is an improved elevator term on a big load; the ending is the season standing page. Remove the feeling that standing is a hidden score - every move is explained.

## Juice and feedback moments

- **Term improves** (level 2): the terms preview delta line settles with its cause and the ticket follows; reduced motion: final line; sound: one soft coin, opt-in.
- **Buyer block clears** (level 2): the buyer card flips to open and the alternative banner retracts; reduced motion: static flip; sound: none.
- **Default retired** (level 3): the persistent card closes and the band steps up; reduced motion: static close; sound: a quiet, warm resolution, opt-in.
- **Band change on the ledger** (level 1): the chip crossfades to its new word and icon while a polite live region announces it; reduced motion: instant swap; sound: none.

## Open questions

- How much of the score formula should be visible before the board becomes a spreadsheet?
- Should a default be permanent or amortize over a fixed number of seasons, and does the answer change for a student versus a scored run?
- How do we teach reputation without turning the season into an accounting exercise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Standing is shown per counterparty with its band, sources and multiplier.
- [ ] The elevator terms preview shows posted versus your terms before the sale.
- [ ] Each professional fee says whether a standing discount was applied.
- [ ] A suspended buyer names the reason and the alternative outlet.
- [ ] A default persists across seasons and shows what retires it.
- [ ] Standing effects are reflected in NAV and the history explains each move.
- [ ] The season standing summary is readable without opening a raw record.

## Core dependencies (out of scope)

- Reputation scores, bands and counterparty multipliers are engine models (`reputation.ts:99-127`); the UI displays them.
- Buyer-standing blocks, regulator compliance factors and default memory are engine rules (`buyer-standing.ts:104-190`).
- Elevator terms, professional fees and NAV treatment are engine/catalog settlement.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - The counterparty board lives in the Neighbours desk (`neighbours-desk.tsx:295`), not the Finance desk the prompt names; `office-dialog.tsx:191-215` has no counterparty tab under Money.
  - `counterpartyPlan` only lifts contract and payment fields (`counterparty-plan.ts:318-323`, `424-436`); there are no source rows like "3 settled contracts, 0 late payments", no multiplier chip, and no "applied / not offered" label.
  - `BuyerBoard` is called without a lot (`market-desk.tsx:700-703`), so the net-by-buyer comparison in `market-depth.tsx:284-321` never renders in the Market desk at all.
  - The grain sale wizard shows no posted basis or price beside the player's terms, no dollars-per-bushel delta and no one-line cause.
  - No vet or nutritionist fee quote exists, so the engine's service-fee multiplier is invisible; the same is true of elevator terms.
  - `CounterpartyStandingView` carries only id, score, band and price multiplier (`observation.ts:242-247`); there is no source list, default count, suspension cause or applied-to-fee state.
  - `reputation` is deliberately skipped when entity records are collected (`records.ts:17-30`), so the only reputation data reaching the UI is the bounded `desks.community` slice (`observation.ts:640-646`, `protocol.ts:937-941`).
  - No default card or recovery plan exists, and no season-start banner returns a prior default to view.
  - No suggestion, objective or tutorial step mentions standing (`suggestions.ts`, `tutorial.ts:70-107`).
  - The season recap has no standing page, and the history desk has no standing filter.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
