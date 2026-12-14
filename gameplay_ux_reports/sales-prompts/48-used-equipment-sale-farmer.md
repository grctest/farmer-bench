# Used equipment sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/48-used-equipment-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Equipment desk already shows a condition gauge, engine hours, resale value and book value per machine, and `sell_machine` settles an engine quote net of commission and transport with a real gain/loss; but there is no sell sheet, no gain/loss receipt, no binding warning with a way out, and the machine-in-use refusal is a bare red failure.

## What the prompt asks for

- Condition made tangible: a meter, hours and a resale estimate that move together.
- Book value versus resale value versus cash in hand, including the gain or loss.
- Machines bound to work orders: a machine in use cannot be listed, with a clear way out.
- Depreciation and repair economics taught: repairs only pay if resale rises more.
- An honest sale: the quote comes from the engine, never from a number the player types.
- A Machinery-shed card with condition badges, a Sell action, suggestion cards and inbox results.
- A machine card (silhouette, name, year, hours, condition bar with label, book, resale, status chip).
- A machine detail with Overview / Work orders / Valuation / History tabs.
- A sell sheet: quote, channel, fees, net cash, book value, gain/loss with sign, confirm.
- A binding warning: "Selling now cancels the job" with Finish / Reassign / Sell anyway.
- A gain/loss receipt: "Sold tractor #12 for $18,400 (book $21,000): loss $2,600".
- Repair preview: cost versus resale gain, and the reverse warning when a sale realizes a loss.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Condition meter with label | yes | yes | no | `MetricGauge` on machine rows and dossier (`equipment-desk.tsx:263-271`, `768-774`); no word band beside the % |
| Hours, resale, book shown | yes | yes | no | Dossier entries (`equipment-desk.tsx:506-553`, `775-806`) from `machineDossier` (`machine-dossier.ts:210-257`) |
| Book versus resale versus cash with gain/loss | no | no | no | Both values shown, but no gain/loss line and no net cash preview |
| Work-order binding blocks the sale | yes | yes | n/a | `MACHINE_IN_USE` returned with no `enablingTool` (`machinery.ts:1523-1528`) |
| Binding warning with a way out | partial | partial | no | Auction check lists dependent orders and fields (`equipment-desk.tsx:1281-1322`, `machine-dossier.ts:639-696`); no Finish/Reassign buttons |
| Repair cost versus resale gain | no | no | no | Repair quote lists parts, labour, total and downtime only (`equipment-desk.tsx:554-570`, `1041-1049`) |
| Shop comparison | partial | partial | no | Vendor quote table (`equipment-desk.tsx:1193-1261`, `machine-dossier.ts:363-395`) |
| Sell sheet preview | no | no | no | Sell is a generic dialog (`action-catalog.ts:527-535`); preview from engine details (`action-dialog.tsx:249-381`) |
| Gain/loss receipt | no | no | no | Data carries `gainCents`/`lossCents` (`machinery.ts:1592-1607`); `OutcomeBanner` shows headline and code only (`outcome-banner.tsx:207-237`) |
| Machine card with status chip | partial | partial | no | Rows carry Down and Repair badges (`equipment-desk.tsx:256-262`); no idle/in-use chip |
| Valuation and work-order tabs | partial | partial | no | One long dossier column (`equipment-desk.tsx:758-1264`); no tabs |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- No sell sheet: `sell_machine` returns `proceedsCents`, `grossCents`, `commissionCents`, `transportCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents` and `lossCents` (`machinery.ts:1592-1607`), but the dialog shows only the outcome headline and code; the details expander in the journal prints raw keys (`journal-panel.tsx:203-225`).
- The binding block is a dead end: `MACHINE_IN_USE` carries only `machineId` (`machinery.ts:1523-1528`), so `OutcomeBanner` offers no enabling action (`outcome-banner.tsx:91-98`, `221-231`), and the auction check warning has no `Finish the job` or `Reassign` control (`equipment-desk.tsx:1296-1300`).
- Condition is not scaled visibly: the dossier shows resale and book side by side (`equipment-desk.tsx:542-553`) without the condition factor that produced the resale, so the player cannot see "condition costs you $X".
- Repair economics are absent: the repair quote has cost and downtime (`equipment-desk.tsx:554-570`) but no condition gain, no resale before/after and no recommendation; `machinePlan` only warns "Condition is already high" (`machine-plan.ts:91-98`).
- Thresholds disagree between surfaces: the gauge turns amber below 70 and red below 40 (`equipment-desk.tsx:112-114`), while the care plan warns below 60 and calls it critical below 30 (`machine-plan.ts:56-62`, `79-81`), so one screen says fair while another says critical.
- The asset-sale slice is not readable: `assetSales.machines` publishes `quoteCents` and `bookCents` per machine (`observe-views.ts:1443-1455`), but the Market desk renders it as an engine slice count (`market-desk.tsx:729`, `market-depth.tsx:594-611`).
- No net-worth linkage: the sale's effect is only a cash change; the machinery bucket in the NAV panel is a merged label list with no per-machine detail (`finance-desk.tsx:773-811`, `finance-plan.ts:441-477`).

