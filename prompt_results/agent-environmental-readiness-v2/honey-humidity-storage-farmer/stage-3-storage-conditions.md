# Stage 3 — Storage conditions

Does warm/humid storage downgrade and cool storage crystallize honey?

Verdict: **Functional, but caller-overridable and farm-wide.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `manage_bees action=storage`. |
| Registration/availability | Reachable | `manageBeesStorage` (`src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:17`), re-exported at `registry-livestock-bees-actions.ts:1532`. |
| Handler | Live | `registry-livestock-bees-storage.ts:17-130`. |
| Engine mutation | Live | Writes `storageTempC`, `storageHumidityPct`, `storageDays`, `storedGrade`, `storageLossPct` to every apiary entry (`:57-64`). |
| Scheduler/Night caller | Live | `bees-winter-storage.ts:107-130` rolls storage forward nightly. |
| Persisted state/invariants | Live | Invariant checks withdrawal fields (`src/farmbench/engine/state/invariants-livestock.ts:389-393`). |
| Observation/alert | Live | Storage fields in apiary view (`observe-views.ts:2775-2780`); alert `observe-alerts.ts:2360-2387`. |
| Ledger/NAV | Live | Inventory lots revalued (`registry-livestock-bees-storage.ts:66-78`); storage cost (`:80-113`). |

## Per-stage trace

- `dryStorageSuitability` (`src/farmbench/engine/apiary-quality.ts:246-301`) adds loss for temp > 30 °C (up to 10), humidity > 65% (up to 15), moisture > 18.6% (up to 20), scaled by `days^0.5`, capped at 60. It projects a grade after days and marks crystallized when `tempC < 10 && days > 90` (`:282-294`).
- `apiaryStorageQuality` (`:339-391`) merges the suitability grade with `honeyGrade` by worst rank, and returns `crystallized` from the same `tempC < 10 && days > 90` rule.
- `advanceHoneyStorage` (`:310-336`) is a running weighted average of stored climate and ambient.
- `manageBeesStorage` revalues `honey_extracted` lots to the stored grade (`registry-livestock-bees-storage.ts:66-78`).

## Gaps

- `manageBeesStorage` reads `tempC`, `humidityPct` and `days` directly from the caller (`registry-livestock-bees-storage.ts:33-39`) and applies them to every colony (`:57-64`). There is no cooling/heating infrastructure or cash gate on those choices, so an agent can assert ideal storage for free. See [F35-01](findings-and-fixes.md).
- Alert defaults and action defaults disagree: the alert assumes `15 °C / 60%` when unset (`src/farmbench/engine/observe-alerts.ts:2369-2370`) while the action assumes `20 °C / 55%` (`registry-livestock-bees-storage.ts:33-37`). See [F35-02](findings-and-fixes.md).
