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
