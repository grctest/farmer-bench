# Findings and fixes

Re-derived on 2026-12-29 from the current tree with fixed-seed runtime probes.

## 1. High — Prevented-planting indemnity bypasses the shared recovery ceiling

**Evidence:** Seed-1 probe on 10 acres with a day-90 flood event. `claim_disaster_aid` paid 120,000c (the `disasterRecoveryCapCents(10)` ceiling). The same state then accepted `claim_prevented_planting` for 364,320c and raised `disaster_recovery:flood:farm:0` to 484,320c — 4.04× the documented ceiling. Ordering is asymmetric: aid first then PP stacks; PP first then aid is denied because the bucket already shows the PP total.

**Root cause:**
- `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` computes `indemnity = preventedPlantingCentsForCrop(...)`, schedules the full amount, and adds it to `recoveryKey` without ever calling `disasterRecoveryCapCents` or `disasterRecoveryPaidCents`.
- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` pays the scheduled item without a final cap check.

**Fix:**
1. In `claim_prevented_planting`, after `maxClaimAcres` is known, compute `const cap = disasterRecoveryCapCents(maxClaimAcres)` and `const prior = disasterRecoveryPaidCents(state, eventId, undefined, yearIndex)`. If `prior >= cap`, return `CLAIM_DENIED` with `code: 'RECOVERY_CAP_EXCEEDED'`. Clamp `indemnity = Math.min(indemnity, cap - prior)` and schedule/store only the clamped amount (with `recoveryCapCents`/`priorRecoveryCents` echoed).
2. In `settleDuePreventedPlanting`, before posting each due item, re-check the same cap from live state and settle only `Math.min(item.amountCents, remaining)`; drop or re-queue the excess.
3. Add a regression test alongside `tests/disaster-aid-cap.test.ts` covering aid-first and PP-first ordering.

## 2. Medium — Shared ceiling does not bind insurance-only settlement

**Evidence:** For the same flood event and policy, year-end settlement returned `684,000c` with no aid filing and `120,000c` when an aid filing existed (`disasterRecoveryRoomCents` returns `null` unless `filing !== undefined || aidPosted > 0`).

**File/symbol:** `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents` and `#insuranceSettlementNight`.

**Fix:** Decide and document the contract. If the ceiling is universal, remove the `filing === undefined && !(aidPosted > 0)` early-continue and derive room from `disasterRecoveryCapCents(policy.insuredAcres)` for any active event covering `claimLossDay`. If the ceiling is intended only as a cross-source stacking cap, update `lat.md/information-programs.md` and the tests to say so explicitly.

## 3. Medium — `evaluateDisasterAid` trusts caller-supplied document lists

**Evidence:** Direct engine probe with a no-document filing and caller `requiredDocuments: []` / `filedDocuments: []` returned `OK` and `paymentCents: 120,000`; with a missing document and the normal kind list it returned `MISSING_DOCUMENT`.

**File/symbol:** `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`.

**Fix:** Derive the required set from the kind: `const required = aidRequiredDocuments(input.kind)` and require every entry in both `input.filedDocuments` and the persisted filing's `documents`; ignore/intersect any caller `requiredDocuments` override. Add a unit test that passes `requiredDocuments: []` and expects `MISSING_DOCUMENT`.

## 4. Medium/Low — Filing tool and status readout disagree on required documents

**Evidence:** `get_disaster_aid_status(kind=feed)` returns `requiredDocuments: ['feed_inventory','loss_evidence']`, but `file_disaster_aid_documents` with those two rejects `MISSING_DOCUMENT` because it requires `REQUIRED_AID_DOCUMENTS` (which includes `pasture_records`).

**File/symbols:** `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` vs `src/farmbench/engine/disaster-aid.ts#aidRequiredDocuments` / `#REQUIRED_AID_DOCUMENTS`.

**Fix:** Make `file_disaster_aid_documents` compute its required set from `aidRequiredDocuments(kind)` (add an optional `kind` argument) or require the union everywhere and publish the union from `disasterAidStatus`.

