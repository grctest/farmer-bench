# Stage 3 -- Ordering

Seed purchase through `order_input` (`M/A/E`): deposit, refuge gate, stock caps, supplier
shock/strike, next-morning delivery, `pendingInputs`.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `inputsToolEntries` (`src/farmbench/tools/registry/inputs.ts`), `order_input` |
| Reachable | pass | `M/A/E` phase/domain |
| Executed | pass | `placeInputOrder` (`src/farmbench/engine/input-market.ts:...`) |
| Effective | partial | order-side refuge is caller-attested and non-blocking |
| Observable/recoverable | pass | `PARTIAL_FILL`, `STOCK_OUT`, `priceShockApplied`, `depositCents`, `cancel_input_order` |
| Settled/durable | pass | scheduled `input_delivery` + prepaid ledger post once (`input-market.ts:906`, `:920`) |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `order_input` (`M/A/E`), `cancel_input_order`.
- Handler: `inputsToolEntries` -> `placeInputOrder`.
- Engine mutation: `postLedgerEntry` debit prepaid/cash (`input-market.ts:920`), scheduled
  delivery item (`:906`), supplier standing update (`:977`).
- Scheduler/Night: delivery ETA `inputDeliveryEtaTick` (`:1026`).
- Persisted state: `state.scheduled`, `state.ledger`, `state.finance`, supplier reputation.
- Observation: `depositCents` (`:1010`), `refugeChecked`/`refugeCompliant` (`:1013`), stock caps.
- Ledger/NAV: prepaid expense asset, cash credit.
- Source symbol: `src/farmbench/engine/input-market.ts#placeInputOrder`,
  `#seedOrderDepositCents`, `#seedOrderRefugeCheck`, `#SUPPLIER_PRICE_SHOCK_PROBABILITY`,
  `#SUPPLIER_STRIKE_PROBABILITY`, `#INPUT_STOCK_CAPS`.
- Evidence class: **source-verified**.

## Findings at this stage

- VS-02 (Medium): the order-side refuge check at `input-market.ts:933` calls
  `seedOrderRefugeCheck` with only caller-supplied acres -- no `policy`, `state` or
  `productId`. The strict, state-derived branch (`input-market.ts:343`) is therefore
  unreachable from ordering, and a shortfall only appends a notice while the order still
  books and debits cash (`:944`-`:966`). Ordering cannot prove refuge compliance; only the
  planting gate can. See findings-and-fixes.md.

## Fully functional aspects

Deposit math, category stock caps, seeded strike/price shocks, partial-fill readout, and
delivery scheduling are source-verified and settle once.
