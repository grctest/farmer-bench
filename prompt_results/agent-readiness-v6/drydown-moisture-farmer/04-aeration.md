# Stage 4 — Aeration and equilibrium

**Gate verdict: functional in source, with one dead helper.** Aeration mutates moisture toward an equilibrium computed from seeded weather, charges a fan cost, persists metadata and ignores caller air labels. `resolveAerationHumidity` is exported but has no production caller.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Public tool/action | `manage_storage action=aerate` (`src/farmbench/tools/registry/storage.ts:1787-1789`) | source-verified |
| Registration/availability | `storage` domain, phase `M/A/E` (`storage.ts:1757`) | source-verified |
| Handler | `aerateStorage` (`storage.ts:1166`), calling `aerateGrainLot` (`drying.ts:1712`) | source-verified |
| Air truth | `storageAirForDay` (`storage-logistics.ts:276`) ignores caller `airTemperatureC`/`relativeHumidityPct` (returns them as `ignoredArgs`, `:298-308`) and prefers seeded daily weather; aeration echoes caller air keys as ignored (`storage.ts:1198-1210`) | source-verified |
| Equilibrium | `aerationEquilibriumMoisturePct` (`drying.ts:809`) and `aeratedMoisturePct` (`:827`) | source-verified |
| Bounds | `AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` (`drying.ts:282`) clamps caller hours (`:1747-1750`); exchange rate bounded 0–1 (`:1737-1739`) | source-verified |
| Mutation | Lot moisture/quantity/value/grade updated and wet clock cleared when safe (`drying.ts:1785-1818`) | source-verified |
| Metadata | `withAerationMetadata` (`storage-logistics.ts:91`) persists the air source and equilibrium (`storage.ts:1187-1192`) | source-verified |
| Fan cost | `AERATION_FAN_COST_CENTS_PER_HOUR = 120` (`storage.ts:146`); `utilities` debit / `cash` credit (`drying.ts:1769-1777`), insufficient cash refuses before mutation | source-verified |
| Failure codes | Missing lot or non-numeric moisture → `VALIDATION_ERROR`; ornamental lot → shared bushel-only code; bad inputs → `VALIDATION_ERROR` (`drying.ts:1723-1746`) | source-verified |
| Observation | `get_storage_status` equilibrium moisture from today's weather (`observability.ts:243-259`) | source-verified |
| Ledger/NAV | Fan cost posted through `postLedgerEntry`; lot value repriced by grade retention ratio (`drying.ts:1791-1795`) | source-verified |
| Advisory vs mutation | `estimate` action (`estimateStorage`) is read-only and returns `UNSAFE_STORAGE` when moisture/capacity unsafe (`storage.ts:1708-1745`); `aerate` mutates | source-verified |
| Gate verdict | Functional in source | source-verified |

## Findings in this stage

- **V31-01 (Low, historical lead re-verified)**: `resolveAerationHumidity` (`harvest-moisture.ts:323`) has no caller anywhere under `src/`; the live aeration path uses `storageAirForDay`. The capability it describes (weather-RH fallback) is implemented, so this is dead-helper drift rather than a missing mechanic.
- Unsupported profiles fail closed: `estimate` returns `GRAIN_HANDLING_PROFILE_UNAVAILABLE` or `NON_GRAIN_STORAGE_PROFILE` with a `store_root_crop` redirect for root crops (`storage.ts:1599-1621`); `store_grain` returns `NON_GRAIN_STORAGE_PROFILE` (`storage.ts:1859-1873`). Recovery path is specific and non-destructive.
