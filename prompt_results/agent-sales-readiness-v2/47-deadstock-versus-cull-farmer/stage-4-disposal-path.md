# Stage 4 — Disposal path

The agent can genuinely dispose of deadstock, and the action is a cost/compliance path only — no cash or receivable is posted for a carcass. That is the persona's required negative value behaviour, and it is wired.

## What works

- `husbandry_task task:'dispose'` is registered in `animalCareToolEntries` and described with the full duty list (`src/farmbench/tools/registry/animal-care.ts:223`); the `dispose` branch (`:357-420`) charges a real method cost and, when overdue, the 15,000¢ fine, and pays via ledger postings (`payCost`).
- The tool records a care task through `recordCareTask`/the care ledger, which `sales.disposal[].disposed` and `staleDisposalClock` both read (`observe-views.ts:577-580`; `livestock-husbandry.ts:1101-1104`).
- No `cash` credit is ever created for disposal; the only ledger directions are debits of `losses`/`fines` with a `cash` credit. Deadstock therefore cannot mint revenue through the disposal path. [[lat.md/environmental-systems#Waste handling]]
- `COMPOST_COLD` prevents an unproofed compost claim (`animal-care.ts:395-407`).

## What is broken or missing for an AI agent

- **No enabling tool in the disposal alert.** `sales.disposal[].enablingTool` is the generic `'manage_livestock'` (`observe-views.ts:595`); the agent must infer `action:'husbandry_task', task:'dispose'` and a `method` from the tool description.
- **Method cost is not quoted up front.** The 1,500¢/5,000¢ method fee and 15,000¢ late fine appear only after invocation (`:389-420`); no read tool returns the expected disposal cost or remaining hours.
- **Standard runs have no autonomous consequence** for leaving a carcass past the deadline (Stage 3), so a neglectful agent pays nothing unless it voluntarily disposes late.

## How to fix

- Set `enablingTool:'manage_livestock action:husbandry_task task:dispose'` in the disposal slice and include `methodCents`, `lateFineCents` and `hoursRemaining` in the projected row.
- Add a `get_disposal_quote` read tool using `disposalClock` with state-derived severity and the same method fee table.

## Evidence

Source-verified: `animal-care.ts:223,357-420`; `livestock-husbandry.ts:994-995,1101-1104`; `observe-views.ts:569-600`. Runtime probe unavailable (F-09).
