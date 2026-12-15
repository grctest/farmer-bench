# Reputation as collateral - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/114-reputation-as-collateral-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a counterparty directory with bands, a buyer-suspension label and a standing multiplier on the sale estimate already exist, but they are split across the Neighbours desk, the Market desk and the grain wizard with no Finance-desk standing strip, no posted-versus-your-terms preview, no professional fee quote that states whether a discount applied, no persistent default record and no recovery planner.

## What the prompt asks for

- One counterparty card per relationship (elevator, input supplier, vet, nutritionist, contractor, buyer) with a band, a source summary and a multiplier chip.
- An elevator terms preview putting posted basis/price beside the farm's terms with the delta in $/bu and a one-line cause.
- A professional fee quote separating base fee, standing multiplier and final fee, with an explicit applied / not-offered line.
- A buyer card showing open or suspended, the reason, any outstanding balance and a linked alternative outlet.
- A persistent default record with the season, amount and the payment plan that retires it, plus a season-start banner.
- A dated standing history where each row is one cause with a signed delta and a resulting band.
- Standing effects reconciled into NAV, with engine values visibly separated from plain arithmetic.
- A recovery planner per card listing the actions that would raise the band.
- Surfaces on the Finance desk, with suggestion cards, journal lines and inbox results; Manual reads and AI-cockpit standing calls briefly.
- Bands as words plus icons, tabular money with units, a text two-column terms preview, reduced-motion band changes and a dismissible default banner.
- An empty state that starts the standing story from the first delivery.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-counterparty directory with band | yes | yes | partial | `counterparty-panel.tsx:98` row (id, role, score, risk badge), detail at `:183`; rows built in `counterparty-plan.ts:250` |
| Standing band vocabulary | partial | partial | partial | `bandFor` returns ally/friendly/neutral/strained/hostile (`counterparty-plan.ts:460`); no Trusted/Watch/Suspended words outside the buyer label |
| Standing multiplier on a sale | partial | partial | partial | `Buyer standing` receipt row (`sale-estimate.ts:56`) and ladder (`:121`); `grain-sale-wizard.tsx:264` shows counterparty badges only |
| Posted versus your elevator terms | no | no | no | Elevator block shows queue days, booked units, handling, freight and queue cost only (`market-depth.tsx:398`); `ElevatorView` carries no basis (`src/_elysia/app/src/protocol.ts:1188`) |
| Professional fee quote with applied/not-offered | no | no | no | No card or wizard renders the vet/nutritionist multiplier; only the raw consult tool result could carry it |
| Buyer status with reason and alternative | partial | partial | partial | `buyerSuspension` names listed/score band (`buyer-card.tsx:24`); `BuyerCard` (`:119`) links no alternative outlet |
| Persistent default record + season banner | no | no | no | Defaults surface only as a count if a raw field carries one (`counterparty-plan.ts:556`); no banner, no retire plan |
| Dated history with cause and delta | partial | partial | partial | `counterpartyCauses` (`counterparty-plan.ts:364`) emits complaint/donation deltas; reputation rows carry no delta; history is a 12-row mention list (`:322`) |
| Standing reconciled into NAV | no | no | no | No standing attribution exists in the NAV buckets |
| Recovery planner | no | no | no | Warnings only (`counterparty-plan.ts:584`); no Plan verb on the card |
| Empty state that teaches | partial | n/a | n/a | `counterparty-panel.tsx:426` says "No counterparties match this search"; no first-delivery copy |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The board is not on the Finance desk: `CounterpartyPanel` mounts on the Neighbours desk (`neighbours-desk.tsx:303`) and in the office dialog (`office-dialog.tsx:234`); Finance only shows a one-line standing KPI (`office-dialog.tsx:345`).
- No terms preview anywhere: the sale wizard's preview is the lot estimate plus the sale gate (`grain-sale-wizard.tsx:119`), and the elevator block has no posted basis column (`market-depth.tsx:398`).
- The professional fee multiplier is engine-only; no surface states "applied" or "not offered", so the vet discount is invisible.
- Default memory has no UI: the panel shows a `Defaults` count only when a raw field happens to carry it (`counterparty-plan.ts:556`), and nothing says what retires it.
- History is not a ledger: causes are capped at 12 (`counterparty-plan.ts:350`), reputation rows lack signed deltas, and the mention list is capped at 12 (`:322`).
- The buyer card sits two clicks from a sale with no outlet link; the remedy exists only in the sale-gate banner (`sale-gate-banner.tsx:56`).
- No Plan verb, so a low band has no listed remedy beyond the warning sentence (`counterparty-plan.ts:584`).
- No standing-specific suggestion card (`suggestions.ts:100` covers harvest, plant, herd, weather, storage only), inbox grouping or journal cause tag.
- Neither "counterparty" nor "standing" is in the glossary (130 entries), so the band words are unexplained at first use.

