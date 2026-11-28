# Stage 2: Acquisition: cash, lease, lead time and used condition — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Buy and lease paths debit from catalog truth; the seven-day lead is published and enforced relative to the clock.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | pass | source-verified | See trace/evidence matrix. |
| Reachable | pass | source-verified | See trace/evidence matrix. |
| Executed | pass | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** none.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tools | `buy_machine` and `lease_machine` with catalog `equipmentId`, `condition`, `leaseMonths`; caller price arguments are ignored. |
| Handler | `equipment-acquisition.ts#buyMachine` / `#leaseMachineCostCents` derive cash from catalog; `registry/machinery.ts` lead-time guard returns `LEAD_TIME_EXCEEDS_HORIZON` (`:1019,1809`). |
| Engine mutation | One machine record with unique id; used condition 58 / 2000 h (`machinery.ts#USED_MACHINE_CONDITION`); balanced ledger pair. |
| Night caller | Lease hire accrues through the ledger; arrival day derived from `lead_time_days`. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Cash/lease price triplet and 7-day lead are catalog literals | source-verified | catalog/data/equipment.json:755-764 | present |
| Used condition lowers price, rate and raises hazard | source-verified | engine/machinery.ts#machineWorkRateFactor, #breakdownHazard, #USED_MACHINE_CONDITION | present |
| Late order refused with specific horizon code | source-verified | tools/registry/machinery.ts:1019,1809 | present |
| Cash/asset/liability balance | source-verified | engine/ledger.ts#postLedgerEntry; engine/state/invariants.ts#assertStateInvariants | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
