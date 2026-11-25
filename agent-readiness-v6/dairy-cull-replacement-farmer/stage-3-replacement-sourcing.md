# Stage 3 — Replacement sourcing

## Stage verdict

Partially functional. `buyLivestock` uses catalog purchase price, housing caps and starter reserves, but caller-declared age and `daysBred` can falsely make young stock mature or near calving; genetics records and unique herd ids are written (source-verified; runtime not re-probed).

## Scope

Trace `buy_livestock` and reared replacements through honest age/weight/performance baselines, housing caps, cash, genetics records and productive head.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `buy_livestock` via `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (:1034-1286), spread through `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` into `TOOL_REGISTRY` (:176). | source-verified |
| Provider schema / fallback / aliases | Fallback admits `species`/`speciesId`, `head`/`headCount`, `ageDays`, `adult`, `bred`, `daysBred`, `housing`, `counterpartyId`. | source-verified |
| Dispatcher validation | `validateToolArgs`; integer positive head, known species and cash checks. | source-verified |
| Handler | `#buyLivestock` (:1034-1233): catalog species/price lookup, housing cap, age default, bred flag, cash gate, movement append, genetics record. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate`, `#appendGeneticsRecord`; `src/farmbench/engine/housing.ts#checkHousingCapacity`; `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`; `src/farmbench/engine/ledger.ts#postLedgerEntry` (livestock debit/cash credit). | source-verified |
| Scheduler / Night caller | New herd enters `livestock-tick.ts#advanceHerdForTick` on the next tick. | source-verified |
| Persisted state / invariants | Unique herd id via `createId('herd', nextSequenceNumber(...))`; `assertStateInvariants` id uniqueness and `assertLivestock` herd shape. | source-verified |
| Observation | `get_herd_status` shows new head, `daysSinceBirth`, `weightEstimated`, `standstill`. | source-verified |
| Ledger / NAV / scoring | Purchase posts once; herd `valueCents` enters `livestockNavValueCents`. | source-verified |

## Positive path

Buying 20 mature dairy cows with an assigned structure debits catalog price, appends a purchase movement, writes genetics records and respects the housing cap.

## Negative / guard path

Unknown species → `UNKNOWN_SPECIES`; non-integer head → `VALIDATION_ERROR`; over-capacity → `HOUSING_CAP_EXCEEDED`/`HOUSING_FULL`; low cash → `INSUFFICIENT_FUNDS`.

## Citations

`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (:1034-1233); `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate`; `src/farmbench/engine/housing.ts#checkHousingCapacity`; `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`.

## Stage findings

- **DC-02 — High:** `ageDays` is taken verbatim when provided (:1119-1129) and `daysBred` can set `breeding.status='bred'` (:1130-1136, :1224-1232), so a caller can buy cheap young stock declared mature/pregnant; neither value is derived from the catalog purchase contract.
