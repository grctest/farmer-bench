# Stage 5 — Export

**Question:** does `haulManure` mint an already-settled lot that bulk sale retires without a second credit?

**Source-verified — yes.** `src/farmbench/engine/manure-storage.ts#haulManure` (lines 586-682) validates facility, kg, distance, the 24-haul/year cap (`haulsForYear`) and available cash; it computes freight through the shared freight helper, credits revenue through `pay(..., revenueCents)` (which posts `other_income` credit and net cash), debits the facility `levelKg`, and — when `sell` is true — appends an inventory lot with `productId: 'manure'`, `quantity: kg`, `valueCents: revenueCents` and `saleSettled: true` (`SettledManureLotState`, lines 643-671).

The bulk-sale handler `src/farmbench/tools/registry/manure.ts` (lines 49-79) looks up the lot and checks `lot.saleSettled === true` first: it zeroes quantity and value, returns `revenueCents: 0` and `saleSettled: true`, and never reaches the ordinary postLedgerEntry cash credit below it. A repeat then returns `ALREADY_SETTLED`. So the same mass cannot mint cash twice.

The price is state-derived: `registry/manure-storage.ts:110-117` prefers the catalog `manure` product's `base_price` and falls back to `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2`; a caller-supplied price is not accepted. `registerManureFacility` (lines 291-330) similarly prices construction from capacity and debits cash, and `manureFacilityNavValueCents` prices the registered facility in NAV (`scoring.ts`, structures bucket).

**Verdict:** functional and integrity-safe. No finding at this stage; this is the strongest part of the lens. **Optional polish:** echo the settled `lotId` from the `sell` action result (currently `registry/manure-storage.ts:130-138` returns only id/price/freight/revenue/net) so an agent can discover the lot it must retire without a separate inventory read.
