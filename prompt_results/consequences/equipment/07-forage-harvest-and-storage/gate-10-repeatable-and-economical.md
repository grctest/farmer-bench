# Gate 10 - Repeatable and economical

**Gate question:** does a second season terminate without harness faults, do guards fail safely, and is support cost separate from economic viability?

**Verdict: Not verifiable (runtime). Source-side: Partially supported.**

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365 days; 730-day multi-season check specified but not executed. No probe was authorized, so no second-season run was performed.

## Consequence record

| Aspect | Public tool/action + schema | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery | Buyer/disposal gate | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Second season terminates | n/a | n/a | n/a | Year clock advances; no forage-year reset | `advancePhase` | All state | n/a | n/a | n/a | No reset | `clock.ts#advancePhase` | source-verified for state; **runtime not verified** |
| Guards fail safely | `manage_forage`, `start_work_order`, `repair_machine` | Invalid input | Handlers | Refusals leave state unchanged (unknown field/crop/storage, full storage, wet bale, no windrow, mismatched acres) | n/a | Unchanged on refusal | Refusal codes + enabling tool | Retry | n/a | None | `forage.ts`, `registry-work-order-forage.ts`, `registry-work-orders.ts` | source-verified |
| Record bounds | Night | Many lots/tests | Pruning | 24 fields/lots/tests; monotonic sequences | Labor Night pass | Bounded seam | Status | n/a | n/a | No id reuse | `forage.ts#MAX_FORAGE_FIELDS`, `#MAX_FORAGE_LOTS`, `#MAX_FORAGE_TESTS` | source-verified |
| Support cost vs economics | n/a | n/a | n/a | Machinery purchase (baler 3,500,000c, cutter 1,200,000c, roller 700,000c, mulcher 1,200,000c), repairs, diesel, storage, tests | n/a | n/a | n/a | n/a | n/a | Cash vs lot value | `equipment.json`; `forage-constants.ts` | committed-artifact + source-verified |

## Economic sketch (source prices, not a runtime result)

- Alfalfa band: 6,000 kg/ha, 40 ac = 16.19 ha, quantity factor 0.85 x quality factor. At full quality that is about 82,000 kg; at 18c/kg base the gross is about 1,480,000c before price factors, minus storage (barn 0c/kg) and the baler purchase.
- A 21% bale can lose up to 20% of its mass per Night while risk stays high, so delay is expensive.
- Field stack stores at 4%/month versus barn 0.5%/month; because storage kind cannot change after baling (F-07-05), a field-stack choice keeps costing.
- Lab tests cost 4,500c each and can be repeated (F-07-18).
- Emergency feed is bought at nominal value per kg when a budget is short.

These are catalog/constant-derived estimates, not a simulated profit. No claim is made that a forage enterprise is profitable.

## Guard behaviour

- Storage full: refused with `STORAGE_FULL`, windrow kept, order requeued, costs reversed. **fails safely**
- Wet bale: refused at bale time. **fails safely**
- Wrong crop scope: `CROP_SCOPE_MISMATCH` with `configure_machine`. **fails safely** (but also refuses the mulcher on its own listed capability, F-07-07)
- No operator/machine: order stays proposed/queued with an activation hint. **fails safely**
- Record caps: `RECORD_CAP_EXCEEDED` with pruning of terminal records. **fails safely**
- Cash short for test: `INSUFFICIENT_FUNDS`. **fails safely**
- Emergency feed with no cash: does not fail safely (F-07-16).

## Harness-fault surface

No forage handler throws an unclassified error for ordinary bad input in the paths read: refusals are domain codes (`VALIDATION_ERROR`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `PREREQUISITE`, `STORAGE_FULL`, `RECORD_CAP_EXCEEDED`, `NO_FORAGE_STAND`, `ALREADY_CONTAINED`, `CAPACITY_EXCEEDED`, `WET_BALING_COMBUSTION_RISK`, `INSUFFICIENT_FUNDS`). `foragePriceFactor` throws `RangeError` only for a non-finite delay, which is engine input, not agent input. **source-verified**

## Conclusion

Source supports a second season structurally (no reset, bounded records), but repeatability, long-run economics and the 730-day legacy cannot be claimed without a run. Under the evidence contract this gate is **Not verifiable** at runtime and only **Partially supported** on source.
