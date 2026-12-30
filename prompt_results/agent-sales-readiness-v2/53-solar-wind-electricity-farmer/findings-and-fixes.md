# Findings and fixes

Re-derived on 2026-12-29 from current `src/` + fixed-seed dispatcher probes for
`prompts/sales-prompts/53-solar-wind-electricity-farmer.md`.

No dead or advisory-only energy seam was found: `energy` revenue reaches cash
via `settleEnergyContracts` from a weather-derived kWh meter, so the prompt's
suspected "flat annual figure regardless of `dailyWeather`" is **not**
reproduced. The findings below are reporting and calibration gaps.

Evidence conventions:

- `[runtime-probed]` = `probes/probe-energy-loop.seed1.ts` /
  `probes/probe-energy-loop.seed1.out` (seed 1).
- `[source-verified]` = traced live caller chain in `src/`.

---

## F-53-1 (Medium) — Settled `revenueCents` omits the export leg; quote covers both

**Evidence:** `[runtime-probed]` + `[source-verified]`.

- The orientation quote publishes `annualRevenueCents: 120000` per acre of
  solar.
- `settle_energy_contracts` returns `revenueCents: 69984` on seed 1 (the
  contracted on-farm share only) and routes the remaining 8,749 kWh to the
  power-export meter, which pays another `69992` through `sell_power_export`
  (8c/kWh). Total seed-1 energy cash is `139,976`.
- Seed 2: contracted `59888`, export `59896`, total `119,784`.
- Because `revenueCents` is the headline return field and is ~42% below the
  quoted `annualRevenueCents`, an agent that does not read `exportKwh`, the
  export meter and `sell_power_export` will conclude the contract
  under-settled. The engine is correct; the reporting is split.
- The automatic year-end Night pass avoids the gap by calling
  `settlePowerExport` after `settleEnergyContracts` (probe `autoNightPass`
  `otherIncome: 104176` for a 1-acre wind site = contracted + export).

**Impact:** misleading reconciliation / agent judgement about whether the
energy lever met its advertised revenue. Not a money leak.

**Fix:** in the `settle_energy_contracts` response
(`src/farmbench/tools/registry/diversification.ts:289`) add explicit
`exportCreditCents` and `totalEnergyRevenueCents = revenueCents +
exportCreditCents` to `data` (the value is already computable as
`exportKwh * exportTariffCentsPerKwh`). Optionally surface the same two fields
in `observation.sales.energyExport` (`observe-views.ts:2637`). Keep the two
ledger postings unchanged.

---

## F-53-2 (Medium) — `buildObservation` omits energy contract terms

**Evidence:** `[runtime-probed]` (`contractTermsInObservation: false`).

**What is missing:** `buildObservation` (`src/farmbench/engine/observe.ts:5509`)
surfaces `diversified.energyQuotes` and `weather.solarMj`/`windMs`, but not:
- `ENERGY_CONTRACTED_FLOOR_SHARE` (0.4),
- `ENERGY_GRID_EXPORT_SHARE` (0.5),
- `ENERGY_SETTLEMENT_DAYS` (365),
- `decommissionLiabilityCents`, or
- per-site last-settled state (`lastSettledYearIndex`,
  `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`).

These exist only in `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:460`,
`energySiteStatus`/`energyWeather`).

**Impact:** the prompt's stage 1 expects energy capacity, contract terms and
solar radiation before conversion in orientation. The terms are *reachable*
through another read tool, so this is an orientation-completeness gap, not a
hard block.

**Fix:** extend the `diversified` block in `observe.ts:6380` with a
`contractTerms` object sourced from the same constants
(`contractedFloorShare`, `gridExportShare`, `settlementDueDay`,
`windReferenceMs`) and a bounded `energySiteIds`/`lastSettledYearIndex` entry.
Keep `get_enterprise_status` as the detail read.

---

## F-53-3 (Low) — Conversion payload echoes pre-posting cash

**Evidence:** `[runtime-probed]`.

- `convert_field_to_energy` returned
  `data.cashCents: 10000000` while the returned state's
  `finance.cashCents` was `9100000` after the 900,000c capital debit.
