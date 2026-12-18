# Reputation-as-collateral farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/114-reputation-as-collateral-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current dashboard has a real per-counterparty standing panel with band, score, multiplier, cause history and published/unpublished honesty (`src/_astro/src/components/game/counterparty-panel.tsx:91-226`), and a buyer card that distinguishes "suspended · listed" from "suspended · score band" while naming exactly which records the engine does not keep (`src/_astro/src/components/game/buyer-card.tsx:25-32`, `:105-117`). The wire contract already publishes score, band, price and terms multipliers, reputation-only score and blacklist cause (`src/_elysia/app/src/protocol.ts:1243-1259`). What is absent is the *spend* side: no posted-versus-your-terms table in the sale wizard, no per-provider "standing discount applied / not offered" fee quote, no persistent default record with season memory, no standing-delta receipt after a sale/payment, and raw counterparty ids are shown as the primary card label.

## What the prompt asks for

- See standing per counterparty: elevator, supplier, vet, nutritionist, contractor and buyer, each with a card, band and history.
- Understand what moves it: settled contracts, clean deliveries, paid bills and defaults.
- Spend the trust: better elevator terms, lower professional fees, fewer buyer-standing blocks.
- Protect it: a suspended buyer refuses a sale and the alternative is one click away.
- Remember it: a default persists across seasons and cannot be cleared by asking.
- Reconcile it: standing effects appear in NAV, with engine value distinguished from plain arithmetic.
- A Standing ledger and counterparty cards on Finance, a terms preview in the sale wizard, a fee quote when hiring, a buyer-status card on Market, and suggestion/journal results.
- A two-column posted-versus-your-terms preview with dollars-per-bushel delta and cause, visible before the confirm button.
- A fee quote with base fee, multiplier and final fee saying "standing discount applied" or "not offered at this provider".
- An in-dialog receipt after sale, payment or fee settlement with the standing delta, the cause, the cash line and the new band.
- Bands as words plus icons, tabular money with signed-percent multipliers, a text terms table, keyboard path with Escape/focus return, 360 px one-column layout and axe-clean.
- A disabled "Sell at this buyer" that carries the band threshold and its remedy on its face.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic records, chips or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-counterparty cards with band and score | partial | partial | no | Counterparty panel renders band, score /100 and role (`src/_astro/src/components/game/counterparty-panel.tsx:139-226`) |
| Toned band thresholds | yes | no | no | `standingTone`: <35 danger, <65 warning, otherwise success (`src/_astro/src/components/game/counterparty-panel.tsx:91-97`) |
| Standing causes and history | partial | no | no | Complaint/donation/reputation cause labels and +delta standing rows (`src/_astro/src/components/game/counterparty-panel.tsx:133-137`, `:152-226`) |
| Honest history limits | yes | no | no | "The engine keeps only the latest reputation reason, so older events cannot be..." (`src/_astro/src/components/game/counterparty-panel.tsx:226-227`) |
| Buyer suspension with authority | partial | no | no | "suspended · listed" vs "suspended · score band" (`src/_astro/src/components/game/buyer-card.tsx:25-32`) |
| Unpublished fields named | yes | no | no | "Not published" delivery standing, payment terms, penalty; `BUYER_UNPUBLISHED` list (`src/_astro/src/components/game/buyer-card.tsx:39-117`) |
| Sale gate with remedy | yes | partial | no | `SaleGateBanner` names the first block and opens the remedy action (`src/_astro/src/components/game/sale-gate-banner.tsx:66-137`) |
| Terms preview: posted vs your terms | no | partial | no | Grain sale wizard previews quality and price but says "Estimate only: final grade, dockage and fees settle..." (`src/_astro/src/components/game/grain-sale-wizard.tsx:123-161`) |
| Fee quote with applied/not-offered label | no | no | no | `feeBands` are published (`src/_elysia/app/src/protocol.ts:1261-1270`) but no per-provider applied label exists |
| Default record with season memory | no | no | no | `defaultMarkers` / `blacklistedBuyers` exist (`src/_elysia/app/src/protocol.ts:1340-1348`) but no dated persistent default card or payment plan |
| Buyer standing multiplier shown | partial | partial | no | `×` multiplier on buyer and market cards (`src/_astro/src/components/game/buyer-card.tsx:66-77`, `src/_astro/src/components/game/market-depth.tsx:455`, `:1098`) |
| Standing-adjusted quote cause | partial | no | no | "standing adjusts the quote" reason exists (`src/_astro/src/game/lot-quality.ts:353-358`) |
| In-dialog receipt with standing delta | no | no | no | Generic tool receipt only (`src/_astro/src/components/game/action-dialog.tsx:984-1082`) |
| Collateral / lien reconciliation | partial | no | no | Collateral table with lien ÷ value ratio (`src/_astro/src/components/game/integrity-desk.tsx:1448-1506`, `src/_astro/src/game/finance-plan.ts:32-64`) |
| Empty state | partial | no | no | "Select a counterparty to see standing, warnings and history." (`src/_astro/src/components/game/counterparty-panel.tsx:452`) |