## Proposed UX

- **Machine card** in the Fleet list: name, id, year if derived, hours, condition bar with `72% - good`, book value, resale estimate and a status chip `Idle` / `In use` / `In repair`; clicking opens the machine sheet.
- **Machine sheet with tabs**: `Overview` (condition, hours, fuel, service), `Work orders` (bound jobs with days left), `Valuation` (book, full-condition value, condition-scaled resale, the condition factor, last repair) and `History` (repairs, quotes, sales).
- **Sell sheet** as the primary action: quote, channel (direct/auction), commission, transport, net cash, book value and a signed `Gain $1,400` / `Loss $2,600` line; a `Confirm sale` button and a `Compare channels` table.
- **Binding warning** replacing the bare refusal: "This combine is on work order #231 (harvest field 7, 2 days left). Selling now cancels the job." with `Finish the job`, `Reassign` and `Sell anyway (penalty $X)` - the first two only when the engine can support them.
- **Repair compare table** in the Valuation tab: option, cost, condition before/after, resale before/after, net gain or loss, and a recommendation chip (`Worth it`, `Not worth it`); the confirm shows both numbers before cash is spent.
- **Gain/loss receipt** after the sale: "Sold tractor #12 for $18,400 (book $21,000): loss $2,600", with the machinery bucket and cash both updated and linked.
- **Primary flow**: Office -> Equipment -> machine -> Valuation -> Sell -> sell sheet -> (bound? warning with path) -> confirm -> receipt -> NAV.

## Data and server needs

- Add `ageYears`, `conditionAppliedCents` and `fullConditionValueCents` to `MachineView` so the Valuation tab is engine-derived (`protocol.ts:1018-1053`, `machinery.ts:1937-2016`).
- Include `enablingTool` and the blocking work-order ids in `MACHINE_IN_USE` data (`machinery.ts:1523-1528`), and map those orders into the machine's work-order section.
- Publish the sale quote for each machine in the client context (the asset-sales slice already computes it, `observe-views.ts:1443-1455`) as a typed `desks.sales.assetSales.machines` with `quoteCents`, `bookCents`, `netCents` and `gainCents`.
- Expose the repair quote's condition gain and resulting resale, not just cost, from `dealerRepairQuoteCents` and the machinery valuation helpers (`machinery.ts:1979-2016`).
- Project the machinery NAV bucket per machine (id, book, resale) so the NAV panel can expand it (`finance-plan.ts:441-477`).

## Accessibility

- Condition is a bar plus a word plus a percentage, never colour alone; the status chip is a word.
- Gain and loss show a sign and a word (`Gain`, `Loss`), not only green/red.
- Money is tabular with currency; hours, acres and engine hours carry units.
- Keyboard path: Equipment -> machine row -> tab -> Sell -> confirm; focus returns to the machine row after the receipt.
- Reduced motion removes the shed-door and gauge transitions; the final numbers render immediately.

## Player mental model and learnability

- **Prerequisites:** the student owns a machine, can read its condition and knows machines do field work.
- **Likely misconception:** a machine is worth its book value, and it can be sold whenever; resale is condition-scaled and a machine in use is bound to its job.
- **First success:** inspect an idle machine, read the sell sheet with book versus resale, and complete a direct sale with the gain or loss journaled.
- **Teaching order:** machine card -> condition and hours -> book versus resale -> sell sheet -> work-order binding -> repair economics.
- **Safe practice:** one machine and a simple direct sale with gain/loss shown; the sell sheet previews everything before confirm.

## Usability risks