- Source: `convertFieldToEnergy` builds its `data` block from the incoming
  `state.finance.cashCents` (`src/farmbench/engine/diversified-enterprises.ts:823`,
  near the `data:` return) rather than the post-ledger balance.

**Impact:** an agent that reads `cashCents` from the tool result to size the
next purchase will overstate available cash by the capital cost.

**Fix:** in `convertFieldToEnergy`'s return `data`, report
`cashCents: accountBalanceCents(ledger, 'cash')` (or add
`cashAfterCents` and keep `cashCents` explicitly labelled pre-conversion).

---

## F-53-4 (Low) — `revenueCents` accepted then silently ignored

**Evidence:** `[runtime-probed]` (`settle_energy_contracts` with
`{revenueCents: 1}` returned `OK`, settled the engine value, and reported no
`ignoredArgs`).

- Price-shaped arguments that are not in `PRICE_ARGS_USED_BY_TOOL` are echoed
  in `ignoredArgs` by `assertSourceDerivedArgs`
  (`src/farmbench/runner/dispatcher.ts:164`) only when the key is in
  `REJECTED_PRICE_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:941`).
- `priceCents` was correctly flagged (`ignoredArgs: ["priceCents"]`), and
  `priceCentsPerKwh`/`buyCentsPerKwh` were rejected at schema validation
  (`VALIDATION_ERROR`). `revenueCents` is enumerated in the closed fallback key
  list for the tool, so it is accepted and dropped without disclosure.

**Impact:** no value override is possible (engine truth is used), but the
"caller-supplied figure is disclosed as ignored" contract is bypassed for
`revenueCents`.

**Fix:** add `revenueCents` (and any other energy-money aliases) to
`REJECTED_PRICE_ARG_KEYS`, or remove it from the generated fallback key list
for `settle_energy_contracts` so the schema rejects it.

---

## F-53-5 (Low / design note) — No scheduled end-of-life; decommission is divestiture-only

**Evidence:** `[runtime-probed]` + `[source-verified]`.

- `convertFieldToEnergy` (`:823`) books 10% of capital to
  `accounts_payable` under a `decommission-book:` once key; NAV reads that
  payable.
- `retireDiversifiedEnterprise` (`:1640`) is the only discharge path: our
  probe showed `decommissionCashPaidCents: 90000`, cash delta `+450000`
  (540,000 proceeds − 90,000 discharge), and `accounts_payable` back to 0.
- No lifecycle/age trigger calls retirement automatically. Structures wear
  0.5%/30 days (`finance/structure-wear-night.ts`) and derate generation, but
  never force the end-of-life debit.

**Impact:** the liability is real, not advisory; an agent that never calls
`retire_enterprise` carries the payable into NAV at season end. The prompt's
"at end of life" question is answered only if "end of life" is interpreted as
divestiture.

**Fix (if an EOL mechanic is intended):** add a published
`ENERGY_LIFETIME_YEARS` and a Night check that auto-retires a site past life
with the same `decommission-discharge:` once key and `INSUFFICIENT_FUNDS`
refusal; otherwise document explicitly that decommission settles on
divestiture only (the current `lat.md` wording is already consistent with
dispensing on retirement).

---

## Non-findings verified (so they are not re-broken)

- `ENERGY_ECONOMICS` is live: read by `energyConversionQuote`,
  `convertFieldToEnergy`, `energyPaybackYears`, `observe.ts` quotes and
  `get_enterprise_status`.
- `settleEnergyContracts` posts balanced `cash`/`other_income` entries and
  stamps `lastSettledYearIndex`/`lastSettledSolarMjTotal`; a replay returns
  `ALREADY_SETTLED`.
- The year-end Night pass (`systems.ts:146`, `settleEnergyAtYearEndNight`)
  settles without a manual tool call and emits `ENERGY_AUTO_SETTLED`.
- Caller price rejection works for `priceCents` (disclosed) and
  `priceCentsPerKwh` (rejected at schema validation).
- Export share is never double-paid: the settlement credits the export meter,
  and `sell_power_export` settles that meter once (probe: 8,749 kWh @ 8c =
  69,992c; meter back to 0).
- `creditStandalonePowerSurplus` is intentionally advisory-only and has no
  posting caller, matching `lat.md/enterprise-economics.md`.

