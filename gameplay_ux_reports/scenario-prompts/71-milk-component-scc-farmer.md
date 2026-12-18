# Milk-component and SCC - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/71-milk-component-scc-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the strongest of this batch for read-side honesty. The Dairy desk publishes a milk-room card per herd with bulk-tank band, engine tank marks, dump share, lactation day, SCC, fat, protein, last test, milk hold and an ordered `milkSaleGate` (`src/_astro/src/components/game/dairy-desk.tsx:89-171`, `src/_astro/src/game/dairy-plan.ts:402-520`). Missing values are omitted, never zero (`dairy-plan.ts:108-159`, `:434-441`), and the component-price absence is stated explicitly (`dairy-desk.tsx:262-263`). The cold-chain band is deliberately labelled as teaching-only and the engine remains authority for dump share (`dairy-plan.ts:5-30`). What is missing: no itemized settlement ticket with component/SCC adjustment lines, no collect-kg bounded field, no lot picker, no labelled "estimate vs settled" on a sale, no mastitis-treatment flow on the desk, and no dry-off economics preview. Cool/service/treat verbs exist (`action-catalog.ts:544-590`), but the sale path itself is generic `sell_product`.

## What the prompt asks for

- **Tank at a glance:** lactation stage, components, SCC, temperature, cooler state, withdrawals and next action.
- **Run lactation well:** daily milk, frequency, 305-day curve, dry-off timing and economics, parlour/robot prerequisite.
- **Understand components:** fat and protein, Class III bases, premiums and penalties, grade thresholds to lot value and cash.
- **Hold SCC inside the premium gate:** schedule and run SCC diagnostic, consume the result, treat mastitis, know discount/rejection thresholds.
- **Protect the cold chain:** cool, service, watch warming, dump shares and notices, recover before a Night emergency.
- **Sell honestly:** collect milk in kg, mint a raw lot, sell only when withdrawal/SCC/temperature gates pass, same thresholds at every outlet.
- **Compare strategies:** premium, high-SCC, warm-tank, withdrawn and missed-milking farms by dumped units, price, inventory, cash and NAV.
- **Itemized ticket:** litres, grade, base price, component adjustment, SCC adjustment, temperature check, fees and net, each estimate or settled.
- **Bounded collect:** 1 to milking yield kg, default yield, with tank space remaining beside it.
- **Trust:** if the engine cannot expose a live tank temperature at sale (MC-01), the ticket says "checked at tank maximum", not a live reading.
- **Receipt:** sale stays on a ticket with net and discount cause until the player dismisses it.
- **Accessibility:** keyboard, no colour-only status, units kg/L/C/%/days/cents, 360 px stacked ticket, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tank strip: temperature, band, marks, SCC, components | yes | partial | partial | `dairy-desk.tsx:89-171` `HerdMilkRoom`; `dairy-plan.ts:25-80` bands/marks |
| Ordered milk sale gate (standstill, quarantine, withdrawal, hold, cold chain, buyer test) | yes | partial | partial | `milkSaleGate` (`dairy-plan.ts:402-520`) rendered at `dairy-desk.tsx:149-152` |
| SCC readout with source and last test | yes | partial | partial | `dairy-desk.tsx:210-238`; `dairy-plan.ts:270-275` from parlour crew |
| Fat/protein with honest absence | yes | partial | no | `dairy-desk.tsx:226-263`; `dairy-plan.ts:277-293` omits absent fields |
| Cool / service cooler / treat mastitis verbs | yes | yes | no | `action-catalog.ts:544-590` (bind, cool, service, treat, status) |
| SCC diagnostic and milk test | yes | yes | no | `action-catalog.ts:524-529` (`run_herd_diagnostic`), `:922-929` (`milk_test`) |
| Dry-off verb | yes | yes | no | `action-catalog.ts:1005-1014` (`action: 'dry_off'`) |
| Bounded collect kg with yield default and tank space | no | partial | no | Generic `collect` at `action-catalog.ts:422-426`; no kg field hint like `action-fields.ts:846-856` |
| Lot picker for raw milk lots | no | partial | no | `herdId` alias only (`entity-options.ts:159-169`); no milk-lot alias |
| Itemized sale ticket with estimate/settled lines | no | partial | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) shows tool receipt, not component/SCC lines |
| Same gates at every outlet | partial | partial | no | `milkSaleGate` is one gate for the desk; no outlet comparison |
| MC-01 temperature-at-sale disclosure | partial | partial | no | `buyer-test` row says residue screens run at settlement (`dairy-plan.ts:508-514`); no explicit "tank maximum" label |
| Season strategy comparison | no | no | no | `season-recap.ts:210-213` has NAV/herd value only |
| In-dialog receipt after sale | yes | yes | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) |
| Keyboard/360 px dialog foundation | yes | yes | partial | Focus trap `action-dialog.tsx:166`, bottom sheet `:307-316` |

## Gaps

