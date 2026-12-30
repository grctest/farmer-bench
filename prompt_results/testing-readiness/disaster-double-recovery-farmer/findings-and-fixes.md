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
