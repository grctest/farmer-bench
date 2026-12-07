# Stage 1 - Orientation

Are inventory, daily need, cover, reported deficiency flags, BCS trend and copper band visible without implying a diagnosis the engine cannot make?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `assess_mineral_status`, `get_herd_status`, `get_welfare_report`, `track_condition` |
| Reachable | Pass | reads |
| Executed | Pass | live handlers |
| Effective | Pass | values derive from persisted herd state |
| Observable/recoverable | Pass | readout includes minerals/balance |
| Settled/durable | n/a | read (with derived-flag write, see MN-02) |
| Repeatable | Pass | deterministic |

## Trace

- **Tool/schema:** `assess_mineral_status`; herd status; welfare report; `track_condition`.
- **Registration/availability:** `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` (`assess_mineral_status`); `registry-livestock.ts#manageLivestock`; foundation/animal-care registries.
- **Handler:** `assess_mineral_status` is aliased to `deficienciesFollowup` (`registry-livestock-followups.ts:1535`).
- **Engine mutation:** writes state-derived deficiency flags (see MN-02).
- **Scheduler/Night caller:** `applyMineralTick` on Night.
- **Persisted state/invariants:** `herd.minerals` (`inventoryKg`, `deficiencyFlags`).
- **Observation/alert:** `w3ReadToolEntries` publishes `reportedDeficiencyFlags` and `severityFromReportedFlags`.
- **Ledger/NAV:** none.
- **Source symbols:** `src/farmbench/engine/livestock-nutrition.ts#mineralStatus` (`:186`), `#mineralBalanceReport` (`:317`), `#deriveMineralDeficiencies` (`:257`); `src/farmbench/tools/registry/w3-read-tools.ts` (`:526-527`).
- **Evidence class:** source-verified.

## Assessment

Supported. The readout reports inventory, daily need, cover, flags and severity from persisted state. It does not claim a laboratory diagnosis; flags are rule-derived (`minerals low`, `low condition`, `poor health`).