## Proposed UX

- Add a **Standing strip** at the top of the Finance desk: average standing, weakest counterparty, next multiplier change and one context sentence ("Elevator terms improve at 70"). The full directory stays on Neighbours.
- Turn each row into a **relationship card**: name, role icon, band word plus glyph, score as a secondary number, multiplier chip, and a source line ("3 settled contracts · 0 late payments"). It expands into what moves it, what it unlocks and what protects it.
- Put the **terms preview** in the grain sale wizard as a two-column text table: posted basis and price left, your basis and price right, the signed $/bu delta, and one cause sentence. A bar is optional supplement only.
- Make the **fee quote** a reusable line group in vet and nutritionist forms: base fee, standing multiplier, final fee, then an explicit applied / not-offered line sourced from the engine.
- Make the buyer card a **sale-readiness card**: open/suspended badge, authority, outstanding receivable, an alternative-outlet button and the exact remedy.
- Give defaults a **persistent record card** (season, amount, seasons remaining, payment plan) plus a dismissible season-start banner; never offer a "clear" verb the engine cannot honour.
- Add a **standing ledger** under the cards: one dated row per event with cause, signed delta and resulting band, filterable by sales, payments, complaints, donations and defaults.
- Add a **Plan** action per card: a calm checklist of levers the engine models, each linking to its action, with an expected band move only where the engine publishes one.
- Label each figure **engine value** or **plain arithmetic**; if NAV carries no standing line, say so on the desk instead of inventing one.
- Empty state: "No counterparties yet. Your first delivery at the elevator starts a standing history." with Shop and first-sale links.
- Progressive disclosure: strip and cards always; terms preview inside the wizard; history and defaults one layer down; raw tool forms stay in Manual.

## Data and server needs

- Project a typed standing slice into `TurnContext` from the persisted reputation graph: id, role, score, band, price and terms multipliers, blacklist cause, defaults and last cause.
- Extend the `community` slice with a per-event cause stream carrying signed deltas; today only complaints and donations are emitted (`counterparty-plan.ts:364`).
- Publish elevator terms for the preview - posted basis, farm basis and the multiplier that explains the gap - instead of leaving basis as a free-text record field.
- Publish professional fee quotes (base, multiplier, final, applied boolean) in the vet and nutritionist tool results so the form can render the line honestly.
- Add the default record (season, amountCents, seasonsRemaining, retiringPlan) to the finance or community projection.
- Link buyer suspension to an outlet id so the alternative button is data-driven rather than a hard-coded market tab.
- Keep `redactSeeds` in force: standing and multipliers are player-facing and survive redaction; draw seeds must not leak.

## Accessibility

