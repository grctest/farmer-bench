# Stage 7 — Profit

Gate verdict: **Not demonstrated within 365 days** (source-derived arithmetic).

## Evidence matrix

| Flow | Symbol | Cash effect | NAV effect | Evidence |
|---|---|---|---|---|
| Sync protocol | scheduleSyncProtocol 26–38k (advanced-reproduction.ts:48–67) | veterinary/cash at booking | herd head may +1 at birth (aggregate) | source-verified |
| AI service | breedLivestock SEMEN_FEES | veterinary/cash per attempt | — | source-verified |
| Embryo transfer | transferEmbryo 250,000c/attempt (engine:73) | veterinary/cash | +0/1 head at term | source-verified |
| Cull proceeds | auction / sell / processor | cash (auction net of fees) | herd value down by removed book value | source-verified |
| Genetics premium | auction book value adj. | folded into bids | — | source-verified |
| Herd-mode sire projection | sireEpdHerdProjection ×[0.9,1.1] value | — | herd.valueCents basis ±10% at Night publish | source-verified |
| Dairy milk EPD | dairyPeakYieldKgForHerd ±10% | milk sales via tick | — | source-verified |

## Source-derived horizon arithmetic

- **Cattle (cow window 450d age-proxy, 283d gestation):** breed on day 1 →
  calf day 284 (if conception succeeds). The calf cannot reach market
  weight (growth curves: beef market ~18–24 months) inside the season; its
  value realises only as herd book value (head count × valueCents basis —
  newborns add head at unchanged herd valueCents in herd mode:
  `advanceHerdGestation` returns head+litter with no valueCents patch,
  livestock-breeding.ts:307–319; per-head NAV basis *dilutes*).
  Realised genetic gain inside 365d for cattle ≈ auction premium on culling
  *existing* superior adults — a one-off reclassification gain, not
  compounded improvement. ET: expected cost per pregnancy 500,000c
  (250k @ 50%) for a calf whose book value is a share of one herd value —
  cannot pay back in-season by any published cull price
  (DEFAULT_CULL_PRICE sheep 397c/kg×80kg≈32k; beef 233c/kg×600≈140k max
  adult). **ET is strictly loss-making within the horizon at published
  prices** (source-derived bound).
- **Sheep (147d gestation, 240d rebreed-age proxy):** lambs born ≤day ~200
  can reach lamb market weight within horizon in favourable curves;
  genetics premium at auction is the only monetisation (stage 5).
  Sync cost 26–38k c per *herd aggregate* breeding — cheap per head, the
  one plausibly positive leg; but timed AI cannot select a sire (stage 4).
- **Swine (114d):** two litters arithmetically possible only with early
  first farrowing (stage 3); litter accumulator fractional ✓.
- **Costs are per herd-aggregate event** (one breed/sync/ET action acts on
  the whole herd row) — this makes sync/AI fees trivial per head and is
  the persona's best economics, but simultaneously means "selecting
  matings" per sire/dam pair (stage 2) has no per-animal breeding binding:
  the recommendation names damIds that the aggregate breed action ignores.

## Separation

- Technical: all costs post balanced veterinary/cash or cash/income pairs;
  herd value write-down on removal is single-writer (livestock-value seam
  named in prompt, grep-verified usage at depth.ts:419).
- Economic: **not demonstrated**; cattle/ET legs are source-derived
  negative within horizon; sheep/swine sync leg is plausible but unproven
  without runtime (not re-probed). Generic reference profitability does not
  measure this persona.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective — costs live, gains
mostly post-horizon · Observable ✓ · Settled ✓ · Repeatable — second cattle
cycle impossible in-horizon (stage 3) · Economical ✗.
