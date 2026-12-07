# Gate 2 — Immediate and stateful

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

The first material effect of each failure changes persisted state, not a notice.

| Failure | Immediate persisted effect | Evidence |
|---|---|---|
| Late planting | Stand `plantingFitness` / yield factor reduced by calibrated tier | `timing-curves.ts:433` `calibratedPlantingYieldFactor` |
| Past final date | Coverage `void_uninsured`, fitness ×0.7 | `timing-curves.ts:1019`, `:1032` |
| Thin stand | Replant trigger compares emerged plants to 23,000/ac | `timing-curves.ts:575` |
| Generic lifter | Harvest lot quantity ×0.94 (6% tare/breakage) | `crop-completion-harvest.ts:1149` |
| Clamp hold | `storageQuality.clampCondition`, `clampHoldDays`, `storedDay` written | `storage.ts:2451` |
| Clamp protection | `clampCondition = 'protected'`, `storability` raised, ledger debit `storage`/credit `cash` | `storage.ts:187`, `:188` |
| Frost night | Root lot `quantity`, `valueCents`, `grade`, `storageLossPct` reduced | `crop-quality.ts:515`, `:527` |

All effects are state mutations. **Verdict: pass (source-verified).**
