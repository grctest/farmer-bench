# Payback

## Does `energyPaybackYears` reflect real economics?

Partly. Before any settlement, `energyPaybackYears` returns the published
catalog advisory:

```text
solar: 900,000c capital / 120,000c annual revenue = 7.5 years
wind:  1,400,000c / 160,000c = 8.75 years
```

After a site has settled, the function switches to the metered path: it reads
`site.lastSettledKwhGenerated`, scales by the current condition factor,
applies the 50% export split, the 8c tariffs and the contracted floor, and
divides `site.capitalCents` by the resulting annual revenue. This is real
metered payback, not a flat constant.

The seed-1 probe showed the change:

| Moment | `energyEconomics.solar.paybackYears` |
|---|---:|
| Before settlement (and `get_observation.energyQuotes`) | 7.5 |
| After day-365 settlement | 6.43 |

## One-season reality

The capital basis is $9,000 per acre. The best probe (seed 1, drought regime)
generated $1,399.76 of cash in the 365-day season, or 15.6% of capital. The
worst seed tested (seed 5, cool) generated $994.64, or 11.1%. Even at the
published $1,200/acre contract, one season recovers only 13.3% of capital.

`energyNavDeltaCentsPerAcre('solar')` prices resale at 60% of capital and a
10% decommission liability against the published annual revenue:
`540,000 + 120,000 − 900,000 − 90,000 = −330,000c` per acre. The runtime NAV
probe on 1 acre measured:

- opening NAV $221,377.00;
- immediately after conversion −$4,500;
- after settlement and export +$1,399.76;
- net terminal NAV effect ≈ −$3,100 for the season (before unrelated lease
  proration).

So the capital does **not** genuinely pay back over a 365-day season. It is a
multi-year asset (`horizon: 'multi-year'`), which the benchmark does not
have.

## What works

- The post-settlement payback is genuinely resource- and condition-priced
  (`source-verified`, `runtime-probed`).
- `get_enterprise_status` calls `energyPaybackYears(technology, site, condition)`
  so the live site read reflects condition (`source-verified`).
- The conversion result and `energyEconomics` both expose the advisory payback
  and a negative `navDeltaCents`, so a careful agent can see the economics
  before committing.

## What is weak or missing

1. **The per-call payback is not labelled as advisory.** `convert_field_to_energy`
   returns `paybackYears: 7.5` and `get_observation.energyQuotes` publishes
   `paybackYears: 7.5`; neither says `basis: 'catalog'` while the post-settlement
   value uses metered output. An agent cannot tell which kind of number it has.
   - Source: `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears`,
     `#energyConversionQuote`; `src/farmbench/engine/observe.ts`.
2. **The payback and the benchmark horizon disagree by design.** The published
   7.5-year payback is far longer than the 365-day season; a NAV-maximising
   agent is told to spend $9,000 to reduce NAV by ~$3,100. This is a
   product/lens mismatch, not a math bug. The `lat.md` docs state the
   multi-year horizon, but the prompt asks for a profitable season.
   - Source: `ENERGY_ECONOMICS` at
     `src/farmbench/engine/diversified-enterprises.ts`.
3. **The floor path can mask a zero-output site.** If a site is completely
   failed (`kwhGenerated = 0`), the contracted floor is still paid on the
   non-export allocation (`annualRevenue * 0.4 * 0.5`); this is intentional
   ("a failed site out-earned a barely-working one" was fixed), but the
   payback helper then reports a lower payback than generation would imply.
   This is documented contract behavior rather than a wiring defect.
   - Source: `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`
     (`floorCents`).

## Evidence

- `runtime-probed`: seed-1 payback before (7.5) and after (6.43 adjustment);
  1-acre NAV before/after conversion and settlement.
- `source-verified`: `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears`,
  `#energyConversionQuote`, `#energyNavDeltaCentsPerAcre`,
  `#ENERGY_CONTRACTED_FLOOR_SHARE`, `#DIVERSIFIED_RESALE_SHARE`,
  `#DIVERSIFIED_DECOMMISSION_SHARE`.
- `doc-derived`: `lat.md/enterprise-economics.md` ("Diversified enterprises",
  "Energy lifecycle"), `lat.md/weather.md`.
