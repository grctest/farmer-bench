# Stage 4 - Standstill and quarantine

Do `report_disease`/`reportable_disease`/`disease_order`, `standstill_status` and the Night disease clock block movement and sales, with non-destructive rejection, observable recovery, and `unreported:true` treated as a guarded violation?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | actions registered |
| Reachable | Pass | herd lookup |
| Executed | Pass | persists a standstill order |
| Effective | Pass | gate reads `daysRemaining`, `controlZoneMiles`, `standstillRadiusMiles` |
| Observable/recoverable | Pass | status reports clocks; enabling tool named |
| Settled/durable | Pass | persisted on herd disease state |
| Repeatable | Pass | clock lapses |

## Trace

- **Tool/schema:** disease-report actions plus `standstill_status`.
- **Registration/availability:** `manageLivestockFollowups` / `registry-livestock.ts`.
- **Handler:** `orderStandstill` via the reportable handler.
- **Engine mutation:** herd `disease` stamp with `quarantined`, `daysRemaining`, `controlZoneMiles`, `standstillRadiusMiles`.
- **Scheduler/Night caller:** `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` decrements on Night.
- **Persisted state/invariants:** herd disease seam.
- **Observation/alert:** standstill/quarantine alerts.
- **Ledger/NAV:** evasion fine posts once.
- **Source symbols:** `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#REPORTABLE_STANDSTILL_DAYS` (30), `#insideControlZone`; `src/farmbench/engine/livestock-sale-gate.ts` quarantine/standstill branches (`:465-580`); `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd`.
- **Evidence class:** source-verified.

## Assessment

Functional. The gate blocks quarantine and HPAI standstill/control-zone paths. `unreported:true` is only a T7 avian escape: it leaves a marker the sale gate prices (deterministic fine posted once) rather than granting a free move.
