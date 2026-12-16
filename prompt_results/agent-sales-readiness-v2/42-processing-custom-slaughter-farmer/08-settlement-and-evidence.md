# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Sending a load removes herd head/book value, posts a livestock-sales ledger entry and books a receivable; the Night settlement converts it to cash (`markets.ts:1830-1920`; `market-system.ts:1131-1180`). All four of cash, receivables, NAV (herd value down, receivable up, then cash) and processor standing move in-season.
- **source-verified** Slot capacity, acceptance, welfare and transport gates can all refuse before any mutation.
- **committed-artifact** `lat.md/livestock.md#Dairy and processing` and `lat.md/livestock-systems.md#Movement, processing, and reportables` document the shared bid spread, commission, yardage and processor capacity.
- **committed-artifact** A paired lens exists: `saleLens('42-processing-custom-slaughter-farmer', ...)` in the lifecycle drivers (see `lifecycle-drivers-environmental.ts`).

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the value flow is traced from the handler and the Night settlement.
- **source-verified** The 14-day term is a delivery lag, not a post-delivery payment term (stage 2).

Verdict: real and reachable; the acceptance helper is not dead.
