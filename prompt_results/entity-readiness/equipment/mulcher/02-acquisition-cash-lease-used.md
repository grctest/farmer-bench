# Stage 2: Acquisition — cash, lease and used condition

**Stage verdict: Fully functional** (with economic caveat MULCHER-M-02). Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_machine`, `lease_machine`, `sell_machine` registered once, provider-visible |
| Reachable | PASS | phase `M/A/E`, tier gate, cash/lead/duplicate gates |
| Executed | PASS | `applyEffects` posts ledger; `buyMachine` adds unique machine |
| Effective | PASS | 1,200,000¢ new / 630,000¢ used / 27,000¢ lease debited; used condition/hours stamped |
| Observable and recoverable | PASS | INSUFFICIENT_CASH/USED_UNAVAILABLE/LEAD_TIME_EXCEEDS_HORIZON/DUPLICATE_* with enabling tools |
| Settled and durable | PASS | one ledger post + book basis; invariants post-invoke |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run; used NAV caveat below |

## Complete trace

- **Buy tool/action/schema:** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` → `buy_machine` (action `buy`, phase `M/A/E`, generated closed schema). `recommendationId` admitted via `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (COMMON-06 resolved).
- **Handler gates:** catalog lookup (`UNKNOWN_EQUIPMENT`), `machineTierAllowedFor` (T1 always true), `used` price presence, `parseAcquisitionOptions`, `latePlantingWindowVerdict`, issued `nextMachineId` (caller `machineId` echoed in `ignoredArgs`), `DUPLICATE_MACHINE`, `DUPLICATE_EQUIPMENT`, `LEAD_TIME_EXCEEDS_HORIZON`, `INSUFFICIENT_CASH`, idempotent replay marker.
- **Ledger + asset:** `applyEffects` posts `equipment` debit / `cash` credit for `costCents` (lines 1250–1267); `src/farmbench/engine/equipment-acquisition.ts#buyMachine` appends the machine and records purchase basis with `cashAlreadyPosted:true` (lines 48–75, 1268–1270). `assertStateInvariants` balances cash/equipment.
- **New unit:** `condition:100`, `engineHours:0`, `resaleValueCents:costCents` (1,200,000¢). **Used unit:** `condition:USED_MACHINE_CONDITION = 58`, `engineHours:2000`, `lastServiceEngineHours:2000`, `resaleValueCents` minted through `realisticResaleValueCents` at the sale-quote basis (lines 1165–1196). Used lead time = 0 (immediate).
- **Used condition is consequential:** `machineWorkRateFactor(58)=0.86` (<1.0 at ≥70) and `breakdownHazard` at 58 ≈ 0.073 vs 0.01 at 100 — so the used unit is slower and more hazard-prone, not merely relabelled.
- **Lease tool:** `lease_machine` uses `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents(monthly,months)`; month 1 posts `rent` debit / `cash` credit of 27,000¢ via `applyEffects` (lines 1814–1831), months 2–12 scheduled at 30-day intervals (lines 1835–1852); machine `leased:true`, `resaleValueCents:0`, expiry stamped; 0-day lead from catalog.
- **Evidence class:** source-verified; catalog figures also committed-artifact.

## Entity-specific checks

- `buyMachine` debits 1,200,000¢ exactly once (cash leg posted in the tool; helper uses `cashAlreadyPosted` to avoid a second cash mutation) and mints one unique machine id from the persisted issued-id set.
- Lease charges the 27,000¢ hire figure through the ledger rather than granting free capacity; `machineCapabilityVerdict` refuses `lease`/`lease-expired` units past term.
- Used 58 / 2,000 h lowers price and work-rate factor and raises breakdown hazard (see stage 3/7).

## Findings

- **MULCHER-M-02 (Medium, open):** a used purchase books NAV ≈261,000¢ against 630,000¢ paid. See stage 11 and [findings-and-fixes.md](findings-and-fixes.md). This is an economics/caveat finding, not a wiring blocker.

Back to the [pack index](README.md).
