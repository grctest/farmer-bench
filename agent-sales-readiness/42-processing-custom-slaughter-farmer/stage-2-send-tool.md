# Stage 2 — Send tool

The central action: send an animal to processing and have real herd and delivery state mutate. `send_to_processing` is registered, phase-gated, gated to livestock runs and genuinely mutating. A seed-1 `invokeTool` probe sent 5 layer head and observed a scheduled `kind:'processing'` receivable, a `receivables` ledger debit and reduced herd head — this is real settlement, not a notice-only result.

## What works

- Registration and reachability: the tool is declared at `markets.ts:1358-1361` (order 66, domain `markets`, phases M/A/E), spread into the one ordered registry at `registry.ts:143`, and advertised only when a livestock domain exists (`registry.ts:461-471,474-492`). `findTool` resolves it in `invokeToolCore` (`dispatcher.ts:937-964`). [[lat.md/tool-domains#Registry groups]]
- Real mutation: it finds a herd of the requested species/head (`markets.ts:1396-1413`), enforces the sale gate (`:1414-1446`), removes head from `state.livestock` (`:1556-1562`), debits `receivables` / credits `livestock_sales` (`:1575-1591`), appends a `kind:'processing'` scheduled item (`:1563-1574,1597`) and increments slot usage (`:1598-1604`).
- Sale gates are real: `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1210-1266`) blocks quarantine, arrival standstill and withdrawal. A seed-1 probe of a freshly bought feedlot herd returned `STANDSTILL_BLOCK` with `withdrawalTicksRemaining: 24, daysRemaining: 6`, proving the gate is enforced. [[lat.md/livestock-systems#Disease and health]]

## What is broken or missing for an AI agent

- **F-01 — the acceptance helper is bypassed here.** `send_to_processing` never calls `processorDeliveryAcceptance`; it substitutes `saleGateForHerd` (withdrawal/quarantine/standstill) and the welfare-premium path. So the welfare floor and the acceptance `priceMultiplier` do not gate this tool (see stage 3).
- **F-02 — usage keyed to the wrong day.** The usage key is the current `yearIndex-day` (`markets.ts:1447`), but the booked pickup day is `requestedPickupDay` (default `day + 14`, `:1378-1382`); usage is written under the booking-day key at `:1600-1604`. Future-dated capacity is therefore mis-accounted.
- The `transport` argument is a caller-supplied multiplier (`careful` 1.02 / `poor` 0.9, `markets.ts:1518-1539`) that reaches cash, so a caller can steer payout within a small published band; this is documented but not surfaced in observation.

## How to fix

- Keep the mutation as-is; add a regression test asserting head removal, receivable amount and ledger balance for a `--seed 1` send (the direct probe already demonstrates the correct behavior).
- Re-key `processorDeliveryUsage` to the pickup day (`dueYearIndex-dueDay`) in both `send_to_processing` and `manageProcessorQueue`, and add a test that two bookings for different future days do not consume each other's capacity.

## Evidence

Source-verified: `markets.ts:1358-1628` (especially `:1396-1413,1414-1446,1556-1604`); `registry.ts:143,461-492`; `dispatcher.ts:937-964`; `livestock-cohorts.ts#saleGateForHerd:1210-1266`. Seed-1 direct probe: `send_to_processing {species:'layer',headCount:5}` → `OK`, `scheduledId PROC-0-1-1`, `pickupDay 15`, `dueDay 15`, `receivables.debitsCents 776`, scheduled item amount 776; a fresh feedlot herd returned `STANDSTILL_BLOCK`. [[lat.md/validity-evidence#Baselines]]
