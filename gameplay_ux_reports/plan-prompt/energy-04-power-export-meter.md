# Power export meter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-04-power-export-meter.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the metered export can be sold with a tool whose schema already refuses caller price and quantity, but the meter dial, live quote, outage banner and receipt history that teach where the money comes from are absent.

## What the prompt asks for

- Present the export meter as a financial meter, not a purchasable building.
- Show the chain: site settles -> meter credited -> 50% exported -> 8 cents/kWh -> quote -> cash.
- Keep export and contract settlement separate so players do not double-count.
- Show a read-only quote before selling, and never let a caller set kWh or price.
- Handle grid outages, liens and duplicate settlement gracefully, keeping the meter value visible.
- Provide a settlement history with dates, source site, metered/exported kWh and amount.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Power panel with meter | no | no | no | `energyExport` is observed (`src/farmbench/engine/observe-views.ts:1267-1277`) but not projected into `TurnContext` |
| Read-only quote before sale | partial | partial | no | `sell_power_export` ignores caller price/quantity (`diversification.ts:302-324`); no quote is rendered before the call |
| Settle contract vs export as separate steps | yes | yes | partial | `settle_energy_contracts` and `sell_power_export` are separate tools |
| Export receipt | no | partial | no | Inbox text only (`journal-panel.tsx#InboxTab`) |
| Grid outage banner | no | no | no | Power seam `gridUp`/cause/outage days is observed (`observe-views.ts:1882-1894`) but not projected |
| Lien deduction explained | no | partial | no | Server code text in the journal; no lien link |
| Duplicate sale refusal | partial | partial | no | Server code explained by `language.ts#explainCode` |
| Settlement history | no | partial | no | Turn history lists turns, not export settlements |

## Gaps

- No power panel exists in any surface. `view-model.ts` projects only fields, herds, buildings, cash, debt and NAV.
- The quote is never shown. The player must call the tool to learn what the meter is worth, which reverses the prompt's "quote first, then sell".
- The grid-outage state is invisible, so a disabled sale looks arbitrary.
- Receipts are unstructured inbox text; there is no per-export table or meter reset animation/state.
- Liens and duplicates are only codes; no explanation of the amount held or a link to release.
- The AI cockpit shows raw job logs and a transcript of tool names, not the meter value at each step.

## Proposed UX

- **Power panel card** (Guided Farm right rail and Manual left column): grid status, total generation, on-farm use, surplus and a labelled export meter dial with a numeric kWh value.
- **Export meter card**: metered kWh, "50% exported", "$0.08/kWh", a live quote in dollars and a Sell button. When disabled, the button carries the enabling reason ("Settle your energy contract first", "Grid is down").
- **Read-only quote fields** with the tooltip "Your meter sets this" if a value is ever shown as text.
- **Export receipt** in the inbox: kWh exported, price, gross, lien deduction, net and ledger line.
- **Grid outage banner**: "The grid is down - export is paused", outage days and a retry when it clears.
- **Settlement history table**: date, source site, metered kWh, exported kWh, amount.
- Primary flow: site settles -> power panel shows surplus -> meter quote -> Sell (confirm) -> meter drops to zero -> receipt -> history row.

## Data and server needs

- Project `energyExport` (`exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`) into `TurnContext` and type it as `PowerView` in `src/_elysia/app/src/protocol.ts`.
- Project the power seam (`gridUp`, `cause`, `outageDaysRemaining`, generator fuel) from the infrastructure view so outage and lien states are explainable.
- Derive the quote from the same engine helper the tool uses (`powerExportQuoteCents`) rather than recomputing in React; expose it as a read-only field.
- Extend `InboxEntryView.details` or add an `ExportReceiptView` for the receipt and history; `manager.ts#primitiveDetails` already carries primitive result keys.
- Keep the settlement tool as the only writer; the UI must never send kWh or price.

## Accessibility

- The meter has a numeric value and a text description, not just a dial; the quote is announced as "Your exported power is worth $X".
- Keyboard path from the power panel to the Sell confirm; focus returns to the meter after the dialog.
- Outage is signalled with text and icon, not color alone; reduced motion keeps the dial static.
- Units (kWh, $/kWh) are tabular and explicit.

## Acceptance criteria

- [ ] A student can explain where export money comes from without reading JSON.
- [ ] The quote is visible and read-only before selling.
- [ ] Contract settlement and export are separate steps with separate receipts.
- [ ] A grid outage disables export with a plain reason.
- [ ] A duplicate sale is refused and linked to the earlier receipt.
- [ ] Lien-blocked proceeds are explained, not hidden.
- [ ] Meter, receivable and cash survive save and year boundary.

## Core dependencies (out of scope)

- Metered kWh must flow from a real site settlement; the meter cannot invent power.
- Export share, buy price and the contracted floor are server constants.
- Grid outage gating and lien-release rules are engine-side gates the UI can only surface.
- Whether the optional power-availability NAV bucket has a producer is a core question.