- **No itemized settlement ticket.** The receipt (`action-dialog.tsx:1043-1112`) lists tool calls and cash via `ToolReceipt`, not litres -> grade -> base price -> component adjustment -> SCC adjustment -> fees -> net with each line marked estimate or settled.
- **No bounded collect field.** `collect` is a generic `manage_livestock` verb (`action-catalog.ts:422-426`) with no kg hint; the "1 to yield, default yield, tank space remaining beside it" criterion is unmet.
- **No lot picker.** `entity-options.ts:159-169` has no `lotId`/milk-lot alias, so a player cannot choose a minted raw milk lot from a labelled list.
- **Component price is explicitly not published in this view.** `dairy-desk.tsx:262-263` says the component price is settled at the outlet and not published here - honest, but it means the premium/penalty story cannot be taught on the desk.
- **Cold-chain bands are display-only.** `dairy-plan.ts:5-14` warns they are wider than engine limits; the desk shows band and dump share but no "what cooling costs" preview beside the two paid actions (`action-catalog.ts:556-570` has the verbs, no price line on the card).
- **No mastitis treatment flow on the desk.** `dairy-treat-mastitis` exists (`action-catalog.ts:576-580`) but the health board is not linked from the SCC card, and no withdrawal release path is shown there.
- **Dry-off economics not previewed.** The verb's description promises "milk forgone against feed saved" (`action-catalog.ts:1008-1009`) but no desk surface shows those numbers before confirm.
- **MC-01 not fully disclosed.** The gate marks the buyer residue test as settled at settlement (`dairy-plan.ts:508-514`), but no ticket line says temperature was checked at tank maximum rather than live.
- **No season comparison.** `season-recap.ts:210-213` reports NAV and herd value, not dumped units, realized price, inventory or strategy buckets.

## Proposed UX

Reuse the Dairy desk (`office-dialog.tsx:271`), the `milkSaleGate` view (`dairy-plan.ts:402-520`), the action dialog/receipt (`action-dialog.tsx:1043-1112`) and the entity alias layer (`entity-options.ts:159-169`); add no new desk.

- **Tank strip** (already present at `dairy-desk.tsx:89-171`): keep litres, temperature with safe band and engine marks (`dairy-plan.ts:47-80`), SCC badge, fat/protein, days to dry-off, withdrawal chip and cooler icon. Add the next enabling verb as one primary button.
- **Lactation card:** days in milk, curve position, milking frequency, dry-off suggestion with the money it saves/costs; link to `dairy-dry-off` (`action-catalog.ts:1005-1014`) with a preview of milk forgone vs feed saved.
- **Components card:** fat/protein with their bases and the resulting premium/penalty, grade threshold line; where the engine does not publish a base, show "not published" as `dairy-desk.tsx:262-263` already does.
- **SCC card:** last result with date and skill, a history sparkline with a text summary, threshold bands and the next diagnostic due; link to `herd-diagnostic` and `milk-test` (`action-catalog.ts:524-529`, `:922-929`).
- **Cold-chain card:** temperature over last ticks, projected dump share (`dairy-plan.ts:69-80`), and the two paid actions with cost; reduced motion removes gauge animation but keeps the text.
- **Collect sheet:** bounded whole-kg field (1 to the milking yield, default yield), unit "kg", tank space remaining and cost beside it; a focused field like the pattern in `action-dialog.tsx:282-285`.
- **Sale ticket:** lot picker (minted raw milk lots with litres, grade, age), outlet list showing the same gates and price basis, and an itemized review where each line is marked estimate or settled. For MC-01, add the line "temperature gate checked at tank maximum" rather than implying a live reading.
- **In-dialog receipt:** seal, litres, grade, each adjustment, fees, net, cash line and the discount cause written out; dismissed by the player.
- **Season summary:** buckets for premium, high-SCC, warm-tank, withdrawn and missed-milking farms by dumped units, realized price, inventory, cash and NAV; keep the existing NAV/herd-value rows (`season-recap.ts:210-213`).
- **Empty state:** "No milk in the tank. Milk your herd during the milking window to fill it."

## Data and server needs

- Publish a settlement-estimate object for a milk lot: litres, expected grade, base price, component adjustment, SCC adjustment, temperature check, fees, net, each with `estimate` or `settled`. `settlementEstimate` exists in `market-desk.tsx:246-264` for grain and can be mirrored.
- Publish minted raw milk lots with litres, grade, age and unit so a `lotId` alias can be added in `entity-options.ts:159-169`.
- Publish component bases and thresholds, or explicitly omit them; the desk already handles absence honestly (`dairy-desk.tsx:262-263`).
- Publish the last SCC result with date/skill, a short history for the sparkline, and the premium/rejection thresholds; keep `scc: null` as unmeasured (`dairy-plan.ts:271-275`).
- Publish the projected dump share and the cost/effect of cool vs service actions (`dairy-plan.ts:69-80`, `action-catalog.ts:556-570`).
- For MC-01, publish how the temperature gate was evaluated (live vs tank maximum) so the ticket can state it rather than claim a live check.
- Keep lactation curves, component derivation, SCC pricing factors, tank warming, dump shares and grade thresholds engine-owned (`src/farmbench/engine/dairy-operations.ts`); the UI displays their results.
- Redaction: no seed, model key or operator token in previews (`src/_elysia/app/src/sessions/preview-details.ts:8`, `:30`); buyer terms are farm-operator data and name-first.