## 5. Low — `eventLossCents` doc says "never exceeds quoted exposure" but compound factors allow 2×

**Evidence:** With 100,000c exposure and hail high (`magnitude 0.75`), `eventLossCents` returned 75,000c plain and 150,000c with `compoundFactor: 2`; a factor of 50 clamped to the same 150,000c. `eventMagnitude('derecho','high',1)=1.4` is capped to 1 inside the loss, so the ceiling is 2× exposure, not 1×.

**File/symbols:** `src/farmbench/engine/events-breadth.ts#eventLossCents`; `lat.md/events-markets.md#Event magnitude and breadth`.

**Fix:** Either add a final `Math.min(input.exposureCents, ...)` clamp (and update the compound contract) or correct the doc to state the 2× compound ceiling and export the multiplier.

## 6. Low — `cropClaimReadiness` masks missing documents behind late notice

**Evidence:** A policy with both a late notice and missing documents returns `late_notice` because `cropClaimReadiness` checks `claimNoticeMet` before `claimDocumentsComplete`; `tests/unit/engine/insurance-claims.test.ts:114` expects `missing_documents` and fails in the current tree.

**File/symbol:** `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness`.

**Fix:** Pick the intended precedence in the engine and align the test, or report a combined reason (`late_notice_and_missing_documents`) so neither gate is hidden.

## 7. Info — Pre-existing surrounding test drift (not fixed in this audit)

- `tests/unit/engine/insurance-claims.test.ts`: 3 failures (notice precedence plus a stale fixture expecting `claim_disaster_aid` to skip the current disaster prerequisites).
- `tests/unit/engine/enh-prevented-planting.test.ts`: 7 failures (`enroll` returns `INVALID_ACRES` from stale fixtures).
- `tests/unit/tools/tier0-economic-exploits.test.ts` and `tests/unit/engine/enh-insurance-policy-authority.test.ts`: 18 failures across the combined run, unrelated to this prompt.

No source, test, catalog, config or `lat.md` files were changed.

## Ranked summary

| # | Severity | Finding | Location |
|---|---|---|---|
| 1 | High | Prevented-planting stacks past shared recovery cap (484,320c vs 120,000c) | `registry/insurance.ts#claim_prevented_planting`, `insurance-engine.ts#settleDuePreventedPlanting` |
| 2 | Medium | Insurance-only settlement ignores the shared ceiling | `finance/insurance-night.ts#disasterRecoveryRoomCents` |
| 3 | Medium | `evaluateDisasterAid` trusts caller document lists | `engine/disaster-aid.ts#evaluateDisasterAid` |
| 4 | Medium/Low | Filing tool requires the other kind's documents vs status readout | `registry/logistics.ts#file_disaster_aid_documents` |
| 5 | Low | `eventLossCents` can reach 2× exposure vs doc saying never above exposure | `engine/events-breadth.ts#eventLossCents` |
| 6 | Low | Claim readiness hides missing documents behind late notice | `engine/insurance-engine.ts#cropClaimReadiness` |

## Implementation status (2026-12-30)

Re-verified against the current tree after implementing the fixes. Every
finding below is enforced by the engine/tool surface and covered by a
regression test or probe.

