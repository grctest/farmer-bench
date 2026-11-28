# Stage 5 — Export

`haulManure` mints an already-settled lot; bulk sale retires it without a second credit. **Works.** [source-verified]

- `haulManure` debits facility stock, charges freight via `freightCostCents`, credits revenue through `pay(..., revenueCents)` and, when `sell=true`, appends an inventory lot with `productId:'manure'`, `valueCents: revenueCents` and `saleSettled: true` — `src/farmbench/engine/manure-storage.ts:592-688`. Hauls are capped per year via `haulsForYear`/`MAX_MANURE_HAULS` (`:578-585`).
- Live tool: `manage_manure action:haul|sell` resolves the price from catalog or `MANURE_PROVISIONAL_CENTS_PER_KG` and calls `haulManure` — `src/farmbench/tools/registry/manure-storage.ts:105-145`.
- At-most-once retirement: `src/farmbench/tools/registry/manure.ts:49-79` checks `lot.saleSettled === true`, zeros `quantity/valueCents` and returns `revenueCents: 0`; a repeat returns `ALREADY_SETTLED`. [source-verified]
- Design intent: `lat.md/environmental-systems.md#Manure storage and valorization` documents the already-settled lot. [committed-artifact]

Verdict: no double credit, no mint; single-writer invariant holds.
