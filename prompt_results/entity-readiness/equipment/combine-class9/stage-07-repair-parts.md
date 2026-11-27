# Stage 7 — Repair and parts

Verdict: **Fully functional**. Quotes, downtime, parts delays, express/yard variants, skill gate and single NAV debit are all source-wired and state-derived.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `repairQuoteCents` + `repairNetNavCents` used by handler | Confirmed | source-verified | `engine/machinery.ts:585-597,617-642`; `tools/registry/machinery-repair.ts:181-190,277-281` | Effective |
| Downtime 2 or 4 days; parts 0 in stock / 5 peak / 2 otherwise; −1 express, −1 yard, floor 1 | Confirmed | source-verified | `engine/machinery.ts:537-582`; `tools/registry/machinery-repair.ts:162-176` | Effective |
| Express 1.5×; yard half cash quote + spare-parts lot + skill ≥0.5 + 4 crew-hours | Confirmed | source-verified | `engine/machinery.ts:537`; `tools/registry/machinery-repair.ts:24-25,84-116,119-157,193-216` | Effective |
| NAV debits true cost once | Confirmed | source-verified | `tools/registry/machinery-repair.ts:236-262` (`applyEffects` debit `repairs` / credit `cash`), `:218-233` (`repairMachine` → `withRecomputedResale`) | Settled |
| Recovery path after breakdown | Confirmed | source-verified | `repair_machine` entry at `tools/registry/machinery-repair.ts:29-296`; `completeReadyRepairs` at `engine/machinery-system.ts:493-533` | Recoverable |

## Full trace

**Public tool / action + exact schema.** `repair_machine` (`tools/registry/machinery-repair.ts:29-296`, action `repair`, phase `M/A/E`), schema keys `machineId`, `conditionGain` (default 20, positive finite), `vendor` (`dealer|yard`), `express`, `workerId`/`operatorId`. Fallback schema admits all of these.

**Registration / availability predicate.** `repairToolEntries` spliced once at `tools/registry/machinery.ts:635`; no hidden predicate; provider-visible.

**Handler → engine mutation.** Validates machine/gain/vendor (`:41-80`), resolves worker with `NO_OPERATOR`/`OPERATOR_EXHAUSTED`/`INSUFFICIENT_SKILL` gates (`:84-116`), consumes one spare-parts lot for yard repair (`:117-157`), computes `partsInStock`, `isPeakRepairSeason`, `repairDowntimeDays` (`:162-176`), derives `publishedQuoteCents` and NAV-consistent `quotedCents` (`:181-190`), applies express/yard multiplier (`:193-199`), accrues 4 crew-hours for yard (`:200-216`), stamps `outOfService:true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId` (`:217-235`), and posts the ledger once (`:236-262`).

**Scheduler / Night caller.** `completeReadyRepairs` clears `outOfService` and the parts/workshop seams when `readyTick` elapses (`engine/machinery-system.ts:493-533`), emitting `REPAIR_COMPLETED`.

**Persisted state + invariants.** `readyTick`, `partsStatus`, `workshopJobId`, `expressRequested` validated at `engine/state/invariants-foundation.ts:306-314`; `repairTimeDays`/`repairVendor` exposed in status (`tools/registry/machinery.ts:258-259`).

**Observation / alert.** Handler returns `costCents`, `publishedQuoteCents`, `valueGainCents`, `netNavCents`, `partsCostCents`, `downtimeDays`, `express`, `vendor`, `partsInStock`, labour summary (`:271-293`); `get_machinery_status` shows readiness and vendor.

**Ledger / NAV settlement.** `applyEffects` posts `repairs` debit and `cash` credit (plus `inventory` credit for consumed parts) at `:236-262`; condition gain recomputes resale via `withRecomputedResale` (`engine/machinery.ts:244-253,286-298`), so NAV moves with the asset and the cash charge uses the same basis.

**Exact source symbols.** `engine/machinery.ts:537-642,244-253,286-298`; `tools/registry/machinery-repair.ts:24-296`; `engine/machinery-system.ts:493-533`; `engine/state/invariants-foundation.ts:306-314`.

**Evidence class.** `source-verified` throughout. No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ (parts and skill gates are state-derived) · Executed ✓ · Effective ✓ · Observable+recoverable ✓ · Settled+durable ✓ · Repeatable+economical ✓.
