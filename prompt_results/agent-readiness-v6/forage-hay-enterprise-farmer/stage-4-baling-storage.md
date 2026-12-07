# Stage 4: Baling and storage

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: `bale_forage`; verify maturity/salvage gates, storage cost, quantity/value, provenance lot plus ordinary `hay` lot, unique ids and Night spoilage sync.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `operation=bale_forage` | `registry-work-order-forage.ts:123-223` | source-verified | pass |
| Executed | bale completion | `applyForageWorkOrderCompletion` (`forage.ts:1223`) via `crop-operations.ts:1584` | source-verified | pass |
| Effective | maturity/salvage gate | `baleForage` (`forage.ts:908-929`) | source-verified | pass |
| Effective | storage capacity gate | `forage.ts:987-1024` | source-verified | pass |
| Effective | one id seam | `forage.ts:1039-1048` | source-verified | pass |
| Executed | Night spoilage | `advanceForageNight` (`forage.ts:680`) | source-verified | pass |
| Effective | storage profile | `FORAGE_STORAGE` (`forage-constants.ts:7`) | source-verified | pass |
| Observable | storage-full recovery | `nextStorage` or sell hint (`forage.ts:1008-1022`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** bale is a follow-up order on a mowed windrow; acreage must equal the mowed area (`registry-work-order-forage.ts:169-186`).
- **Registration/availability:** field_work domain.
- **Handler:** `baleForage` refuses severe moisture (`922-924`), requires ready or salvage (`925-929`), validates storage (`930-931`), caps record count (`932-935`) and capacity (`987-1024`).
- **Engine mutation:** mints the inventory row and its provenance record from one canonical id seam (`1039-1048`).
- **Scheduler/Night caller:** completion through `crop-operations.ts:1584`; spoilage through `labor-system.ts:502`.
- **Persisted state/invariants:** lots and windrows validated by `assertForageState` (`invariants-extra.ts:1408-1456`).
- **Observation/alert:** `STORAGE_FULL` returns required/available and either the next storage or a sell hint (`1008-1022`).
- **Ledger/NAV:** storage cost and lot value post; the ordinary inventory lot enters NAV once.
- **Source symbol:** `applyForageWorkOrderCompletion` (`forage.ts:1223`).
- **Evidence class:** source-verified.

## Result

Baling is capacity-gated, id-consistent and spoils in Night. No defect in the traced scope. Not re-probed at runtime.
