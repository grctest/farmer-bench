# Stage 4 — Aeration and equilibrium (grain dry-down and moisture farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

Aeration uses engine-marked weather humidity and persisted metadata; advisory `estimate` is distinct from mutation and unsupported profiles fail. Two Low seams remain: an uncalled caller-RH helper (V31-01) and a doc/helper precedence contradiction (V31-03).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `manage_storage action=aerate` (M/A/E) | `storage.ts#manage_storage:1506` / `aerateStorage:983` | source-verified |
| Aeration equilibrium | `drying.ts#aerateGrainLot:1228` / `#aerationEquilibriumMoisturePct:642` | source-verified |
| Weather humidity authority | `storage-logistics.ts#storageAirForDay:213-243` (`void overrides` :234) | source-verified |
| Uncalled helper | `harvest-moisture.ts#resolveAerationHumidity:323` | source-verified |

## Complete trace

- **Public tool/action & schema:** `aerate` action with lot/airflow/exchange args, M/A/E.
- **Registration & availability:** `storage.ts#storageToolEntries`; gated by lot inventory.
- **Handler:** `aerateStorage` accepts caller airflow/exchange but resolves RH from `storageAirForDay({}, storageWeather(state, seed))` (`:983`); caller RH ignored.
- **Engine mutation:** `aerateGrainLot` persists equilibrium moisture metadata; fan cost posted.
- **Scheduler/Night caller:** n/a (synchronous, with Night risk follow-up).
- **Persisted state/invariants:** lot metadata persists; safe-storage decisions use persisted equilibrium.
- **Observation/alert:** `get_storage_status` discloses equilibrium/risk.
- **Ledger/NAV settlement:** fan cost posts once.
- **Exact source symbols:** `storage.ts#aerateStorage`, `drying.ts#aerateGrainLot/#aerationEquilibriumMoisturePct`, `storage-logistics.ts#storageAirForDay`.

**Findings:** V31-01 (Low) — `resolveAerationHumidity` uncalled; V31-03 (Low) — docs imply caller RH precedence while live path ignores overrides. Live behavior itself is source-supported and caller-safe.
