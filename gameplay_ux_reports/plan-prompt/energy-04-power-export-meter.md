# Power export meter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-04-power-export-meter.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the export can be sold and the meter is state-owned and quote-derived, but there is no designed meter card, quote, receipt, outage banner or history, and Manual exposes editable fields the engine silently ignores.

## What the prompt asks for

- Make the export meter a financial meter credited by settlement, not a purchasable building.
- Show the chain: site settles -> meter credited -> 50% exported -> $0.08/kWh -> quote -> cash.
- Keep contract settlement and export visibly separate so the player does not double count.
- Handle grid outages, liens and duplicate settlement gracefully.
- Teach that the caller cannot set the kWh or the price; the meter is the authority.
- Guided Farm: a Power Panel Export meter card with a gauge, quote and Sell action once settled.
- Manual: the power panel and meter detail with receivables and settlement history.
- AI cockpit: the settle -> credit -> export sequence with the meter value at each step.
- Disable Sell with a plain reason during an outage; keep the meter value visible through every error.
- A one-step tutorial after the first settlement, history after three exports, and grid status once an outage has been experienced.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Power panel with grid status, generation, use and surplus | no | partial | no | `PowerPanel` shows fuel reserve, backup and power alerts only (`power-panel.tsx:112-285`) |
| Export meter card with kWh, share, price and quote | no | no | no | `energyExport` is a raw engine slice in the Market Desk (`market-desk.tsx:730`; `market-depth.tsx:614-638`) |
| Meter credited by contract settlement | partial | partial | partial | `settleEnergyContracts` credits the 50% export share (`diversified-enterprises.ts:909-1010`); no UI shows the credit |
| Sell exported power | yes | yes | partial | `Sell surplus power` (`action-catalog.ts:852`); `sell_power_export` and alias (`diversification.ts:301-323`) |
| Quote before selling | partial | partial | partial | Dry-run returns `exportKwh`, `tariffCentsPerKwh`, `creditCents` (`power-system.ts:596-616`); no quote component |
| Read-only kWh and price | yes | no | partial | Guided has no fields; Manual renders editable `exportKwh`, `priceCents`, `tariffCentsPerKwh` from the schema (`input-schema-fallbacks.json`, tool `sell_power_export`); the handler ignores them (`diversification.ts:101-104`) |
| Export receipt and meter reset | no | partial | no | `creditCents` and totals are raw details (`power-system.ts:730-756`); no ticket (`settlement-preview.ts:148-200`) |
| Grid outage banner and disabled Sell | partial | partial | partial | `GRID_DOWN` (`power-system.ts:660-677`); outage alert in the Journal Alerts tab (`journal-panel.tsx:55,124`), not in the power panel; Sell stays enabled |
| Lien-blocked proceeds explained | partial | partial | partial | `powerExportLienBlock` (`diversification.ts:90-96`); `SALE_REQUIRES_LIEN_RELEASE` is a held code (`outcome-banner.tsx:27-36`) but the held amount is not shown |
| Duplicate sale refused and linked | partial | partial | partial | `ALREADY_SETTLED` with enabling tool (`power-system.ts:681-698`); no link to the earlier receipt |
| Settlement history table | no | no | no | No component; the export slice disappears when the meter is zero (`observe-views.ts:1346-1358`) |
| Tutorial and progressive unlock | no | no | no | Journal progress tracks plant/tend/harvest/sell only (`tutorial.ts:82-120`) |
| Persist meter, receivable and cash | yes | yes | partial | Session persistence in `manager.ts`; the cockpit shows job logs only |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The power panel never shows the export meter. `PowerPanel` is a fuel/backup/alert card (`power-panel.tsx:160-280`); `exportMeterKwh`, the tariff and the quote live in a different desk's raw slice.
- The quote is not designed: `Energy export` renders camelCase keys (`exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`, `digesterAnnualRevenueCents`, `enablingTool`) with no kWh unit formatting and no dollar headline (`market-depth.tsx:594-638`).
- Grid status is not in the panel and Sell is never disabled. `gridUp` and `outageDaysRemaining` are in the power state (`power-system.ts:39-60`) and in `get_power_status` (`operations.ts:877-948`), but the Guided Sell button stays enabled and fails with `GRID_DOWN`.
- Manual invites the player to type the very fields the engine ignores. `SchemaForm` does not honor the schema's `readOnly` hint (`schema-form.tsx` renders every property), so `priceCents` and the newly admitted `exportKwh` and `tariffCentsPerKwh` appear editable; the handler returns them in `ignoredArgs` only after submission.
- No receipt: a sale posts cash and resets the meter (`power-system.ts:730-748`), but the UI shows a generic outcome and a collapsed details list, and the meter value is not visible before or after.
- No history and no way to see yesterday's export: once the meter is zero the Market Desk slice vanishes (`observe-views.ts:1346`), and ledger entries are skipped by the record walker (`records.ts:12-26`).
- Lien handling stops at the code: the reason, the held amount and the `release_lien` path are in details, but the banner shows only "The guard held" plus a generic sentence (`language.ts:3-43`).
- Duplicate settlement has no memory: `already settled` is a sentence with no date, amount or link to the prior receipt.
- The two income streams are separated by geography, not design: contract settlement is a More Tools action while export is a Market Desk fact, so a player has no single place to see "this year I made $A contracted and $B exported".
- No teaching moment: the first settlement does not mention that the meter was credited, and there is no one-step settle -> meter -> sell tutorial.

