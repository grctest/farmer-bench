# Stage 6 - Manure and compliance

Goal: MMP status, field application, storage, compost, waste and dead-stock duties, setbacks, winter bans and Night fees reconcile.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_mmp_status`, `apply_manure`, `manage_manure register/status/haul/sell/pile/turn/apply`, waste/dead-stock tools | committed-artifact |
| Reachable | pass | manure domain activates on a filed MMP `initialFiledAt`; application validates profile and units | committed-artifact |
| Executed | pass | `apply_manure` handler validates `hours_to_incorporation` before writing soil nutrients, balances or compliance records | committed-artifact |
| Effective | **partial** | setbacks and winter bans bite, but synthetic-NMP threshold enforcement is published as disabled (`src/farmbench/engine/manure-management.ts#syntheticNmpThresholdEnforcementStatus` -> `'disabled'`) | committed-artifact |
| Observable / recoverable | pass | `applicationRules` is a display-only projection of the same authorities; overflow/reconciliation alerts with enabling tools | committed-artifact |
| Settled / durable | pass | `assertManureApplicationRecords` enforces nutrient accounting and `assertManureStorageMassConservation` reconciles facility levels within 1 kg | committed-artifact |

## Trace

- Tools: `get_mmp_status`, `apply_manure`, `manage_manure`, `collect_waste`, `contain_spill`.
- Owner symbols: `manure-management.ts#manureManagementStatus`, `manure-application.ts#manureSetbackCheck`, `#manureWinterSpreadAssessment`, `manure-storage.ts#advanceManureStorageNight`, `src/farmbench/tools/registry/manure.ts#manureToolEntries`.
- Night caller: `finance-night` obligations and the manure/storage Night pass.
- Invariants: `state/manure-invariants.ts#assertManureApplicationRecords`, `#assertManureStorageMassConservation`.
- Ledger: MMP fees, waste duties, penalties.

## Findings

- **COW-04 (Medium)** synthetic-NMP enforcement remains disabled; the status is disclosed (resolved half) but the rule does not bite. See `findings-and-fixes.md`.