- **Selling a machine that is in use** - prevention: the `In use` chip and the binding warning name the work order and days left; recovery: Finish, Reassign or Sell anyway with the penalty.
- **Expecting book value as cash** - prevention: the sell sheet shows book, resale, fees and net together; recovery: the receipt explains the difference line by line.
- **Repairing without checking the payoff** - prevention: the repair table shows cost against resale gain and marks `Not worth it`; recovery: the reverse warning appears on the sale sheet too.
- **Leaving harvest without a working combine** - prevention: the capability warning before sale (`machine-dossier.ts:617-631`); recovery: `Sell anyway` and `Keep` both offered.

## Emotional experience and pacing

- **Before:** pride in the shed and curiosity about what a machine is worth.
- **During:** analytical haggling with yourself - repair, keep or sell.
- **After:** satisfaction if the sale beat book value; a clean lesson if it realized a loss.
- **Peak and ending:** the sell-sheet quote is the peak; the gain/loss receipt and NAV update are the ending. Remove regret: every number was visible before confirm.

## Juice and feedback moments

- **Condition bar** (level 1): bar, word and percentage move together after a repair; reduced motion: instant update; sound: none.
- **Sell-sheet quote** (level 1): the engine quote appears with book value and gain/loss beside it; reduced motion: same; sound: none.
- **Sale confirm** (level 3): cash posts, the machine leaves the shed and the NAV bucket shifts; reduced motion: static receipt; sound: an engine fading, opt-in.
- **Binding warning** (level 1): the work-order row highlights with the days left; reduced motion: same; sound: none.

## Open questions

- Do students weigh repair cost against resale gain before repairing, or do they repair on principle?
- Is the work-order binding better learned by a blocked sale or by a penalty sale?
- Does a signed gain/loss line make depreciation intuitive, or does it read as a random number?

## Acceptance criteria

- [ ] A student can inspect a machine, see its resale value and sell it without JSON.
- [ ] Condition visibly changes the resale quote.
- [ ] The sell sheet shows book, resale, fees, net and gain/loss before confirmation.
- [ ] A machine in use is blocked with a clear path to free it, or an explicit penalty if sold anyway.
- [ ] Cash and net worth both reflect the sale, and the journal shows the gain/loss.
- [ ] Repair previews show cost versus resale gain.
- [ ] A failed sale leaves the shed unchanged and explains why.

## Core dependencies (out of scope)

- Condition, hours, book value and resale formulas are engine values (`machinery.ts:1979-2016`); the UI displays them.
- Work-order binding and machine state come from the machinery/work-order system (`machinery.ts:1523-1528`).
- Gain/loss accounting and the machinery NAV bucket come from the finance/scoring engines.
- Auction versus direct channel pricing depends on the market engine (`machinery-auction.ts:30-140`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No sell sheet: `sell_machine` returns `proceedsCents`, `grossCents`, `commissionCents`, `transportCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents` and `lossCents` (`machinery.ts:1592-1607`), but the dialog shows only the outcome headline and code; the details expander in the journal prints raw keys (`journal-panel.tsx:203-225`).
  - The binding block is a dead end: `MACHINE_IN_USE` carries only `machineId` (`machinery.ts:1523-1528`), so `OutcomeBanner` offers no enabling action (`outcome-banner.tsx:91-98`, `221-231`), and the auction check warning has no `Finish the job` or `Reassign` control (`equipment-desk.tsx:1296-1300`).
  - Condition is not scaled visibly: the dossier shows resale and book side by side (`equipment-desk.tsx:542-553`) without the condition factor that produced the resale, so the player cannot see "condition costs you $X".
  - Repair economics are absent: the repair quote has cost and downtime (`equipment-desk.tsx:554-570`) but no condition gain, no resale before/after and no recommendation; `machinePlan` only warns "Condition is already high" (`machine-plan.ts:91-98`).
  - Thresholds disagree between surfaces: the gauge turns amber below 70 and red below 40 (`equipment-desk.tsx:112-114`), while the care plan warns below 60 and calls it critical below 30 (`machine-plan.ts:56-62`, `79-81`), so one screen says fair while another says critical.
  - The asset-sale slice is not readable: `assetSales.machines` publishes `quoteCents` and `bookCents` per machine (`observe-views.ts:1443-1455`), but the Market desk renders it as an engine slice count (`market-desk.tsx:729`, `market-depth.tsx:594-611`).
  - No net-worth linkage: the sale's effect is only a cash change; the machinery bucket in the NAV panel is a merged label list with no per-machine detail (`finance-desk.tsx:773-811`, `finance-plan.ts:441-477`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