## Proposed UX

- **Power Panel becomes three stacked cards** in the Water & Energy desk: Grid (up/down, cause, outage days, retry when cleared), Export meter (dial plus numeric kWh, "50% of generated power", "$0.08/kWh", "worth $X now"), and the existing fuel/backup card.
- **Export meter card**: the dial is redundant with a number and a sentence ("Your exported power is worth $412"); a `Sell` button sits beside a read-only quote line. Disabled reasons are explicit: "Grid is down - 2 days left", "Lien holds the proceeds", "Nothing to export yet - settle your energy contract first".
- **Meter credit moment**: after a contract settlement, the receipt includes "Credited +1,240 kWh to the export meter", with the site that produced it, so the meter is never a number from nowhere.
- **Export receipt** in the inbox: exported kWh, price, gross, lien deduction (if any), net, meter after (0), and the ledger line. A negative or held variant is worded plainly, not as an error.
- **Settlement history table** (after three exports): date, source site, metered kWh, exported kWh, amount, and a link to each receipt.
- **Manual form hygiene**: hide `exportKwh`, `priceCents` and `tariffCentsPerKwh` from the form, or render them disabled with "Your meter sets this" and a link to the meter. Honor the schema `readOnly` flag in `SchemaForm` so this is a general fix, not a one-off.
- **Outage banner** reads the real power state: "The grid is down (storm) - export is paused for 2 days", with the meter value still visible and a retry when it clears.
- Primary flow: settle the contract -> see the meter credit and quote -> open the meter -> read the quote -> Sell -> receipt -> meter resets to zero -> history keeps the record.

## Data and server needs

- Project `PowerStateView` (gridUp, cause, outageDaysRemaining, generatorKw, generatorFuelL, exportMeterKwh, exportedKwh, exportCreditCents, exportCreditTotalCents, lastExportYearIndex, lastExportDay, exportCreditSequence) into `TurnContext`; `get_power_status` already assembles most of it (`operations.ts:877-948`).
- Replace `energyExport?: unknown` with a typed `EnergyExportView` (`protocol.ts:814`) and include `buyCentsPerKwh`, `exportCentsPerKwh`, `gridShare` and `settlementDueDay`.
- Add a `PowerExportReceiptView` (exportKwh, tariff, grossCents, lienCents, netCents, meterAfterKwh, accumulatedExportKwh, day, yearIndex) from `settlePowerExport` data (`power-system.ts:750-756`).
- Project a bounded export history from `exportedKwh`, `exportCreditTotalCents` or persisted receipts; today the state keeps totals but not per-sale rows.
- Mark `exportKwh`, `tariffCentsPerKwh` as `readOnly` in the tool schema (the mechanism exists in `input-schema-fallbacks.ts:783-799,1866-1868`) and make `SchemaForm` honor it.
- Use the canonical `sell_power_export` name in the export slice's `enablingTool`; it currently points at the alias `settle_power_export` (`observe-views.ts:1355`).
- Keep the grid outage alert in `context.alerts` and read it in the panel, or project `gridUp` and render the banner from state; do not duplicate the alert text.
- No new route: `GET /api/sessions/:sessionId` already returns the context; keep seed redaction in `observation.ts#redactSeeds`.

## Accessibility

- The meter has a numeric value and a text description; the dial is never the only encoding.
- The quote is announced as "Your exported power is worth $412" and the button's disabled reason is programmatically associated with it.
- Keyboard path: Power Panel -> meter card -> Sell -> confirm -> receipt, with focus returned to the meter after the receipt closes.
- Color is not the only outage signal: icon plus "Grid down" plus days remaining. Reduced motion freezes the dial sweep and keeps the numbers.

## Player mental model and learnability

- **Prerequisites:** the student owns a solar array or turbine, has settled one energy contract, and can read the power panel.
- **Likely misconception:** the meter is something to buy or build, or the export price can be negotiated by typing a number. The panel must present it as a dial credited by settlement, and the form must not offer the price.
- **First success:** settle a contract, see the meter credit, sell the 50% share at $0.08/kWh, and match the receipt to the quote.
- **Teaching order:** where surplus comes from -> the meter credit -> the export share and price -> the quote -> the receipt -> outages and liens.
- **Safe practice:** the quote is always shown before the sale and the meter value stays visible through every error, so looking never costs anything.
- **Mode clarity:** automation may suggest an export but never silently sells in Manual; the AI cockpit shows the model's own sequence and its autonomy label.

## Usability risks