## Gaps

- The primary label on a counterparty row and buyer card is `row.id` / `buyer.counterpartyId` in `font-mono` (`src/_astro/src/components/game/counterparty-panel.tsx:116`, `:175-177`; `src/_astro/src/components/game/buyer-card.tsx:136`), violating the "no raw ids on player surfaces" criterion.
- No posted-versus-your-terms two-column table: the sale wizard's preview is a quality/price estimate (`src/_astro/src/components/game/grain-sale-wizard.tsx:123-161`) and explicitly defers grade, dockage and fees to settlement (`:161`).
- No fee card states "standing discount applied" or "not offered at this provider"; `FeeBandView` (`src/_elysia/app/src/protocol.ts:1261-1265`) is a catalog band, not an applied verdict.
- No default record with season, amount, remaining seasons and a payment plan; only opaque `defaultMarkers` and `blacklistedBuyers` fields (`src/_elysia/app/src/protocol.ts:1340-1348`).
- No standing delta on a receipt: `ReceiptStage` shows settlement lines and a seal but no band transition (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`).
- Buyer suspension is described but the alternative outlet is not linked from the buyer card; the remedy path depends on a generic `enablingTool` (`src/_astro/src/components/game/sale-gate-banner.tsx:59-65`).
- No signed-percent multiplier label on the board: multipliers render as `×1.02` (`src/_astro/src/components/game/buyer-card.tsx:17-19`), not as a signed percentage with source.
- No season-window selector; the prompt requires choosing which seasons the history shows, and the current history is a flat record list (`src/_astro/src/components/game/counterparty-panel.tsx:152-226`).
- A disabled "Sell at this buyer" with a visible threshold is not implemented; availability comes from the generic action reason (`src/_astro/src/components/game/action-dialog.tsx:370`).

## Proposed UX

- Keep the **Finance desk** and **Counterparty panel** as the hub. Replace the id-primary row label with a human counterparty name plus a disambiguating id in a hover title only, and add type icons for elevator, supplier, vet, nutritionist, contractor and buyer. Reuse `StatusCard`, `MetricGauge` and `LineTable` from `game-ui.tsx`; keep the existing cause labels and the honest "latest reputation reason only" note.
- **Terms preview** inside the grain sale wizard: a two-column table (posted basis/price left, your terms right), a signed $/bu delta and a one-line cause from the standing row, plus cash before → after above Confirm. Mark engine values as engine values and mark arithmetic as arithmetic.
- **Fee quote card** wherever a vet/nutritionist is hired: base fee, multiplier, final fee and one of "standing discount applied" or "no standing discount at this provider". Never show a dead button when the provider offers no discount.
- **Buyer card** on the Market desk: open/suspended, authority cause, outstanding receivable from `receivablesByBuyer` (`src/_astro/src/components/game/buyer-card.tsx:94-103`) and a linked alternative outlet. Disable "Sell at this buyer" on its face with the band threshold and what would raise it.
- **Default record** in Records: season, amount, remaining seasons, payment plan and a payment action that posts cash once. A dismissible season-start banner returns next season.
- **History timeline** with a season-window picker defaulted to this season, and a default record reachable independently of the filter.
- **Receipt stage**: extend `ReceiptStage` (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`) with posted vs your terms, standing delta + cause, cash line and new band, plus a "Do another" path. Use `SaleGateBanner` for blocks and link the remedy.
- **Suggestions**: "Your elevator standing qualifies for a better basis" via the suggestions panel; journal/inbox record every standing-moving line.
- No new desk is required; the Counterparty panel, sale wizard, Market desk, Records and the shared dialog cover the whole loop.

## Data and server needs

- Publish per-counterparty: human label, kind/role, band word, score, price and terms multipliers, reputation-only score, delivery standing, source rows and the seasons they cover. Keep the existing "not published" behaviour for fields the engine does not persist.
- Publish a per-sale terms object: posted basis/price, player price/terms, signed delta and cause, with an explicit `settlementInput` flag so estimates are not dressed as settled.
- Publish a per-provider fee verdict: `applied` / `not-offered` / `not-published`, with the multiplier that produced the final fee.
- Publish default records with season, amount, remaining seasons, payment plan and discharge status; keep hidden scoring out of the wire.
- Publish the standing delta and new band on the turn result so the receipt can render it without recomputation.
- Redaction: expose only published bands and cause summaries; internal counterparty ids stay out of labels. NAV effects stay engine-owned and are labelled as such.

## Accessibility

