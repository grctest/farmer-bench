# Stage 1 - Identity and economics

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is `solar` a catalog-backed energy technology with the published per-acre economics and meter profile, a bounded record set, and a state-derived public readout?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `convert_field_to_energy` (`markets`, phase `M/A/E`), `settle_energy_contracts` (`M/A/E`), `sell_power_export` / alias `settle_power_export` (`M/A/E`), `get_enterprise_status` (phase `*`), `get_power_status` (`operations`, phase `*`), `retire_enterprise` (`M/A/E`). |
| Exact schema | `convert_field_to_energy` has a hand-written closed schema (`technology` enum from `ENERGY_TECHNOLOGIES`, `fieldId`/`field_id` required-alternative, `acres`, `dry_run`). The other entries are schema-less and get the generated fallback narrowed by `mutationToolArgKeys`/`readToolArgKeys`. |
| Registration / availability | One entry each in `diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts:148`) and `operationsToolEntries`; no `available` predicate or `prerequisite` domain, so they are provider-visible whenever the phase is open (`availableToolsForState`). |
| Handler | `convertFieldToEnergy` via the entry at `diversification.ts:188`; `settleEnergyContracts` at `:259`; `settlePowerExportTool` at `:99`; status reads at `:421`; `retireDiversifiedEnterprise` at `:641`; `get_power_status` handler at `operations.ts:874`. |
| Engine mutation | `ENERGY_TECHNOLOGIES = ['solar','wind']`, `ENERGY_ECONOMICS.solar = { capitalCentsPerAcre: 900_000, annualRevenueCentsPerAcre: 120_000 }`, `ENERGY_METER_PROFILES.solar = { capacityKwPerAcre: 12, performanceRatio: 0.8 }` (`src/farmbench/engine/diversified-enterprises.ts:82`, `:86`, `:97`). |
| Bounds | `MAX_ENERGY_SITES = 20` (`:259`), enforced at conversion (`:662`) and re-checked by `assertDiversifiedState` (`src/farmbench/engine/state/invariants-extra.ts:250`). |
| Persisted state / invariants | `EnergySite` rows on `extendedSystems.diversified.energySites` with `capacityKw`, `performanceRatio`, settlement history, decommission liability; each also has a `structures[]` record with the same id. |
| Observation / alert | `get_enterprise_status` publishes `energyEconomics` (capital, revenue, payback, `navDeltaCentsPerAcre`), `energySiteStatus[]` per site, and `energyWeather`; `get_power_status` publishes the export quote, grid share and settlement day. |
| Ledger / NAV | Capital debits `equipment` and credits `cash`; the structure enters the `structures` NAV bucket at 60% of capital via `DIVERSIFIED_RESALE_SHARE`; the decommission payable enters obligations. |
| Exact source symbols | `ENERGY_TECHNOLOGIES`, `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`, `MAX_ENERGY_SITES`, `isEnergyTechnology`, `energyPaybackYears`, `energyNavDeltaCentsPerAcre`. |

## Trace

1. `convert_field_to_energy` validates `technology` with `isEnergyTechnology` (`diversification.ts:231`) before the engine sees it, so a non-published technology is a `VALIDATION_ERROR`, not a partial conversion.
2. The engine indexes the technology in `ENERGY_ECONOMICS` (`diversified-enterprises.ts:646`) and uses `ENERGY_METER_PROFILES[technology]` for capacity and PR at `:697-700`.
3. `get_enterprise_status` derives the status rows from the persisted site and structure records (`diversification.ts:476-504`): condition comes from the backing structure, capacity and PR from the site (falling back to the catalog profile), and the floor/export shares from the published constants.
4. `get_power_status` reports `power`, `available` (`powerAvailable`), generator fields, the low-reserve alert and the state-meter quote (`operations.ts:907-942`).
5. `energyPaybackYears('solar')` = 900,000 / 120,000 = 7.5, published in the status payload.

## What holds

- The technology is catalog-backed and bounded; `solar` is present in all three tables with the prompt's exact values.
- Both read tools exist and expose state-derived values (no caller-supplied economics).
- A site is one record in the site collection and one structure in the NAV structure list; the shared id is the identity across book, NAV and discharge.

## Gaps

- `get_power_status` publishes no per-site capacity, condition or contracted floor; the site identity lives only in `get_enterprise_status`. This is a split surface, not a dead one, so it does not fail the stage (recorded in stage 8).
- `navDeltaCentsPerAcre` is -330,000 for solar (`540,000 + 120,000 - 900,000 - 90,000`), which mixes a one-year revenue into an asset delta; see EN-SOL-05 in `findings-and-fixes.md`.

## Finding links

EN-SOL-05 (Low).