- Keyboard path: Finance desk → Standing strip → relationship card → terms/fee quote → action dialog → confirm, with focus restored to the card; the existing dialog trap (`action-dialog.tsx:217`) is reusable.
- Bands always carry a word and a glyph; colour is never the only encoding.
- Money uses tabular figures with explicit units ($, $/bu, signed %); multipliers get a text equivalent ("×1.04, a 4% improvement").
- The terms preview is a real table with headers and a caption, readable as text; no chart is needed to understand the delta.
- Reduced motion removes the band-change animation and announces the new band in text; the default banner has no animation at all.
- At 360 px the cards stack one per column and the posted-versus-your-terms table wraps to labelled rows rather than scrolling sideways; every action is a 44 px target and the board is axe-clean (no serious/critical violations), with each card's accessible name reading the counterparty and band exactly as shown.

## Player mental model and learnability

- **Prerequisites:** trust is built from kept promises, counterparties can refuse, and a discount is not universal.
- **Likely misconception:** reputation is one resettable number and one discount applies everywhere; the board must show per-counterparty bands and a per-provider applied/not-offered label.
- **First success:** a clean elevator delivery shows a better term on the next sale estimate.
- **Teaching order:** read standing → make one good sale → watch the term move → meet a block → clear or route around it.
- **Safe practice:** practice mode; terms are previewed before every sale; a block never destroys the lot.

## Usability risks

- **A discount is assumed everywhere** - prevention: every fee card states applied or not offered; recovery: the card explains which counterparty owns the fee.
- **A suspended buyer is mistaken for a bug** - prevention: the card names the authority and the remedy; recovery: the alternative outlet button.
- **A default is forgotten between seasons** - prevention: the season-start banner and the persistent record; recovery: the payment plan on the record card.
- **Trust risk: the score is read as exact engine math** - prevention: band primary, score secondary, source rows visible; recovery: the history timeline.

## Emotional experience and pacing

- **Before:** alertness - reputation is an asset that can be lost quietly.
- **During:** small pride when a counterparty recognizes good work; worry when a buyer is suspended.
- **After:** relief when terms improve; resolve when a default must be paid down.
- **Peak and ending:** the peak is an improved elevator term on a big load; the ending is the season standing page. Remove the feeling that standing is a hidden score by explaining every move.

## Juice and feedback moments

- **Term improves** (level 2): the terms delta line settles with its cause, then the ticket follows; reduced motion: final line; sound: one soft coin, opt-in.
- **Buyer block clears** (level 2): the card flips to open and the alternative banner folds away; reduced motion: static flip; sound: none.
- **Default retired** (level 3, milestone): the persistent card closes and the band steps up once; reduced motion: static close; sound: a quiet warm resolution, opt-in.
- Decision surfaces (terms preview, fee quote, settlement confirm) stay at level 1: no count-up on a number the player is deciding against.

## Open questions

- How much of the score formula should be visible before the board becomes a spreadsheet?
- Should a default be permanent or amortize over a fixed number of seasons, and does that change what the banner says?
- Does showing the standing multiplier on the sale estimate teach trust better than a band-only card?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Standing is shown per counterparty with its band and sources.
- [ ] The elevator terms preview shows posted versus your terms before the sale.
- [ ] Each professional fee says whether a standing discount was applied.
- [ ] A suspended buyer names the reason and the alternative outlet.
- [ ] A default persists across seasons and shows what retires it.
- [ ] Standing effects are reflected in NAV, or the desk states that NAV does not carry them.
- [ ] The history explains each move with a cause and a signed delta.
- [ ] No raw tool name, JSON or counterparty id appears on the board, preview or fee quote; ids live only in a disclosure that disambiguates two counterparties.
- [ ] Every counterparty field is a picker and every money or multiplier value is bounded, unit-labelled and tabular; an unpublished multiplier reads "not published", never blank or zero.
- [ ] A test names the behaviour: posted-versus-your-terms rendering, the applied/not-offered fee label, and the suspended-buyer remedy link.

## Core dependencies (out of scope)

- Reputation scores, bands and counterparty multipliers are engine models; the UI displays them.
- Buyer-standing blocks, regulator compliance factors and default memory are engine rules.
- Elevator terms, professional fees and NAV treatment are engine/catalog settlement.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