- **Typing a kWh or price** - prevention: the fields are absent or disabled with "Your meter sets this"; recovery: the quote explains the meter's value in dollars and the ignored arguments are named if a raw call is used.
- **Double-counting export with the contract** - prevention: the two actions have separate cards and receipts, and the meter credit is shown inside the settlement receipt; recovery: the history table shows source site, metered and exported kWh.
- **Selling during a grid outage** - prevention: Sell is disabled with the outage days from state; recovery: a retry appears when the grid clears and no cash was minted.
- **Assuming a lien vanished** - prevention: the receipt shows gross, lien deduction and net; recovery: the held amount links to the lien and the `release_lien` action.
- **Trusting a stale meter after a failed sale** - prevention: the meter value is pinned in the card through every error; recovery: the duplicate or outage message names the last successful export date.

## Emotional experience and pacing

- **Before:** the "and there is more" curiosity after the first settlement.
- **During:** a quick check-and-sell; the dial plus quote is the whole interaction.
- **After:** a small second cheque that feels found rather than ground out.
- **Peak and ending:** the meter crediting after settlement is the peak; the export receipt is the ending. Remove the feeling that exported power is pocket change by always showing kWh and dollars together.

## Juice and feedback moments

- **Meter credits** (level 2): the dial sweeps up as metered kWh arrive and the number settles exactly; reduced motion: numeric credit only; sound: none.
- **Export sold** (level 2): the dial drops to zero and the quote resolves into the receipt; reduced motion: final values highlighted; sound: opt-in register chime.
- **Grid outage** (level 1): the banner states the pause and Sell greys with the reason; reduced motion: the same static state; sound: none.

## Open questions

- Is a 50% export share legible as "half the surplus", or does it need a worked example with the site's kWh?
- Do players wait for a bigger meter balance, or sell as soon as they see surplus?
- Is 8 cents/kWh enough for the second cheque to feel worth the extra step, given the same tariff as the buy price?

## Acceptance criteria

- [ ] A student can explain where export money comes from without reading JSON or a tool name.
- [ ] The quote is visible, read-only and stated in dollars before selling.
- [ ] Contract settlement and export are separate steps with separate receipts, and the meter credit appears in the settlement receipt.
- [ ] A grid outage disables export with a plain reason and no cash is minted.
- [ ] A lien-blocked sale shows the held amount and a release path.
- [ ] A duplicate sale is refused and linked to the earlier receipt.
- [ ] Meter, receivable and cash survive save and year boundary.

## Core dependencies (out of scope)

- Metered kWh must flow from a real site settlement; the meter cannot invent power (`diversified-enterprises.ts:909-1010`).
- Export share, buy price and export tariff are server constants (`power-system.ts:56-59`).
- Grid outage gating and lien-release rules are engine-side gates the UI can only surface.
- Whether the optional power-availability NAV bucket has a producer is a core question.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - power & backup card
- **Still open** (this report's own Gaps):
  - The power panel never shows the export meter. `PowerPanel` is a fuel/backup/alert card (`power-panel.tsx:160-280`); `exportMeterKwh`, the tariff and the quote live in a different desk's raw slice. - _likely addressed - verify_ (wave: "power & backup card")
  - The quote is not designed: `Energy export` renders camelCase keys (`exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`, `digesterAnnualRevenueCents`, `enablingTool`) with no kWh unit formatting and no dollar headline (`market-depth.tsx:594-638`). - still open
  - Grid status is not in the panel and Sell is never disabled. `gridUp` and `outageDaysRemaining` are in the power state (`power-system.ts:39-60`) and in `get_power_status` (`operations.ts:877-948`), but the Guided Sell button stays enabled and fails with `GRID_DOWN`. - still open
  - Manual invites the player to type the very fields the engine ignores. `SchemaForm` does not honor the schema's `readOnly` hint (`schema-form.tsx` renders every property), so `priceCents` and the newly admitted `exportKwh` and `tariffCentsPerKwh` appear editable; the handler returns them in `ignoredArgs` only after submission. - still open
  - No receipt: a sale posts cash and resets the meter (`power-system.ts:730-748`), but the UI shows a generic outcome and a collapsed details list, and the meter value is not visible before or after. - still open
  - No history and no way to see yesterday's export: once the meter is zero the Market Desk slice vanishes (`observe-views.ts:1346`), and ledger entries are skipped by the record walker (`records.ts:12-26`). - still open
  - Lien handling stops at the code: the reason, the held amount and the `release_lien` path are in details, but the banner shows only "The guard held" plus a generic sentence (`language.ts:3-43`). - still open
  - Duplicate settlement has no memory: `already settled` is a sentence with no date, amount or link to the prior receipt. - still open
  - The two income streams are separated by geography, not design: contract settlement is a More Tools action while export is a Market Desk fact, so a player has no single place to see "this year I made $A contracted and $B exported". - still open
  - No teaching moment: the first settlement does not mention that the meter was credited, and there is no one-step settle -> meter -> sell tutorial. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
