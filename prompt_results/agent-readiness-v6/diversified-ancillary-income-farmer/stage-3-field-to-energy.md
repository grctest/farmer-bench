# Stage 3 — Field-to-energy

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`; field eligibility, capital/structure/NAV, crop-development exclusion, weather-derived revenue, once-per-year settlement, decommissioning liability, canonical export tool.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Three registrations; `settle_power_export` is documented alias of canonical `sell_power_export`. | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:250-352`; description at 250 | source-verified | Pass |
| Reachable | Field eligibility and capital gate; energy use blocks crop development. | `diversified-enterprises.ts#convertFieldToEnergy`; `agronomy.ts#createAgronomySystem` | source-verified | Pass |
| Executed | Conversion posts capital/structure and sets field `energyUse`; settlement posts cash from meter truth. | `diversified-enterprises.ts#convertFieldToEnergy` / `#settleEnergyContracts`; `power-system.ts#settlePowerExport` | source-verified | Pass |
| Effective | `powerExportQuoteCents` from state meter/weather; caller price/quantity echoed in `ignoredArgs`. | `power-system.ts#powerExportQuoteCents`; `diversification.ts:254-352` | source-verified | Pass |
| Observable / recoverable | `ALREADY_SETTLED` and decommission liability disclosed. | `diversified-enterprises.ts#settleEnergyContracts`; `diversifiedDecommissionLiabilityCents:397` | source-verified | Pass |
| Settled / durable | Once-per-year settlement; structure and liability in NAV. | `diversification.ts:682-746`; `land-enterprises.ts#landEnterpriseNavBucket` | source-verified | Pass |
| Repeatable / economical | Second-year settlement structurally available; revenue economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** three named tools; alias pair confirmed single settlement path.
- **Registration / availability predicate:** owned/eligible field; capital.
- **Handler:** conversion and settlement call engine functions.
- **Engine mutation:** field energyUse, structure, cash/ledger persisted.
- **Scheduler / Night caller:** none (manual settlement tools); no double settlement via alias.
- **Persisted state / invariants:** unique site/structure ids.
- **Observation / alert:** enabling tools and settlement notices.
- **Ledger / NAV / settlement:** cash posted once; decommission liability recorded.

## Positive path

Convert an eligible field, settle annual contract once, sell metered export; assert no duplicate settlement and correct NAV.

## Negative / guard path

Settle twice or supply caller price; assert `ALREADY_SETTLED` / `ignoredArgs` with unchanged cash.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`. Historical stage analysis above is retained; no runtime probe was run.
