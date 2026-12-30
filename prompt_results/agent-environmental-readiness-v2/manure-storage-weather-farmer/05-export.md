# 05 Export

## Scope

Does `haulManure` mint an already-settled lot that bulk sale retires without a second
credit?

Docs: `lat.md/environmental-systems.md#Manure storage and valorization`,
`lat.md/tool-plumbing.md#Land and manure`.

Source: `src/farmbench/engine/manure-storage.ts#haulManure`,
`src/farmbench/engine/manure-storage.ts#haulsForYear`,
`src/farmbench/tools/registry/manure-storage.ts` (`haul` / `sell` actions),
`src/farmbench/tools/registry/manure.ts` (`sellBulkLot` / `sell_bulk_lot`),
`src/farmbench/engine/freight.ts#freightCostCents`.

## What works (runtime-probed)

On seed 1 with a 10,000 kg stockpile holding 5,000 kg, `manage_manure action=sell`
for 1,000 kg at 5 km returned:

```json
{
  "id": "HAUL-0-1-0",
  "priceCentsPerKg": 2,
  "priceSource": "catalog",
  "freightCents": 925,
  "revenueCents": 2000,
  "netProceedsCents": 1075
}
```

- Cash moved +1,075 c (2,000 c revenue credited at export, 925 c freight debited on
  one truckload), the facility level fell 5,000 → 4,000, and a lot was minted as
  `{ id: "L-MANURE-0-1-0", productId: "manure", quantity: 1000, unit: "kg",
  valueCents: 0, saleSettled: true }`.
- `sell_bulk_lot` on that lot returned `OK` with `revenueCents: 0`, `saleSettled: true`
  and zero cash delta; the lot was set to `quantity: 0, valueCents: 0`. A repeat call
  returned `ALREADY_SETTLED` (`reason: "haul sale already settled"`). No second credit
  is possible.
- `manage_manure action=haul` (no sale) on 500 kg returned `revenueCents: 0`,
  `netProceedsCents: -925`, charged 925 c freight and minted no lot.
- The annual haul cap is live: after 24 `haulManure` records in the same crop year the
  next call returns `RECORD_CAP_EXCEEDED`; `haulsThisYear` in status read 24 and the
  per-year filter (`haulsForYear`) is keyed by `yearIndex`.
- The received price comes from the catalog `manure` product (2 c/kg) when present and
  the provisional 1.2 c/kg otherwise; caller price arguments are not accepted.

## What is broken or missing for an AI agent

**F-11 — the export economics are near-breakeven at the opening scale.** The opening
layer flock produces ~550 kg/year. One 500 kg sale at 5 km nets 75 c against a 2,400 c
pit registration, and the facility's condition wears 0.6% per 30 days. Registering a
storage facility purely to sell the opening flock's manure cannot pay back in the first
year; the agent needs a larger herd or a shorter haul distance. This is a calibration
fact to report, not a wiring bug.

**F-04 (shared) — the sold-lot cash is invisible to the bulk-sale step.** This is
correct (the sale was already settled at export), but an agent that only reads the
`sell_bulk_lot` result sees `revenueCents: 0` and may conclude the manure was worth
nothing. The existing `saleSettled: true` flag and the export's `netProceedsCents`
carry the truth; a status read of the lot or the `manage_manure` result is required.

**No freight-distance guidance in status.** The agent cannot see the freight rate
(185 c/km/load) or the truck payload (22,680 kg) from `manage_manure status`; the
`haul` result does report `freightCents` and `netProceedsCents` after the fact.

## How to fix

- Expose `freightCentsPerKm` and `kgPerLoad` in the `manage_manure status` payload so
  an agent can plan haul batch size before committing.
- Include the settled-lot id and `saleSettled` in the `sell` action's result data
  (currently only `id: HAUL-...`; the lot id is not returned to the agent).
- Optionally add a `haulQuote` dry-run that returns the projected freight and net
  proceeds before debiting.

## Evidence

- `runtime-probed`: `probes/probe-export.seed1.ts` →
  `probes/probe-export.seed1.out`.
- `source-verified`: `haulManure`, `haulsForYear`, `MAX_MANURE_HAULS`, `sellBulkLot`,
  `SettledManureLotState`, `freightCostCents`.
