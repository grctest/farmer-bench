# Stage 4 — Labour

The agent expects packing/delivery labour to be a real cash cost. **Yes.** `directLabourCostCents` is called on the live sale path and posted as a `labor`-debit / `cash`-credit ledger entry for both livestock and crop branches, so cash genuinely falls. The agent-facing defect is in the result payload: the crop branch reports `revenueCents` *before* labour, unlike the livestock branch, so an agent computing net margin from the tool result overstates proceeds by the labour cost.

## What works

- `directLabourCostCents(minutesPerUnit, quantity, hourlyCents = DIRECT_LABOUR_CENTS_PER_HOUR = 1800)` (`src/farmbench/engine/direct-channels.ts:60-75`, constant at `:11`) validates inputs and returns `round(minutes × quantity × hourly / 60)`. For `direct_csa` (1.5 min/unit, `markets.json:70`) that is 45¢/unit; for `food_hub` (0.25 min/unit, `:95`) 7.5¢/unit. [[lat.md/marketing-channels#Direct channels]]
- Live callers: the crop branch calls it at `src/farmbench/tools/registry/market-channels.ts:540` and the livestock branch at `:368`. Public re-exports exist at `public/engine.ts:458` and `public/engine-finance.ts:73`; unit test at `tests/unit/engine/markets-certification-contracts.test.ts:225` (`directLabourCostCents(2,10) === 600`).
- The cost is a genuine mutation: when `labourCents > 0`, `postLedgerEntry` debits `labor` and credits `cash`, then `finance.cashCents` is rebuilt from `accountBalanceCents(ledger,'cash')` (crop branch `:561-587`, livestock branch `:422-448`). An insufficient-cash precheck returns `INSUFFICIENT_FUNDS` before the sale (`:541-547`, `:369-375`), so the farm cannot run the cost on credit. [[lat.md/finance#Ledger]]
- The labour figure is also echoed in the result as `labourCents` (`:624`, `:484`), so the number is observable if the agent reads that field.

## What is broken or missing for an AI agent

- **Result `revenueCents` excludes the labour debit on the crop path.** The crop branch returns `revenueCents: sale.revenueCents` (`:627`), which is the `sellSpotLot` proceeds net of drying fee but *not* labour; the livestock branch by contrast returns `revenueCents: channelRevenue − labourCents` (`:487`). An agent that trusts `revenueCents` as net direct proceeds will overstate margin by `labourCents` on every crop sale — exactly the persona's "premium net of labour" measurement.
- No pre-sale labour preview: the agent cannot see the 45¢/unit or 7.5¢/unit charge (or the catalog `labour_minutes_per_unit`) through any tool (see [stage 1](stage-1-orientation.md)); `get_profit_levers`/opportunities do not include it.
- Labour is charged against the requested `quantity` (`:540`), consistent with `paidQuantity = quantity` (`:557`), but the result gives no reconciliation between the labour charged and the premium earned, so the net-of-labour edge is not auditable from one tool result.
- Probe note: no seeded run observed the cash debit; verified from the postLedgerEntry caller chain only.

## How to fix

- Make the crop branch return `revenueCents: sale.revenueCents − labourCents` (matching the livestock branch at `:487`) and add a separate `grossRevenueCents`/`labourCents` reconciliation so net premium net of labour is explicit.
- Include `labourCents` and `labourMinutesPerUnit` in a `sell_direct` dry-run preview and in `get_market_channels`, so the agent can compare premium vs labour before selling.
- Add a seeded test asserting that `cashCents` after a `sell_direct` differs from a no-labour control by exactly `directLabourCostCents(minutes, quantity)`.

## Evidence

Source-verified: `direct-channels.ts:11,60-75`; `market-channels.ts:368-375,422-448,484,487,540-547,561-587,624,627`; `markets.json:69-70,94-95`; `public/engine.ts:458`, `public/engine-finance.ts:73`; `tests/unit/engine/markets-certification-contracts.test.ts:225`. Runtime probe unavailable, see folder README.
