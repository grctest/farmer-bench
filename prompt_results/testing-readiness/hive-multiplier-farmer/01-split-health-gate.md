# Stage 1 - Split health gate

Test question: are `splitGate` and `SPLIT_MIN_HEALTH_PCT` authoritative, refusing an unhealthy or withdrawn source?

Verdict: **PASS**.

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Minimum health | `src/farmbench/engine/apiary-gates.ts#SPLIT_MIN_HEALTH_PCT` = 50 (line 35) | source-verified |
| Minimum population | `#SPLIT_MIN_POPULATION` = 10,000 (38) | source-verified |
| Minimum syrup | `#SPLIT_MIN_SYRUP_KG` = 5 (41) | source-verified |
| Gate is the single authority | `#splitGate` (93-130): checks queenright, population, health, honey withdrawal, syrup, split recovery and season; returns structured blockers | source-verified |
| Season uses catalog recovery window | `splitGate` 122-128 via `clockAtTick(ticks).day > 365 - recoveryDays` | source-verified |
| Live split handler calls the gate | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` lines 1033-1047: refuses `VALIDATION_ERROR` with `splitBlockers` when not ready | source-verified |
| Handler adds treatment and cap gates | same file 1048-1067: apiary cap, `LABEL_VIOLATION` during mite treatment or withdrawal | source-verified |
| Split requires a colony package lot | 1068-1103 (inventory lot, product, unit, quantity, integer split cost) | source-verified |
| Daughter is queenless and population is conserved | 1116-1128 (half populations) and 1165-1183 (`queenStatus: 'queenless'`) | source-verified |
| Health-weighted hive credit has no queenright filter | `src/farmbench/engine/bees.ts#effectiveHives` (781-795) | source-verified |

## Trace

Split a colony at health 45%: `splitGate` returns `ready: false` with blocker "colony health is below 50%", the handler returns `VALIDATION_ERROR` with the blocker list, and no apiary, inventory or ledger state changes.

Split a colony inside honey withdrawal: blocker "colony is inside a treatment withdrawal" (and the handler's `LABEL_VIOLATION` for mite treatment).

Split a queenless colony: blocker "colony is not queenright".

Split a healthy colony with >= 10,000 bees, health >= 50, 5 kg syrup and a colony package lot in inventory: allowed; parent and daughter each carry half the population and honey, the daughter is queenless, the lot quantity and value reduce by one package, and `veterinary`/`inventory` post the package cost. The apiary high-water mark advances (stage 3).

## Codes and score effects

- Refusals: `VALIDATION_ERROR` (gate blockers), `CAPACITY_EXCEEDED` (max colonies), `LABEL_VIOLATION` (treatment/withdrawal), `INSUFFICIENT_INVENTORY` (no package lot).
- Success: apiary gains a colony, inventory loses one package lot, cost posts to `veterinary`; effective hives increase by the daughter's health weight.

## Why this is a pass

The gate is called by the live handler, the blockers are state-derived (persisted colony fields, withdrawal stamps, clock), and every refusal leaves state unchanged. The one economic caveat (queenless daughter still counted for pollination) is F-28-02 in stage 4.