### 1. High — Prevented-planting indemnity bypasses the shared recovery ceiling — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` —
    computes `recoveryCapCents = disasterRecoveryCapCents(maxClaimAcres)` and
    `priorRecoveryCents = disasterRecoveryPaidCents(...)`, rejects with
    `CLAIM_DENIED` / `RECOVERY_CAP_EXCEEDED` when the cap is exhausted, and
    schedules/stores only `Math.min(indemnity, recoveryCapCents - prior)`.
  - `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (with
    `preventedPlantingClaimIdentityFor`) — re-checks the live per-event ceiling
    before paying, excludes the claim's own filing reservation, clamps the
    payment, and drops the item with a `PREVENTED_PLANTING_RECOVERY_CAP` notice
    when no room remains.
- **Tests:** `tests/disaster-aid-cap.test.ts` — `prevented planting cannot stack
  on top of paid aid for the same event`, `prevented planting clamps to the cap
  and blocks a later aid claim`, `settlement re-checks the cap when insurance
  recovery lands first` (14 pass, 0 fail overall).
- **Probe:** `probes/recheck-disaster-double-recovery.seed1.ts` —
  `aidThenPp.ppCode = CLAIM_DENIED` (`RECOVERY_CAP_EXCEEDED`), `ppThenAid`
  clamps the PP indemnity to the cap and denies the later aid claim.
- **Intentional behavior change:** prevented-planting indemnity is now bounded by
  the shared per-event recovery ceiling (`DISASTER_AID_MAX_RATE_CENTS` × acres),
  so an unaffected PP claim can be clamped below the raw policy guarantee.

### 2. Medium — Shared ceiling does not bind insurance-only settlement — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents` —
    removed the aid-filing/`aidPosted` gate; any qualifying catalog event
    covering `claimLossDay` now supplies a ceiling sized from the aid filing's
    acres (when present) or the policy's `insuredAcres`.
- **Tests:** `tests/unit/engine/insurance-claims.test.ts` — `insurance-only
  settlement is capped without an aid filing` (13 pass, 0 fail overall).
- **Probe:** `insuranceOnlySettlement.settledCents = 480000 = cap` for a 40-acre
  loss with no aid filing (previously the full APH indemnity escaped the cap).
- **Intentional behavior change:** the shared per-event ceiling is universal
  across aid, prevented planting, and crop insurance settlement whenever a
  qualifying catalog event covers the reported loss day.

### 3. Medium — `evaluateDisasterAid` trusts caller-supplied document lists — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` — derives the
    required set from `aidRequiredDocuments(input.kind)`; the caller-supplied
    `input.requiredDocuments` is now optional and ignored.
- **Tests:** `tests/disaster-aid-cap.test.ts` — `evaluateDisasterAid derives
  required documents from the aid kind`.
- **Probe:** `engineDocGate.code = MISSING_DOCUMENT` for an empty filing with
  `requiredDocuments: []`.

### 4. Medium/Low — Filing tool and status readout disagree — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` —
    accepts an optional `kind` (`feed` | `grazing`) and requires
    `aidRequiredDocuments(kind)`; omitting `kind` keeps the full union contract.
    Description updated.
- **Tests:** `tests/disaster-aid-cap.test.ts` — `the filing tool accepts the
  kind-specific pair the status readout publishes`.
- **Probe:** `statusVsFiling.required = ['feed_inventory','loss_evidence']`,
  `fileCode = OK`.

### 5. Low — `eventLossCents` docs claimed "never exceeds quoted exposure" — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/events-breadth.ts` — exports
    `EVENT_LOSS_COMPOUND_CEILING = 2`; `eventLossCents` clamps compound factors
    to it.
  - `lat.md/events-markets.md#Event magnitude and breadth` — corrected to state
    the bound is 2× the quoted exposure and references the exported ceiling.
- **Tests:** `tests/unit/engine/compound-disaster-implementation.test.ts` —
  `event loss is bounded at the exported compound ceiling` (12 pass, 0 fail).

### 6. Low — `cropClaimReadiness` masked missing documents behind late notice — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness` — returns the
    combined `late_notice_and_missing_documents` reason when both gates fail,
    while single-failure reasons remain unchanged.
- **Tests:** `tests/unit/engine/insurance-claims.test.ts` — `a claim that is both
  late and undocumented reports both gates`.

### 7. Info — Pre-existing surrounding test drift

- `tests/unit/engine/enh-prevented-planting.test.ts` — stale 100-acre enrollment
  fixtures updated to the farm's actual acreage; 7 pass, 0 fail.
- `tests/unit/engine/enh-insurance-policy-authority.test.ts` — stale enrollment
  acreage and event-start-day fixtures updated; 8 pass, 0 fail.
- `tests/unit/tools/tier0-economic-exploits.test.ts` — still has pre-existing
  unrelated failures (unrelated non-crop quote validation, caller-override
  schema rejection, and processor pricing calibration); not caused by this
  report's changes and left as documented surrounding drift.
