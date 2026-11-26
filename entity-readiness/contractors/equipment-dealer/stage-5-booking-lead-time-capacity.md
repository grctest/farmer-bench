# Stage 5 — Booking, lead time and capacity

**Verdict: Partially functional.** Integer-day lead times and unique machine IDs work, but duplicate protection depends on a caller-supplied `machineId` (or a same-round/callId key), so a repeated order can double-charge.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `buy_machine` / `lease_machine` single entries; schema omits `options` (ED-04). |
| Reachable | Pass | Cash check only; no capacity, certification, or inventory prerequisite for a purchase. |
| Executed | Pass (source-verified) | Handler posts ledger, creates machine, stamps lead-time fields. |
| Effective | Pass | Machine becomes a usable asset after its available date; weight stamped for compaction. |
| Observable + recoverable | Fail for duplicates | `DUPLICATE_MACHINE` only fires when the caller supplies an already-used `machineId` (ED-08). |
| Settled + durable | Pass (single call) | One equipment debit / cash credit per successful call. |
| Repeatable + economical | Partial | Second cycle works; accidental repeat can double-order/double-charge. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `buy_machine {equipmentId, used, financed, machineId, options}`; `lease_machine` similar | `src/farmbench/tools/registry/machinery.ts:309-314, 683-688` | source-verified |
| Registration / availability | Phase `M/A/E`; `withDryRun` wrapping because domain `machinery` ∈ `DRY_RUN_DOMAINS`; duplicates rejected at registry build | `machinery.ts:312`; `src/farmbench/tools/registry.ts:198-215, 380-441` | source-verified |
| Handler | `nextMachineId` from `nextSequenceNumber('machine', …)` when no `machineId` supplied; explicit `machineId` checked against live machines | `machinery.ts:82-90, 356-363`; `src/farmbench/core/ids.ts:117-131` | source-verified |
| Engine mutation | `applyEffects` post → `buyMachine(..., {cashAlreadyPosted:true})` → `withCovenantCapex` | `machinery.ts:463-485`; `src/farmbench/engine/equipment-acquisition.ts:17-44`; `src/farmbench/engine/credit.ts:748-765` | source-verified |
| Scheduler / Night caller | Delivery notice only; no purchase capacity gate; `scheduler/capacity.ts` reads delivered machines | `src/farmbench/engine/machinery-system.ts:313, 843`; `src/farmbench/engine/scheduler/capacity.ts:66, 92` | source-verified |
| Persisted state + invariants | Machine ids unique among *live* machines (`assertUnique`); no id history persisted | `src/farmbench/engine/state/invariants.ts:795-799`; `core/ids.ts:112-131` | source-verified |
| Observation / alert | `queuePosition` = pending undelivered machines + 1; `delivered` flag; no alert for a duplicate order | `machinery.ts:168-175, 487-503` | source-verified |
| Ledger / NAV settlement | Equipment debit / cash credit once per call; financing credits cash first then purchase debits it | `machinery.ts:463-483`; `src/farmbench/engine/finance.ts:391-418` | source-verified |
| Integer units | `dayOrdinal` requires safe integer day/year; lead time from catalog safe integer or validated fallback | `src/farmbench/engine/machinery.ts:348-376` | source-verified |

## Full trace

`buy_machine` resolves catalog equipment (`machinery.ts:317-330`), validates options (`parseAcquisitionOptions`, `:136-166`), computes `costCents` from catalog `purchase_price_cents`/`used_price_cents` plus `factoryOptionsAdjustments`, sets `leadTimeDays` (`:352-355`), and generates or validates `machineId` (`:356-363`). There is no dealer capacity limit — only cash and loan-limit checks (`:384-424`). `availableOrdinal` is `dayOrdinal + leadTimeDays` (`:425-429`); integer days are preserved.

Idempotency: dispatcher `idempotencyKey` is `native:${roundsUsed}:${digest}` without a `callId`, or `${callId}:${digest}` with one (`src/farmbench/runner/dispatcher.ts:775-793`). An exact replay in the same round, or a replay carrying the same `callId`, returns the cached envelope. Two identical calls in different rounds without a `callId` produce different keys; if no explicit `machineId` was supplied, the handler generates a fresh id and posts a second purchase. **Finding ED-08.** Note ED-01 is the sharper failure: after selling a machine, `nextSequenceNumber` can recycle its id and collide with an outstanding `equipment-loan-<machineId>` term loan.