- Bands are words plus icons ("Trusted", "Watch", "Suspended"), never colour alone; `standingTone` colour is a supplement (`src/_astro/src/components/game/counterparty-panel.tsx:91-97`).
- Money is tabular with $/$·bu units and multipliers signed with a percent sign; the terms preview reads as a labelled table in text.
- Keyboard path: Finance desk → Counterparties → card → terms preview or fee quote → confirm, with Escape closing and focus returning (`src/_astro/src/components/game/action-dialog.tsx:264`, `:313-315`).
- Reduced motion removes the band-change animation; the new band is announced in text (`src/_astro/src/styles/global.css:216-217`).
- At 360 px the board stacks one card per column and the posted-versus-your-terms table wraps to labelled rows; every action is a 44 px target.
- Axe: each card's accessible name reads the counterparty and band exactly as shown, with no raw id in the name.

## Player mental model and learnability

- **Prerequisites:** the student knows trust is built from kept promises and that a buyer can say no.
- **Likely misconception:** that reputation is one number you can reset, or that a discount applies everywhere. The board must show per-counterparty bands and a per-provider applied/not-offered label.
- **First success:** seeing a better elevator term because of a clean delivery.
- **Teaching order:** view standing → make a good sale → watch the term change → hit a block → recover a default.
- **Safe practice:** practice mode; terms are previewed before every sale and a block never destroys the lot.

## Usability risks

- **A discount is assumed everywhere** - prevention: each fee card states applied or not offered; recovery: the card explains the counterparty.
- **A buyer block is mistaken for a bug** - prevention: it names the buyer, authority and remedy; recovery: the alternative-outlet link (`src/_astro/src/components/game/buyer-card.tsx:25-32`).
- **A default is forgotten between seasons** - prevention: a persistent season-start banner; recovery: the payment plan on the default record.
- **The score is read as exact** - prevention: show the band and source rows; recovery: the history timeline.
- **Trust risk - a UI multiplier is assumed to be engine math** - prevention: label each multiplier as engine value and show the source list; recovery: the receipt repeats it (`src/_astro/src/components/game/buyer-card.tsx:66-77`).
- **"Sell at this buyer" is disabled with no visible reason** - prevention: the greyed control carries the band threshold and remedy on its face; recovery: the buyer card links the payment or alternative outlet.
- **A season default hides an old default** - prevention: the history window names its seasons and offers older ones; recovery: the default record is always reachable from the ledger.

## Emotional experience and pacing

- **Before:** alertness - reputation is an asset that can be lost.
- **During:** the small pride of being recognized, or the worry of a suspended buyer.
- **After:** relief when terms improve; resolve when a default must be paid down.
- **Peak and ending:** the peak is an improved elevator term on a big load; the ending is the season standing page. Remove the feeling that standing is a hidden score - every move is explained.

## Juice and feedback moments

- **Term improves** (level 2): the terms preview's delta line settles with its cause and the ticket follows; reduced motion: final line; sound: one soft coin, opt-in.
- **Buyer block clears** (level 2): the buyer card flips to open and the alternative banner disappears; reduced motion: static flip; sound: none.
- **Default retired** (level 3): the persistent card closes and the band steps up; reduced motion: static close; sound: a quiet warm resolution, opt-in.
- Decision surfaces stay at level 1; no motion plays behind the terms table or fee quote.

## Open questions

- How visible should the score formula be before it becomes a spreadsheet?
- Should a default be permanent or amortize over a fixed number of seasons?
- How do we teach reputation without turning the season into an accounting exercise?
- Can the raw counterparty id be removed from the primary card label without losing disambiguation between two buyers with the same human name?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Standing is shown per counterparty with its band and sources.
- [ ] The elevator terms preview shows posted versus your terms before the sale.
- [ ] Each professional fee says whether a standing discount was applied.
- [ ] A suspended buyer names the reason and the alternative outlet.
- [ ] A default persists across seasons and shows what retires it.
- [ ] Standing effects are reflected in NAV and the history explains each move.
- [ ] No raw tool name, JSON or counterparty id is prominent on the board; ids appear only in a disambiguating hover title.
- [ ] Every money and multiplier value is bounded, unit-labelled ($, $/bu, signed %) and tabular; an unpublished multiplier says "not published", never zero.
- [ ] Current state (band, source summary) sits next to the choice and the full deal is visible before commitment.
- [ ] Sale, payment and fee dialogs end in an in-dialog receipt with the standing delta and new band; the board is axe-clean at 360 px.
- [ ] A test names posted-versus-your-terms rendering, the applied/not-offered fee label and the suspended-buyer remedy link.

## Core dependencies (out of scope)

- Reputation scores, bands and counterparty multipliers are engine models; the UI displays them.
- Buyer-standing blocks, regulator compliance factors and default memory are engine rules.
- Elevator terms, professional fees and NAV treatment are engine/catalog settlement.
- Per-provider discount availability and default amortization are engine/catalog truth.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
