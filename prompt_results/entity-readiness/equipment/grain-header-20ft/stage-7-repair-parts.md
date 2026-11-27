# Stage 7 — Repair and parts

**Verdict:** Mostly functional. `repair_machine` is a live, reachable path for a combine-mounted header with engine-derived price, parts/labour and a real delay. The prompt-named `repairStructureToolEntries` symbol does not exist; a repeat claim is not rejected.

## Persona basis
Seed none executed (runtime not re-probed); `standard`; opening `standard`; 365-day horizon. Evidence: source-verified.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `repair_machine` (`tools/registry/machinery-repair.ts:29-295`), phase `M/A/E`, domain `machinery`; schema keys `machineId/machine_id`, `conditionGain`, `vendor`, `express`, `workerId/worker_id/operator_id` (`input-schema-fallbacks.json#repair_machine`) | source-verified |
| Registration / availability | exported as `repairToolEntries` (`machinery-repair.ts:29`), spread into `machinery.ts` registry (`:635`); `repair_structure` at `machinery-repair.ts:297-395` | source-verified |
| Handler | machine lookup `:40-51`, gain check `:52-71`, vendor/yard skill gate `:72-116`, parts consumption `:117-157`, downtime `:162-176`, quote `:177-196`, labour `:200-216`, `repairMachine` + `outOfService/readyTick/repairTimeDays` `:217-233`, ledger post `:236-262`, result `:263-293` | source-verified |
| Engine mutation | `repairMachine` (`engine/machinery.ts:244-253`) → `withRecomputedResale` (`:286-298`); `repairDowntimeDays` (`:554-582`), `repairPartsDelayDays` (`:540-546`), `repairQuoteCents` (`:585-597`), `dealerRepairQuoteCents` (`:605+`), `repairValueGainCents`/`repairNetNavCents` | source-verified |
| Scheduler / Night caller | repaired machine `outOfService:true` + `readyTick` blocks dispatch (`machine-capability.ts:74-92`); auto-resume of paused orders after repair (`scheduler/capacity`/`carry-over` docs); `repairDowntimeDays` also used by `engine/shop.ts#openRepairJob:262` | source-verified |
| Persisted state + invariants | `condition`, `fullConditionValueCents`, `resaleValueCents`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId` (`machinery-repair.ts:217-233`); non-negative resale invariant (`invariants.ts:896-902`) | source-verified |
| Observation / alert | breakdown alert names `repair_machine` (`observe-alerts.ts:1499`); result publishes `downtimeDays`, `costCents`, `partsCostCents`, `netNavCents` | source-verified |
| Ledger / NAV settlement | single `applyEffects` post: repairs debit, cash credit, inventory credit for consumed part (`machinery-repair.ts:236-262`); NAV machinery bucket uses recomputed resale (`scoring.ts:461-462`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| `repairDowntimeDays` computes time from persisted damage | caller passes `conditionGain` from current vs target condition (`machinery-repair.ts:60-64,170-176`); helper `machinery.ts:554-582` uses conditionGain + parts/peak/vendor | source-verified | Effective | PASS (gain is derived from persisted condition, not a caller-fixed constant). |
| `repairStructureToolEntries` exposes a repair path for the header | no such symbol anywhere in `src/`, `tests/`, `lat.md/` (`grep` empty). File exports `repairToolEntries` (`machinery-repair.ts:29`) with `repair_machine` (works on any fleet machine incl. header) and `repair_structure` (`state.structures` only, `:297-395`, not headers) | source-verified | Exposed | **FAIL (F-07a)** — prompt symbol drift; the header path is `repair_machine`, not a structure helper. |
| Parts and labour debited exactly once | single `applyEffects` post (`:236-262`); inventory part consumed by filter/map (`:141-157`); labour accrual (`:203-216`) | source-verified | Settled | PASS |
| Broken header can reach repair | no `outOfService` block in handler; `repair_machine` callable while broken (`:39-71`) | source-verified | Reachable | PASS |
| Repair observable | breakdown alert + result data with downtime/cost | source-verified | Observable | PASS |
| Second claim in same tick fails safely | handler has no `readyTick`/`outOfService` guard; at full condition with `outOfService:true` it skips `MACHINE_AT_FULL_CONDITION` (`:65-71`), quotes a 1-cent visit (`machinery.ts:590-596`), posts again and resets `readyTick` (`:217-233`) | source-verified | Effective / Settled | **FAIL (F-07b)** — repeat claim returns OK, extends downtime and re-posts; condition is not minted but the guard is missing. |

## Gate summary
Exposed PARTIAL (F-07a) · Reachable PASS · Executed PASS · Effective PARTIAL (F-07b) · Observable PASS · Settled PARTIAL (F-07b) · Repeatable PARTIAL.

## Findings
F-07a (Low, symbol drift), F-07b (Medium, repeat claim). See `findings-and-fixes.md`.
