# Findings and fixes: fuel-reserve-gating farmer

Ranked. No dispatcher probe was run.

## 12-F1 (High, source-verified): fractional yard shortfall can throw

- File/symbol: `fuelDeliveryCostCents` in
  `src/farmbench/engine/fuel-pricing.ts:42-55` called from the yard refuel path
  in `src/farmbench/tools/registry/machinery-logistics.ts:938-960`.
- Live-caller chain: `refuel` tool handler
  (machinery-logistics.ts:770) -> yard branch (938) ->
  `fuelDeliveryCostCents(shortfall, dieselCentsPerL)` (960).
- Evidence: the handler validates an integer `litres` (773-776) but computes
  `fill = Math.min(litres, space)` where `space = capacity - tankBefore`
  (846-862). Tank levels are persisted rounded to 2 decimals
  (897-904, 984-991), so `space` and `shortfall = fill - fromYard` can be
  fractional. `fuelDeliveryCostCents` rejects non-safe-integer litres with a
  `RangeError` (fuel-pricing.ts:46-48). The same tool calls it before any
  delivery is scheduled (960), so the tool throws instead of returning a coded
  envelope.
- Why: a routine refuel after a fractional burn can crash the tool call,
  blocking the one recovery action the dry-tank gate points the agent to.
- Exact fix: at the yard call site, round the delivery quantity before quoting,
  e.g. `const shortfallL = Math.ceil(shortfall - 1e-9);` and pass `shortfallL`
  to both `fuelDeliveryCostCents` and `scheduleFuelDelivery`; or relax the
  helper to accept a finite non-negative number and round internally. Prefer
  rounding at the call site so the published helper contract stays integer
  litres.
- Positive regression: tank 10.5 L of 200 L, request 500 L -> quote succeeds
  for the rounded shortfall and a delivery is scheduled.
- Negative regression: negative or NaN litres still returns `VALIDATION_ERROR`
  at 773-776.
- Re-verified: `fuel-pricing.ts:42-55` (RangeError at `:46-48`),
  `machinery-logistics.ts:773-776`, `:846-862`, `:897-904`, `:960`, `:984-991`
  (source-verified). Added precision: the uncaught throw is classified as
  `HARNESS_ERROR` by the dispatcher (`runner/dispatcher.ts:1455-1473`), not
  returned as a coded envelope.

## 12-F2 (Medium, source-verified): two fuel accounting tracks

- File/symbol: `refuel` pump path
  (`src/farmbench/tools/registry/machinery-logistics.ts:876-892`), yard path
  (1001-1017), `fuelConsumptionPosting` (`src/farmbench/engine/machinery.ts:1243-1272`)
  and `postWorkOrderCosts` (`src/farmbench/engine/scheduler/index.ts:1924-2001`).
- Live-caller chain: `refuel` tool -> pump/yard ledger; `runScheduler`
  (2375-2382) -> `postWorkOrderCosts` -> `fuelConsumptionPosting`
  (1943-1946).
- Evidence: buying fuel debits the expense account `fuel_expense` (882, 1007).
  Burning it debits a different expense account `fuel` and credits the asset
  `inventory` (machinery.ts:1269-1271; scheduler/index.ts:1964-1986). Both
  `fuel` and `fuel_expense` are expense accounts (engine/ledger.ts:94-95). The
  yard purchase already credited `inventory` once when it drew the yard stock
  (1001-1017); the burn credits that same inventory asset a second time for
  the same litres, while the pump purchase never debited inventory at all.
- Why: the same litres are expensed at purchase and again at burn, and the
  diesel inventory asset is credited without a matching purchase debit. NAV
  and the income statement drift from the physical fuel.
- Exact fix: pick one track. Recommended: at purchase, debit `inventory`
  (asset) / credit cash or yard inventory; at burn, debit `fuel` / credit
  `inventory`. That makes purchase capitalise and burn expense, and removes
  `fuel_expense` from these paths. Keep `fuel_expense` only for non-burn uses
  (e.g. dryer) or migrate them too.
- Positive regression: buy 100 L, burn 100 L; `inventory` returns to its
  starting level and `fuel` expense equals the delivered cost exactly once.
- Negative regression: a burn with no on-board fuel regime still posts the
  single cash-credit leg (scheduler/index.ts:1980-1981).
- Re-verified: pump `machinery-logistics.ts:876-892`, yard `:1001-1017`,
  `machinery.ts:1243-1273`, `scheduler/index.ts:1924-2002` (source-verified).
  Delivery arrival debits `inventory`/credits `prepaid_expenses`
  (`machinery-system.ts:1110-1127`), confirming the inventory asset is a real
  account that the burn credits a second time.

## NEW-01 (High, source-verified): pump refuel can post fractional cents

- File/symbol: pump branch of `refuel` in
  `src/farmbench/tools/registry/machinery-logistics.ts:863-936`; cost at
  `:864-865`; ledger posting `:876-892`; cash update `:912-914`; validation in
  `src/farmbench/engine/ledger.ts#validateEntries` (`:565-568`).
- Live-caller chain: `refuel` tool handler (`machinery-logistics.ts:770`) ->
  pump branch (`:863`) -> `costCents = fill * (dieselCentsPerL + premium)`
  (`:864-865`) -> `postLedgerEntry` (`:876`).
- Evidence: `fill = Math.min(litres, space)` where `space = capacity - tankBefore`
  (`:846-847`, `:860-862`) and `tankBefore` is persisted rounded to 2 decimals
  after every burn/refuel (`machinery.ts:1412`, `machinery-logistics.ts:897-904`).
  `costCents` is never rounded, and `postLedgerEntry` rejects any non-safe-integer
  or non-positive amount (`ledger.ts:565-568`). A top-off such as
  `space = 189.45 L` at 141 c/L yields `26712.45` cents: the posting throws a
  `TypeError`, the dispatcher records it as `HARNESS_ERROR`
  (`runner/dispatcher.ts:1455-1473`), and the tool returns a harness rejection
  instead of refuelling. Even a near-integer float product (for example
  `26522.999999999996`) fails the `Number.isSafeInteger` check. The same
  fractional `costCents` would also leave `finance.cashCents` fractional at
  `:912-914` if the posting did not throw first.
- Why: the pump is one of the two recovery actions a dry-tank agent is pointed
  at, so a routine top-off from a fractional tank can crash the call. This is the
  same root class as 12-F1 on the yard quote path.
- Exact fix: round once at the call site:
  `const costCents = Math.round(fill * (dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L));`
  and charge that integer; optionally assert `Number.isSafeInteger(costCents)`
  before the cash check. Do not change `postLedgerEntry`'s integer contract.
- Positive regression: tank 10.55 L of 200 L, pump 500 L -> an integer
  `costCents` posts, the tank is capped at 200 L and cash stays an integer.
- Negative regression: a whole-litre pump top-off posts exactly the same cents
  as today, and `INSUFFICIENT_FUNDS` still fires before any posting.

## Enhancement pass summary

- 12-F1: Confirmed - fractional yard shortfall still reaches the
  integer-only `fuelDeliveryCostCents`.
- 12-F2: Confirmed - purchase and burn still post parallel fuel expense tracks
  against the same inventory asset.
- NEW-01: Added - the pump path posts an unrounded fractional-cent amount into
  the integer-only ledger.
- Invalidated: none. Corrected: none.
- Counts: confirmed 2, corrected 0, invalidated 0, new 1.
