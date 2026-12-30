# 07 — Channel access

**Question:** confirm decertification closes premium channels, not merely relabels them.

## Channel gate

`src/farmbench/tools/registry/market-channels.ts:591–611` runs the `sell_direct` gate: if a
channel declares `requires_certification`, the handler collects
`activeCertifications(state.extendedSystems?.certifications, definitions, clock)` and refuses
with `CERTIFICATION_REQUIRED` unless a definition with that exact id is currently active. The
gate reads the same clock-derived authority as the sale premium, so a suspended claim closes the
channel rather than merely reading as inactive.

Catalog data: `src/farmbench/catalog/data/markets/markets.json` — `food_hub` is the only channel
with `"requires_certification": "local_csa"`.

The read-only channel list `get_market_channels` (`src/farmbench/tools/registry/quotes.ts:282`)
publishes `requires_certification` and `gateSatisfied`, computed from the same
`activeCertifications` list (`quotes.ts:338–356`).

## Seed-1 probe (runtime-probed)

Arm `LOCAL_CSA_PAID` (enrolled `local_csa`, 2 herd-procedure records):

- `get_market_channels`: `food_hub { requires_certification: 'local_csa', gateSatisfied: true }`;
- `sell_direct { channel: 'food_hub', crop: 'corn', quantity: 1614 }` → `OK`,
  `certificationPremiumPct: 12`, `priceCentsPerUnit: 450`, `revenueCents: 726,300`,
  cash delta +714,195c.

Arm `LOCAL_CSA_FAIL` (enrolled `local_csa`, incomplete records, seed-1 night draw fires):

- `get_market_channels` before the audit: `gateSatisfied: true`;
- Night sweep: `status: suspended`, `certification_fraud` fine 50,000c;
- `sell_direct food_hub` → **`CERTIFICATION_REQUIRED`**, cash delta 0.

Arm `BASE` (no certification): `gateSatisfied: false`.

## What this proves

Decertification genuinely closes the premium channel: the `sell_direct` handler refuses the sale
before settlement (`CERTIFICATION_REQUIRED`), not just by a status label.

## Secondary channel facts

- `sell_spot` does not pass an outlet certification (`markets-tool-sell-spot.ts:388`), so
  `local_csa` correctly pays only on channels that declare it (`food_hub`). Other crops can
  still use spot, but earn no `local_csa` premium there.
- `sell_spot` at spot and `settle_elevator` pass the raw catalog definitions, not
  `certificationsWithTransitional` (F5), so a catalog without the transitional row would drop
  the organic_transitional premium on those paths.
- The observation's channel catalogue still omits `requires_certification` (F2), so an agent
  cannot see the gate from `get_observation` — it must call `get_market_channels`.

## Evidence class

- `runtime-probed` (seed 1): `BASE`, `LOCAL_CSA_PAID`, `LOCAL_CSA_FAIL`.
- `source-verified`: `market-channels.ts:591–611` gate; `quotes.ts:338–356` read model;
  `catalog/data/markets/markets.json` `food_hub.requires_certification`.
