# Stage 7 — Sale settlement

## Scope

Call the machine sale tool; confirm the engine-derived quote is authoritative and
a caller-supplied price is rejected.

## Verdict

**Works — the engine quote is authoritative and caller prices are ignored (and
unknown keys fail validation).**

`sell_machine` (`src/farmbench/tools/registry/machinery.ts`, order 45):

- Computes `grossCents = machineSaleQuoteCents(machine, state.clock)` itself.
- Nets `auctionSettlement(grossCents)` (3% commission + 15,000c transport).
- Posts cash, credits `equipment`, books `other_income` gain or
  `equipment_disposal_loss`.
- Removes the machine and closes any open auction listing.
- Collects caller price labels in `IGNORED_SELL_MACHINE_PRICE_KEYS` and echoes
  them in `ignoredArgs`.

Seed-1 probe (`chisel_plow_12ft`, condition 60, resale 450,000c):

- `sell_machine { machineId, priceCents: 999999999 }` → `code: OK`,
  `ignoredArgs: ["priceCents"]`, `grossCents: 450000`, `proceedsCents: 421500`.
- Adding an unknown `proceedsCents` key returned `VALIDATION_ERROR` — the schema
  rejects unknown arguments rather than silently accepting them.
- Settlement: cash +421,500c, machinery bucket −450,000c, NAV −28,500c (exactly
  commission 13,500c + transport 15,000c). The machine is removed.

Guard rails confirmed in source: `LEASED_MACHINE`, pledged-lien
`SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` for bound work orders and herds,
sprayer hygiene preconditions.

## What works

- Engine-derived quote is the only price used; caller prices are ignored.
- Cash, asset removal, and NAV all move consistently.
- "Buy high, sell low" friction is real (commission + transport + haircut).

## What is broken

- Direct-sale quote double-counts engine hours via the age proxy (see stage 2), so
  the settlement price for a high-hour machine is much lower than the auction
  path would give for the same machine.
- Opening-fleet machines have no `equipment` ledger balance, so
  `machineBookValueCents` caps book at 0 and the entire proceeds book as
  `other_income` gain with no `equipment` credit (same defect class as the
  machinery-auction audit).
- `ageYears` advertised in the response is `machineAgeYearsAt(machine, clock)`
  (0 for most unstamped machines), while the quote it was derived from used the
  hours proxy — the response's `ageYears: 0` does not describe the price.

## Fixes

- Align the direct-sale age input with the auction path (0 when unstamped) as in
  stage 2.
- Seed an `equipment` ledger balance for opening-fleet machines in
  `scenario.ts`, or book opening-fleet disposals as a gain only after a matching
  opening basis.
- Report the actual `ageYears` used to price the quote in the response.

## Evidence

| Claim | Evidence |
|---|---|
| Caller `priceCents` ignored | `runtime-probed` (`--seed 1`) — `ignoredArgs: ["priceCents"]` |
| Unknown price key rejected | `runtime-probed` (`--seed 1`) — `VALIDATION_ERROR` |
| Engine quote gross 450,000 / proceeds 421,500 | `runtime-probed` (`--seed 1`) |
| Cash +421,500, machinery −450,000, NAV −28,500 | `runtime-probed` (`--seed 1`) |
| Guard rails | `source-verified` — `sell_machine` handler |
