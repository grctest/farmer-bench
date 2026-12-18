# Stage 4 — SCC

**Verdict: Partially functional.**

SCC testing is a live, paid, skill-gated action: `run_herd_diagnostic kind=scc`
derives a seeded result, mutates `herd.scc`/`mastitis`, posts a mastitis treatment with
a milk withdrawal, and posts its cost to the ledger. Caller-supplied `operatorSkill`
is ignored. The defect is authority drift: the live collect/sale block is the
`MILK_SCC_THRESHOLDS.limit = 400` (thousands/mL) gate, while the calibrated pricing
ladder premiums ≤100k, penalizes 350–500k and rejects ≥750k, so most of the penalty
band and the `SCC_REJECTED` sale branch are unreachable.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status` at `src/farmbench/tools/registry/herd-health.ts:20-166` (orders 94.1-94.3, domain livestock, phase `M/A/E` / `'*'` for the read). Generated schemas admit `herdId`/`herd_id`, `kind`/`task` via `fallbackArgKeysFor` | source-verified |
| Reachable | Pass | tools gated by `state.livestock.length > 0` and `prerequisite: 'livestock'`; `LIVESTOCK_ONLY_TOOLS` admits them once a herd exists (`registry.ts:1041-1078`); `HEALTH_TASKS.scc` costs 800c, minSkill 0.6, 30-day interval (`herd-health-programme.ts:50-55`) | source-verified |
| Executed | Pass | `scheduleHealthProgramme` (`herd-health-programme.ts:108`); `runHealthDiagnostic` (`209-411`) checks skill, due date, cash, draws on `health.treatment`, records `result`, forwards `antibioticScreenPositive`, mutates `herd.scc`, posts `recordTreatment` + ledger + notice. Tool derives skill from `routineOperatorSkill(state, operatorId)` and echoes `operatorSkill` in `ignoredArgs` (`herd-health.ts:69-108`) | source-verified |
| Effective | Partial | SCC result = seeded `80 + result×420`; >250k ⇒ mastitis, `mastitisSccUplift(+300)` and a `milkDiscardMaxHours/24×4`-tick withdrawal (`herd-health-programme.ts:288-312`). `milkSccDiscountFactor` delegates to `milkSettlementMultiplier` → `sccPriceAdjustmentCentsPerCwt` (`dairy-operations.ts:1148-1155`, `calibrated-livestock.ts:411-445`) | source-verified |
| Observable / recoverable | Partial | `get_herd_health_status` returns tasks, due rows, coverage; `get_herd_status` and `manage_dairy get_dairy_status` publish herd SCC/mastitis/withdrawal countdown; `herdWithdrawalClocks` names the blocking treatment (`observe-views.ts`) | source-verified |
| Settled / durable | Pass | paid diagnostic posts `veterinary` debit / `cash` credit and re-derives `finance.cashCents` from the posted ledger (`herd-health-programme.ts:362-400`), satisfying the cash/ledger invariant | source-verified |
| Repeatable / economical | Not re-probed | no SCC test cycle executed; interval 30 days fits a 365-day season | not re-probed |

## Full trace

1. **Schedule**: `schedule_health_programme kind=scc` → `scheduleHealthProgramme`
   adds a bounded (max 12) task to `herd.healthProgramme`.
2. **Test**: `run_herd_diagnostic kind=scc` → tool checks named worker availability
   and `stockperson` specialty, derives skill via `routineOperatorSkill`, ignores
   caller `operatorSkill`, passes seeded `operatorId`/certifications and `seed`.
3. **Engine**: `runHealthDiagnostic`: skill gate → `taskIsDue` → cash gate → seeded
   `result` → `HealthTaskRecord` with `result` → SCC branch mutating `herd.scc`,
   `herd.mastitis` and `treatments` → `recordCareTask` → balanced ledger posting →
   `HEALTH_DIAGNOSTIC` notice → `finance.cashCents` refresh.
4. **Mastitis treatment**: `manage_dairy action=treat_mastitis` clears cases and raised
   SCC once per phase and posts a withdrawal (`animal-care.ts:2089`), gating later
   milk sale.
5. **Pricing**: `milkSccDiscountFactor(scc)` → `milkSettlementMultiplier` with
   reference fat/protein → `sccPriceAdjustmentCentsPerCwt` (premium +40 ≤100k,
   penalty −75 in 350–500k, reject ≥750k or positive antibiotic screen).
6. **Collect sale gates**: `milkAndBlock` uses `sccLimit = MILK_SCC_THRESHOLDS.limit
   = 400` (`registry-livestock.ts:1687`, `registry-livestock-sales.ts:1019`);
   `milkOutletBlock` uses the calibrated reject via `settlement.rejected`
   (`dairy-operations.ts:960`).
7. **Ledger/NAV/invariants**: diagnostic fee and mastitis treatment post balanced
   entries; `herd.scc`/`mastitis` are finite/non-negative and safe-integer checked
   (`invariants-livestock.ts:117-119`).

## Findings and leads

- **High (MF-05)**: two SCC authorities disagree. `MILK_SCC_THRESHOLDS.limit = 400`
  hard-blocks collect and sale at >400k (`dairy-operations.ts:1141-1145`,
  `milkAndBlock:817-825`), while `CALIBRATED_DAIRY.sccRejectCellsPerMl = 750_000`
  and the penalty band is 350–500k (`calibrated-livestock.ts:350-355`). Consequences:
  the 400–500k penalty band and the 500–750k unpriced band are unreachable; the
  `SCC_REJECTED` branch of `milkOutletBlock` never fires on a live herd; a 401k cow
  is dumped while a 600k cow is only discounted. Fix: one ladder in `CALIBRATED_DAIRY`;
  set `MILK_SCC_THRESHOLDS.limit` to the calibrated reject or remove the 400k
  `milkAndBlock` gate; make `sccPriceAdjustmentCentsPerCwt` monotone piecewise
  linear so `SCC 600` never prices above `SCC 400`.
- **Medium (MF-04)**: sale-side withdrawal uses `welfareHerds.some(...)` over every
  dairy herd rather than the sold lots' source herd ids (`registry-livestock-sales.ts:950-957`),
  while `lotWithdrawalProbe`/`matchingWithdrawalActive` already scope by lineage
  (`food-safety.ts:97-105,188-213`). A treatment on any herd blocks every milk lot.
  Fix: use the computed `sourceHerdIds`/`lineageHerds` and return the blocking ids.
- **Medium (MF-09)**: collect's first `checkLivestockSaleAllowed(herd.id, treatments,
  ticks)` is herd-wide (`registry-livestock.ts:1624-1628`) before the per-cow
  `saleGateForHerd(..., rawIds)` (`1656-1661`), so selecting clean cows cannot milk
  while any cow is in withdrawal. Fix: pass `rawIds` to the first check or let
  `saleGateForHerd` own both.
- **Low**: `allowEarly` is read by the `run_herd_diagnostic` handler
  (`herd-health.ts:104`) but is absent from every fallback/validation key table, so
  it is rejected at dispatch and unreachable (`grep allowEarly` only in three places).

## Not verified

No diagnostic or mastitis treatment was executed (`not re-probed`). The unreachable
SCC bands are proved by comparing the two threshold constants, not by a run.
