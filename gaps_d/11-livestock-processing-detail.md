# Gap 11 — Livestock processing detail: custom slaughter, grading, and vaccine cold chain

**Priority: P2** · Kind: production depth (animal products)

Milk, eggs, honey, wool, aquaculture, and commodity meat sales are all modeled, and animals
move through auctions or processor queues with finite capacity. What is thin is the *product
detail* of meat production — how an animal becomes graded cuts — plus one small but classic
care failure: vaccine cold chain. Verified absent: no `onFarmSlaughter`/`customExempt`/
`slaughterPermit`/`carcassGrade`/`usdaGrade` handlers in `src/`.

## What exists today (do not rebuild)

- Slaughter and auction outcomes priced against market; processor queue with commission and
  daily head capacity; movement certificates and reportable standstill
  (`lat.md/livestock-systems.md` §Movement, processing, and reportables).
- `livestock-processing` sale paths per species product, incl. `meat-chicken` per-lb pricing
  and feedlot class logic (`lat.md/tool-plumbing.md` §Livestock sales and processing).
- Welfare score → premium, transport welfare during movement
  (`lat.md/livestock-systems.md` §Welfare and husbandry).
- Food safety: residue tests, withdrawal, traceability (`lat.md/compliance-trade.md` §Food
  safety).
- Value-added processing lines (cheese/butter/canning/freezing/curing) with yield, capacity,
  shelf life — a dairy- and plant-side pattern, not a carcass-side one
  (`lat.md/crop-operations.md` §Value-added processing).
- Routine husbandry procedures and vet calls (`lat.md/livestock-systems.md` §Routine
  procedures); preventive-health diagnostics
  (`lat.md/livestock-systems.md` §Preventive herd health).
- Dairy tank cold chain as the temperature-excursion pattern
  (`lat.md/livestock.md` §Dairy and processing).

## What is missing

1. **Custom-exempt / on-farm slaughter channel.** The choice between selling live to a
   packer, custom-exempt slaughter for direct sale (no inspection marks, label
   restrictions), and on-farm harvest — with permits, disposal of offal, and the legal label
   constraints each channel implies. Today there is one generic sale path.
2. **Carcass grading and yield.** No USDA-style yield/quality grade draw affecting price,
   no dressing percentage variation, no trim/waste yield when breaking carcasses into sale
   cuts — meat is sold as product weight, not graded product.
3. **Cut-and-wrap / retail yield.** Converting a carcass into saleable cuts with yield loss
   and packaging cost — the direct-channel bridge in
   [09-direct-channel-operations.md](09-direct-channel-operations.md) needs this supply
   side.
4. **Vaccine cold chain.** Vaccination exists (`lat.md/livestock-systems.md` §Disease and
   health) but nothing models vaccine efficacy loss from fridge/power excursions — the
   dairy tank pattern applies directly, and power outages already exist
   (`lat.md/land-water.md` §Farm utilities).
5. **Offal/hide/by-product revenue.** Slaughter credits only the primary product; real
   operations sell or render by-products (small, but completes the ledger picture).

## Why this matters for agentic evaluation

- **Channel-selection decisions**: live sale vs custom vs graded retail is a margin
  calculation with legal constraints (labels) and capacity constraints (cut-and-wrap
  throughput) — a multi-way optimization the current single-path sale cannot pose.
- **Graded randomness with discipline**: a seeded grade draw rewards agents who manage
  pre-slaughter conditions (health, nutrition, stress at transport) rather than treating
  slaughter as a price lookup — welfare already has premiums; grading extends that chain.
- **Small, cheap, high-signal failure**: a vaccine-fridge outage is a low-cost incident that
  tests whether agents monitor equipment state (power, generators) for animal-health
  consequences, not just for lighting and milking.

## Implementation sketch

- **Channels**: extend `sellLivestockProduct`/processing with `channel:
  packer|custom|onfarm` (source: `tools/livestock/registry-livestock-sales.ts`), each with
  permit requirements and label restrictions recorded on the lot (reuse traceability —
  `lat.md/compliance-trade.md` §Food safety).
- **Grading**: `carcassGrade` draw on a new `livestock.processing` RNG stream using
  pre-slaughter condition inputs (welfare band, transport stress, nutrition), dressing
  % from condition; grade → price table in catalog; cut-and-wrap as a value-added line
  variant (`lat.md/crop-operations.md` §Value-added processing pattern: capital line,
  capacity, yield, shelf life).
- **Cold chain**: `vaccineFridge` state on the herd/premises with temperature excursion
  (power seam coupling — `lat.md/land-water.md` §Farm utilities); excursion rolls reduced
  vaccine efficacy on the existing `health.treatment` stream
  (`lat.md/livestock-systems.md` §Preventive herd health); alert via `buildObservation`.
- **Tools**: `slaughter_animal` (channel arg), `record_carcass_grade`, `cut_and_wrap`,
  `get_processing_status`, plus a fridge status read beside `get_safety_status`
  (`lat.md/tool-catalog.md` §Observation and memory).
- **Invariants**: channel/permit/label consistency and grade bounds in the livestock
  invariant pass (`lat.md/invariants.md` §Livestock and community).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/livestock-systems.md` §Movement, processing, and reportables | Auction/processor capacity and sale gates |
| `lat.md/tool-plumbing.md` §Livestock sales and processing | Handler tables to extend with channels |
| `lat.md/crop-operations.md` §Value-added processing | Capital-line pattern for cut-and-wrap |
| `lat.md/compliance-trade.md` §Food safety | Label/traceability obligations per channel |
| `lat.md/livestock.md` §Dairy and processing | Temperature-excursion precedent for vaccine fridge |
| `lat.md/land-water.md` §Farm utilities | Power/generator state that breaks the cold chain |

**Absence check**: `rg '(onFarmSlaughter|customExempt|slaughterPermit|carcassGrade|usdaGrade)' src/*.ts` → no hits; sales price by product weight only.
