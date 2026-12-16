# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** A live-head sale posts cash, reduces herd head and book value, possibly removes transport mortality, and updates `livestock_buyer` standing in the same call (`registry-livestock.ts:2918-3000`), so cash, NAV and standing all move in-season.
- **source-verified** The engine cull value, not a caller price, is the revenue authority, and gates can block the sale first.
- **committed-artifact** `lat.md/livestock.md#Dairy and processing` documents the cull outlets and the transport adjustment; `lat.md/livestock-systems.md` documents the gate chain.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the value flow is traced from the handler.
- **source-verified** No paired lens isolates the cull outlet in the lifecycle drivers.

Verdict: not cosmetic; the engine curve and gates are authoritative.