## Accessibility

- Keyboard: tank strip -> cards -> dialog -> confirm; focus trapped (`action-dialog.tsx:166`), dirty Escape (`:262-271`), Ctrl/Cmd+Enter at preview (`:272-281`), field focus on the step (`:282-285`).
- No colour-only status: SCC band, temperature band, withdrawal and cooler state carry an icon and a word (`dairy-plan.ts:33-40` labels bands as text).
- Units: kg, L, C, %, days, cents in tabular figures.
- The temperature chart has a text summary and a table toggle; the tank band already has a text label (`dairy-plan.ts:33-40`).
- Reduced motion removes gauge animation; sound is opt-in (`juice.ts:5-15`).
- 8th-grade copy; SCC, components, dry-off and Class III pricing explained on first use.
- At 360 px the ticket stacks in one column with no horizontal overflow and 44 px targets.
- Axe serious/critical clean; every ticket line's accessible name includes whether it is an estimate or settled.

## Player mental model and learnability

- **Prerequisites:** milk comes from lactating cows; quality affects price; a warm tank spoils milk.
- **Likely misconception:** "More litres always means more money." Components, SCC and temperature set the price per litre. The ticket leads with net and shows each adjustment, and the first discounted load is explained on the ticket, not after.
- **First success:** collecting and selling a load with a clean, fully itemized ticket.
- **Teaching order:** tank and milking -> a sale -> components -> SCC and mastitis -> the cold chain -> dry-off.
- **Safe practice:** practice herd; the tank can be cooled any time; a sale is previewed and can be cancelled before commit.

## Usability risks

- **Litres read as money** - prevention: tank strip shows price per unit next to litres; recovery: ticket itemizes the difference.
- **SCC read as a health score, not a price gate** - prevention: SCC badge shows the threshold band and price effect; recovery: history sparkline and diagnostic result.
- **Warm tank unnoticed until the dump** - prevention: temperature and projected dump share always on the strip (`dairy-desk.tsx:162-182`); recovery: service or emergency cool with cost shown.
- **Trust risk: gate checks a clamped temperature (MC-01)** - prevention: ticket labels how temperature was checked; recovery: cold-chain history shows real tank temperature.
- **Missing component reads as zero fat** - prevention: an absent component shows "not published", never 0% (`dairy-desk.tsx:262-263`); recovery: components card lists which bases are available.
- **Sell disabled with no visible reason** - prevention: the sell button names the failing gate using `milkSaleGate` rows (`dairy-plan.ts:402-520`); recovery: gate chip links to health board or cold-chain card.

## Emotional experience and pacing

- **Before:** the calm of a good milking routine.
- **During:** attention at the tank and SCC card, a sharp decision when the cooler fails; decision surface at level 1 (`juice.ts:11-15`).
- **After:** satisfaction at a premium ticket; annoyance at a discount the ticket explains.
- **Peak and ending:** the first premium load is the peak; the season summary of price per litre is the ending. Remove the feeling of being cheated: every discount has a named cause and a next step.

## Juice and feedback moments

- **Milk collected** (level 2): litres fill the tank gauge and settle on the collected amount; reduced motion: final gauge; sound: a soft milk pour, opt-in.
- **Premium ticket** (level 3, earned): net counts up line by line and settles; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Cooler alarm** (level 2): calm amber card with dump share and two actions; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should SCC be one herd number or per-cow, and at which detail levels?
- Is dry-off best taught by economics or by a welfare note?
- How much component pricing should a student see before the first sale?

## Acceptance criteria

- [ ] A student can collect and sell milk without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] The tank strip always shows temperature, SCC band and withdrawal state before a sale (`dairy-desk.tsx:149-171`).
- [ ] The sale ticket itemizes component and SCC adjustments and marks each estimate or settled.
- [ ] A warm tank shows the projected dump share and cooling/service cost before the decision.
- [ ] Withdrawal, SCC and temperature gates block the sale identically at every outlet and the refusal names the release.
- [ ] Worker skill affecting price is shown as a line on the ticket.
- [ ] Dry-off shows its economics before confirmation.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or product id appears on the strip/ticket; the lot comes from a labelled picker.
- [ ] Collect kg is bounded, unit-labelled, defaulted, with tank space remaining beside it.
- [ ] Every ticket line is marked estimate or settled; an unpublished component reads "not published", never 0.
- [ ] A disabled sale names its failing gate on its face; the review shows the whole deal before commitment.
- [ ] At 360 px the ticket has no horizontal overflow and 44 px targets; Escape closes with focus back on the tank strip; axe clean.

## Core dependencies (out of scope)

- Lactation curves, component derivation, SCC pricing factors, tank warming and dump shares, milk settlement and grade thresholds are engine-owned (`src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/market-sale-paths.ts`); the UI displays their results.
- The sale path passing a clamped tank temperature so the temperature block is unreachable (MC-01) is an engine issue; until it is fixed the ticket must state how temperature was checked rather than claim a live gate. No engine, scoring or catalog change is proposed.
