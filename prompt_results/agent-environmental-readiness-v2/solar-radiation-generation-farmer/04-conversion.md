# Conversion

## Does `convert_field_to_energy` make a real state change, and does sunlight change output?

Yes to the state change. The tool is exposed as `convert_field_to_energy`
(`src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`,
order 131, phase `M/A/E`) with a hand-written `inputSchema` carrying
`technology` (enum `solar` | `wind`), `fieldId`/`field_id`, optional `acres`
and `dry_run`. The `acres` schema is present and was exercised in the probe.

On seed 1 at day 1, converting 1 acre of the 40-acre field returned `OK`:

```json
{ "siteId": "ENERGY-0-1", "fieldId": "F-001", "acres": 1,
  "capitalCents": 900000, "annualRevenueCents": 120000,
  "paybackYears": 7.5, "horizon": "multi-year",
  "navDeltaCents": -330000, "decommissionLiabilityCents": 90000 }
```

The engine:

- debits `equipment` and credits `cash` for `capitalCents`,
- books 10% decommission liability to `accounts_payable` (`losses` debit) behind
  a ledger once key,
- adds a structure with 60% resale value (`DIVERSIFIED_RESALE_SHARE`),
- stamps `field.energyUse = { technology, installedYearIndex, installedDay }`,
- refuses a field with a crop stand (`FIELD_HAS_CROP`, enabling
  `terminate_crop`), another enterprise / pasture / intercrop / aquaculture
  occupancy (`FIELD_OCCUPIED`), or an existing `energyUse`
  (`ALREADY_CONVERTED`); it checks cash (`INSUFFICIENT_FUNDS` with
  `minStageAcres: 1`), the 20-site cap, and the booking once keys.

Solar *output* is not computed at conversion time; it is priced later from the
actual seeded radiation. The probe proves the wiring: the same 1-acre site
settled 17,497 kWh on seed 1 (drought) vs 12,433 kWh on seed 5 (cool), a
40.7% difference driven by the 6,561.5 vs 4,662.5 MJ/m² season totals. So the
conversion does not lock in a flat contract independent of sunlight.

## What works

- Real balance-sheet mutation, real NAV structure, real ledger once keys
  (`source-verified`, `runtime-probed`).
- `energyUse` stops crop use and is enforced across the agronomy, transplant,
  animal-enterprise and work-order paths (`source-verified`).
- Staged conversion is genuinely available: `ENERGY_MIN_STAGE_ACRES = 1`
  allows a $9,000 purchase where the full 40-acre field costs $360,000.
- The conversion result exposes the multi-year horizon and NAV delta, so a
  careful agent is warned (`horizon: "multi-year"`, `navDeltaCents`).

## What is broken or missing

1. **Mid-season conversions are credited with the wrong solar window.**
   `settleEnergyContracts` sums the whole 365-day season solar total (passed
   from the tool) and then multiplies by `operatingFraction =
   (365 - installedDay + 1) / 365`. It does not sum the days the site actually
   operated. For a late installation this over-credits solar: on seed 1 a
   day-300 installation is credited 18.1% of the annual solar when days
   300–365 are only 13.3% (1.36×), and day 330 is 9.9% vs 6.4% (1.54×); a
   day-100 installation is under-credited by ~7.0%.
   - Source: `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`
     (`operatingFraction` and `resourceKwh`);
     `src/farmbench/tools/registry/diversification.ts` (`settle_energy_contracts`
     handler sums days 1..365 via `energySeasonSolarMjTotal`).
2. **The full-field quote hides the staged option.** `energyConversionQuote`
   defaults `requested = fieldAcres`; `get_observation.energyQuotes` never
   passes `acres` and never publishes `ENERGY_MIN_STAGE_ACRES`. An agent with
   $100,000 sees `affordable: false` on the 40-acre quote and may not discover
   the 1-acre path until it calls the tool and gets a failure.
   - Source: `src/farmbench/engine/diversified-enterprises.ts#energyConversionQuote`,
     `src/farmbench/engine/observe.ts` (`energyQuotes`).
3. **`get_field_status` does not show the `energyUse` seam.** After a
   successful conversion, a `get_field_status` row still has no `energyUse`
   (or site id), so the field-level confirm step is missing.
   - Source: `src/farmbench/tools/registry/observability.ts#getFieldStatus`.
4. **The crop-use gate is tool-path dependent.** `plant_field` on the
   converted field was stopped by the frost gate (`FROST_RISK`, not an energy
   refusal) before reaching the `energyUse` check; the actual crop-use stop
   lives in the work-order/scheduler path. The crop block is present in source
   (`registry-work-orders.ts`, `agronomy.ts`, `transplants.ts`), but the
   direct tool pre-check does not name it. An agent that overrides frost may
   get a later, less clear refusal.
   - Source: `src/farmbench/tools/registry-work-orders.ts`,
     `src/farmbench/engine/agronomy.ts` (`field.energyUse !== undefined`).

## Evidence

- `runtime-probed`: seed 1 `convert_field_to_energy` with `acres: 1` and
  `acres: 40`; error `INSUFFICIENT_FUNDS`; post-conversion `get_field_status`;
  settlement kWh on seeds 1 and 5; crop attempt on converted field.
- `source-verified`: `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`,
  `#energyConversionQuote`, `#energyNavDeltaCentsPerAcre`,
  `#ENERGY_MIN_STAGE_ACRES`; `src/farmbench/tools/registry/diversification.ts`;
  `src/farmbench/engine/state/field-state.ts` (`energyUse`).
- `doc-derived`: `lat.md/enterprise-economics.md` ("Diversified enterprises",
  "Energy lifecycle"), `lat.md/weather.md`.
