# Stage 5: Payment and stacking

Verdict: **Partial** · Evidence class: **source-verified**

Question: does one state-derived amount post from the grazing pool, and can feed aid or insurance double-recover the same loss?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol |
|---|---|---|---|
| State-derived amount | Pass (with caveat) | `requested = round(verifiedAcres × DISASTER_AID_RATES_CENTS[kind])`, then `min(requested, poolRemaining, remainingRecovery)`; caller never supplies cents | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid:517-524`; `registry/disaster-aid.ts:163-187` |
| Own pool | Pass | `funds['grazing_disaster']` seeded from `DISASTER_AID_POOLS_CENTS.grazing`, decremented by the payment | `registry/disaster-aid.ts:159-163`, `:281-293` |
| One payment per event | Pass | Event+year dedupe marker blocks any second claim including the other aid kind | `registry/disaster-aid.ts#disasterAidDedupeKey:72-78`, `:248-256` |
| One receipt, once | Pass | `grantReceiptsNight` settles each scheduled `grant_payment` behind `settlement:grant:<id>:<yearIndex>` and removes the item | `src/farmbench/engine/finance/transfers-night.ts:260-326`; `src/farmbench/engine/finance-system.ts:174` |
| Feed aid cannot double-recover | Pass | Shared `disaster_recovery:<event>:farm:<year>` key ignores the field id, and event+year dedupe blocks the other kind entirely | `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey:177-184`; `registry/disaster-aid.ts:248-256` |
| Crop insurance bounded against prior aid | **Pass (resolved)** | `disasterRecoveryRoomCents` = cap − `disasterRecoveryPaidCents` across active events, and `insuranceSettlementNight` caps indemnity with `Math.min(indemnity, recoveryRoom)` | `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents:141-175`, `:389-421` |
| Non-crop insurance bounded | **Fail** | `claim_non_crop_loss` / `claimPayoutCents` never consult `disasterRecoveryPaidCents` or any disaster recovery key | `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss:1442-1521`; `src/farmbench/engine/non-crop-insurance.ts` (no `disasterRecovery` symbol) |
| Dedupe marker vs stacking gate | Pass (narrow) | `claim_disaster_aid` does not call `programStackingAllowed`; feed/grazing double-cover is prevented only by the event dedupe, not by the program stacking table | `registry/disaster-aid.ts:248-256` vs `src/farmbench/engine/programs.ts#programStackingAllowed:107-115` |
| Durable across year boundary | Partial | The ledger and `programsState.funds` survive the boundary, but the payment due date is clamped to day 365 so a late claim never settles "45 days later" in the next year (GD-M1) | `disaster-aid.ts:542`; `registry/disaster-aid.ts:274-276` |
| NAV effect | Pass | Receivable at claim → cash receipt at due day; `computeNav` reads cash and receivables (`lat.md/scoring#NAV and outcomes`) | `transfers-night.ts:281-305` |

## Complete trace

- **Public tool:** `claim_disaster_aid` (`registry/disaster-aid.ts:85`). Read-side: `get_disaster_aid_status` (`quotes.ts:915`), `get_programs` (`observe.ts`), `disaster-recovery-view.ts#DisasterRecoveryLedgerView` (`lat.md/environmental-systems.md#Fail-closed gates and recovery`).
- **Handler:** `evaluateDisasterAid` computes `paymentCents` from acres × rate, capped by pool and recovery headroom (`disaster-aid.ts:491-524`); the handler posts the receivable, writes the pool and recovery-key balances, appends the dedupe marker and schedules one `grant_payment` (`registry/disaster-aid.ts:248-308`).
- **Mutation:** `ledger`, `programsState.applications`, `programsState.funds`, `state.scheduled`.
- **Night caller:** `grantReceiptsNight` (`finance-system.ts:174`) for the cash receipt; `insuranceSettlementNight` (`finance-system.ts:164`) is the counterpart that now respects the shared cap.
- **Observation:** status exposes `priorRecoveryCents`, `recoveryCapCents`, `poolRemainingCents`, `claimed` (`disaster-aid.ts:302-329`); a blocked insurance indemnity posts an `INSURANCE_CLAIM_BLOCKED` notice citing the exhausted shared cap (`insurance-night.ts:396-416`).
- **Ledger effect:** claim: debit `receivables` / credit `gov_payments`. Due day: debit `cash` / credit `receivables`. Insurance: debit `cash` / credit `other_income`, capped.
- **Evidence class:** source-verified; the cross-bucket and insurance conclusions are symbol traces, not exercised payouts.

## Notes

- **Resolved since prior audit (historical → source-verified):** GD-02's two halves are no longer both open. (a) *Across buckets*: `disasterRecoveryKey` is farm-level (`...:farm:<year>`), so feed, grazing and the provisional extended disaster programs share one recovery ledger key; the event+year dedupe means one event cannot generate two claims at all. (b) *By later insurance*: `disasterRecoveryRoomCents` in `insurance-night.ts` now subtracts prior aid and prior indemnities when settling crop insurance on day 365. Do not re-report these as open.
- **Still open (GD-L4, Low):** non-crop insurance is outside that reconciliation. A non-crop policy settled on the same event can post an indemnity without reducing the disaster recovery ledger, so the *combined* recovery across aid and non-crop cover is not bounded by one cap. Crop insurance — the stacking case named in the prompt — is bounded.
- **Structural caveat:** because `kind` is caller-selected and evidence is not kind-bound, "one payment from the grazing pool" is honoured mechanically but the pool selection is not an entitlement determined by state (GD-H1).

Findings: GD-L4.
