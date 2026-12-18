# Stage 10 — Failure modes and recovery

**Verdict: Partially functional.** The generic rejection surface is specific and
non-destructive (out-of-stage, insufficient cash, blocked label/PHI, washed spray,
caller-forged efficacy, duplicate spray all refuse without minting a lot or
cash). However, the *entity-specific* recovery paths do not exist: an untreated
PVY/blackleg outbreak has no persisted loss to recover, and a beneficial-release
recovery is refused on potato. (PP-04 Medium, PP-02/PP-03 High.)

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | Rejection codes and work-order tools registered (`spray_field`, `activate_work_order`, `release_beneficials`, `scout_field`). |
| R | pass | Rejections occur in handlers before state mutation (source trace). |
| X | pass | Duplicate/idempotency guards, ledger dedupe, work-order activation. |
| F | partial | Generic gates effective; no PVY/blackleg loss or recovery effect. |
| O | pass | Specific codes (`BELOW_ACTION_THRESHOLD`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `INCOMPATIBLE_BENEFICIAL`) with enablingTool data. |
| S | pass | Refusals are non-destructive; retry works after prerequisite changes. |
| P | not re-probed | No fixed-seed season executed. |

## Evidence matrix

| Failure mode | Exact source symbol | Evidence class | Rejection / recovery |
|--------------|---------------------|----------------|----------------------|
| Out-of-stage pest | `pests.ts#profileForCropState:550-556`; `agronomy.ts#pestPressureComponents:974-984` | source-verified | Stage outside `susceptibleStages` contributes zero; profile may be undefined → no threshold/false alert. Retry at a susceptible stage. |
| Insufficient cash | `src/farmbench/engine/ledger.ts#payCash` via `info-economy.ts:759`, spray/release handlers | source-verified | Refuses before cash/inventory moves; enabling tool to earn/price. |
| Blocked label/PHI window | `work-order-label-checks.ts:90` (`UNLABELLED_PRODUCT`), `application-constraints.ts` (`LABEL_RATE_EXCEEDED`), `field-work.ts#spray_field` description | source-verified | Hard gates derived from field state; caller hints cannot waive a state stamp. Retry after window clears. |
| Weather-washed spray | `agronomy.ts#fieldPestQuality:1083-1085` (`driftBlown` ceiling), `sprayDriftDecision` (`application-constraints.ts:40`) | source-verified | Deposit cap 0.6/0.9; resistance/quality reflects lost efficacy; re-spray possible after label window. |
| Untreated outbreak | `pests.ts#pestGraduatedLossShare` 128–137; `PEST_LOSS_BANDS` 27–35 | source-verified | Loss share rises with consecutive days only in the generic accumulator; **no PVY/blackleg settlement hook** (PP-03) — outbreak has no realised loss to recover. |
| Caller-forged efficacy | `pests.ts#pestTreatmentDecision:1069-1070,1083-1090`; `pestLossBand:1238-1258` | source-verified | Advisory overrides accepted but not used by settlement; no mint. Fix PP-07. |
| Duplicate treatment | `application-constraints.ts#DUPLICATE_SPRAY`; `agronomy.ts#weedCompletionCharges` ledger dedupe 789 | source-verified | Repeated same-product pass refused; charge posted once per order id. |

## Complete trace

- **Non-destructive refusals:** scouting below threshold returns
  `BELOW_ACTION_THRESHOLD` with `enablingTool: scout_field`
  (`field-work-resistance.ts:196-208`); no fresh scouting returns
  `ENABLING_TOOL_REQUIRED` (165–177); label rate/dedupe violations refuse before
  chemical is consumed. `release_beneficials` on potato returns
  `INCOMPATIBLE_BENEFICIAL` before cash moves (`beneficials.ts:145`).
- **Recovery paths:** after a refusal, the agent can re-scout, wait for the
  label window, bind resources and activate a queued work order, or re-book with
  a legal rate. These are generic and work for a potato fungicide spray.
- **Entity gap:** an untreated PVY/blackleg outbreak has no persisted pressure
  channel (PP-02) and no harvest loss (PP-03), so "recovery" from that outbreak
  is meaningless — there is nothing to recover. The beneficial-release recovery
  opportunity that the generic machinery advertises cannot be used on potato
  (PP-04), so the agent's recovery set for these diseases is effectively just a
  spray that is priced for late blight (PP-06).
- **Idempotency:** `weedCompletionCharges` skips any order whose id is already in
  the ledger (`agronomy.ts:789`), so a replayed completion cannot double-charge.
- Runtime behaviour was not re-probed; all rejection evidence is source-verified.

## Findings

- PP-04 (Medium) — dead beneficial recovery for these diseases.
- PP-02 / PP-03 (High) — no outbreak loss to recover.

See [findings-and-fixes.md](findings-and-fixes.md#findings-and-fixes).
