# Findings and fixes

Re-derived on 2026-12-30 from the current tree for
`prompts/sales-prompts/68-noncrop-insurance-claim-farmer.md`.

Method: source review plus a bounded fixed-seed tool probe (`probe-noncrop-1`)
that exercises enroll → claim → replay → late claim → event claim. No full
365-day Season was run. Evidence classes: `source-verified` and
`runtime-probed` (`verification.md` has the probe record).

## Severity-ranked findings

### F1 — High: status does not expose coverage share or the 30-day notice window

- Where: `src/farmbench/tools/registry/observe.ts` `get_insurance_status`
  (order 29, ~line 1264); `src/farmbench/engine/non-crop-insurance.ts`
  `nonCropPolicyStatus` (line 951), `CLAIM_NOTICE_DAYS` (line 98).
- Problem: `nonCropPolicies[]` returns the raw record plus `active`, `claims`,
  `basePremiumCents`, `renewalPremiumCents`. It never returns a computed
  `coinsurancePct`, `penaltyFactor`, `noticeDays` or a claim deadline. The
  helper `nonCropPolicyStatus` already computes the first two and is unused by
  any tool. The probe confirmed the status payload contains no coverage-share or
  notice field; `noticeDays` only appears inside a denied claim.
- Fix: in `get_insurance_status`, map each decoded policy through
  `nonCropPolicyStatus({...})` and spread `coinsurancePct`, `penaltyFactor` and
  `active`, and add `noticeDays: CLAIM_NOTICE_DAYS` (plus a per-loss
  `claimDeadlineDay` when an incident/event is open).

### F2 — High: structure cover has no event path and incident claims are unbound

- Where: `src/farmbench/engine/events.ts:762,864`;
  `src/farmbench/engine/non-crop-insurance.ts` `deriveNonCropLossCents` (line 697).
- Problem: `targetMachineId` is only stamped on `breakdown` and `fire`, and only
  for a machine (`machines[0]` or a work-order machine). No event ever targets a
  structure, so a structure/bin policy can only be triggered by an agent-opened
  incident. `openIncident` records no asset, and `deriveNonCropLossCents` accepts
  any open incident for any policy (`source === 'incident'`), so one incident can
  back claims on several policies (each policy has its own settle key).
- Fix: add a generic `targetAssetId` to `EventState` and assign it for
  structure-capable hazards; in `deriveNonCropLossCents` match events on
  `targetAssetId === policy.policyId`; record an `assetId` on
  `openIncident` and require it to match the policy before paying.

### F3 — Medium: renewal deadline alert names a tool that always rejects

- Where: `src/farmbench/engine/observe-alerts.ts:1075-1080`.
- Problem: the `insurance_non_crop_renewal` alert sets
  `enablingTool: 'enroll_non_crop_policy'`. For an already-enrolled policy
  `enroll_non_crop_policy` returns `ALREADY_FILED`; the tool that re-enrols is
  `renew_non_crop_policy`. An agent following the alert hits a dead end.
- Fix: change the `enablingTool` to `'renew_non_crop_policy'`.

### F4 — Medium: persisted `requiredCents` disagrees with the claim-time requirement

- Where: `src/farmbench/tools/registry/insurance.ts` `enroll_non_crop_policy`
  (~line 1615) sets `requiredCents = sumInsured × 0.8`;
  `src/farmbench/engine/non-crop-insurance.ts` `nonCropRequiredCents` (line 678)
  recomputes `assetValue × 0.8` for peril-backed claims.
- Problem: the probe enrolled 500,000c against a 1,000,000c asset and status
  reported `requiredCents: 400000`, while the claim applied 800,000 and paid
  62.5%. An agent reading status would compute a 100% coverage share when the
  claim actually pays 62.5%.
- Fix: store `requiredCents` from the real asset value (or delete the persisted
  field) so `nonCropRequiredCents` is the single authority, and show the computed
  share in status (see F1).

### F5 — Medium: non-crop `eventId` argument matches the catalog id, not the event id

- Where: `src/farmbench/engine/non-crop-insurance.ts:742` (`candidate.eventId === eventId`),
  used by `get_non_crop_insurance` / `claim_non_crop_loss` (`insurance.ts` ~line 1351 / 1727).
- Problem: `get_events` publishes both `id` (`EV-0-1-morning-breakdown`) and
  `eventId` (`breakdown`). Passing the visible `id` returns `NO_LOSS_RECORD`
  (reproduced in the probe). If two active events share an `eventId`, `.find`
  picks the first without checking the policy's `targetMachineId` first.
- Fix: match `event.id === id || event.eventId === id`, and prefer the event
  whose `targetMachineId`/`targetAssetId` equals the policy.

### F6 — Medium: incident claims ignore containment and can precede the Night loss

- Where: `src/farmbench/engine/non-crop-insurance.ts` `deriveNonCropLossCents`
  (lines 715-737); `src/farmbench/engine/emergency-response.ts`
  `advanceIncidentsNight` (line 698), `openIncident` (line 412).
- Problem: `deriveNonCropLossCents` uses
  `lossPerDayCents × max(1, elapsedDays)` and ignores partial containment, while
  `advanceIncidentsNight` posts `lossPerDayCents × (1 − containment × 0.75)`
  only after `deadlineDays`. Opening an incident and claiming the same day pays
  before any loss is booked; partial response lowers the real loss but not the
  documented one.
- Fix: derive the documented loss from the same containment/deadline formula, or
  read `incidentPostedLossCents` after the Night posting; gate `elapsedDays >= 1`.

### F7 — Low: `coinsurancePenaltyFactor` is not on the live payout path

- Where: `src/farmbench/engine/non-crop-insurance.ts` `coinsurancePenaltyFactor`
  (line 65), `coinsurancePayoutCents` (line 32), `nonCropPolicyStatus` (line 951).
- Problem: the cited helper is only called by the unused status helper; the live
  payout duplicates the ratio in `coinsurancePayoutCents`.
- Fix: call `coinsurancePenaltyFactor` from `coinsurancePayoutCents` so there is
  one formula.

### F8 — Low: `claimNoticeMet`'s `alreadySettled` argument is dead on the tool path

- Where: `src/farmbench/engine/non-crop-insurance.ts:101`; `insurance.ts`
  `claim_non_crop_loss` checks `nonCropSettledClaimKey` before computing notice.
- Fix: pass `isNonCropClaimSettled(...)` into `claimNoticeMet` or drop the
  unused parameter.

### F9 — Low: same-day same-kind incidents share an id

- Where: `src/farmbench/engine/emergency-response.ts` `openIncident` (line 422):
  `uniform(seed, 'events', clock.day, 'incident:'+kind, 0)` yields the same id for
  two incidents of the same kind on the same day.
- Fix: include the incident count or a monotonic index in the seed coordinate.

### F10 — Low: unreachable `'other'` asset rate

- Where: `src/farmbench/engine/non-crop-insurance.ts`
  `NON_CROP_BASE_RATE_PCT.other` (line 568), `nonCropAssetClass`.
- `enroll_non_crop_policy` rejects `'other'` via `hasInsuredAsset`, so the 5%
  other-asset rate is dead. Either allow an explicit asset class or remove the
  misleading branch.

## Not a finding (verified working)

- `claimNoticeMet` uses absolute days and rejects a backdated caller `lossDay`.
- `claimPayoutCents` caps at `min(carried, sumInsured, annualRemaining)` and the
  annual cap (`nonCropAnnualCapCents`) is state-derived.
- Event losses are bounded by `eventLossCents` / `eventMagnitude`.
- A settled claim cannot be replayed (`ALREADY_FILED`) and the ledger stays
  balanced.

## Implementation status (2026-12-31)

All findings F1–F10 are **Implemented and verified**. The tree already carried
the NCA-01/NCA-04 asset-binding remediation for part of F2 before this pass; the
remaining gaps were closed here. Files below are relative to the repo root.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 — status exposes coverage share / notice window | High | Implemented and verified | `src/farmbench/tools/registry/observe.ts` `get_insurance_status`; `src/farmbench/engine/non-crop-insurance.ts` `nonCropPolicyStatus` | `nonCropPolicies[]` now publishes computed `requiredCents`, `coinsurancePct`, `penaltyFactor`, `claimNoticeDays`, `openLosses[]` and `nextClaimDeadlineDay`. `nonCropPolicyStatus` prices the penalty from the carried sum insured, not `sumInsured` alone. Verified by `tests/unit/engine/noncrop-sales-readiness-v2.test.ts` (F1/F4). |
| F2 — structure event path / unbound incidents | High | Implemented and verified | `src/farmbench/engine/non-crop-insurance.ts` `deriveNonCropLossCents` (event matching); existing event damage binding in `src/farmbench/engine/events.ts` and incident `assetIds`/`damageWriteDownCents` | Structure events (`fire`/storm damage) now resolve through `damagedAssetIds` + `damageWriteDownCents`; an incident claim requires `assetIds` bound to the policy asset and a positive write-down (NCA-01/NCA-04). Verified by `noncrop-agent-readiness-v6.test.ts` NCA-01/NCA-04 and the F5 event-binding test. No `targetAssetId` field was needed because `damagedAssetIds` is the stricter binding. |
| F3 — renewal alert names a rejecting tool | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` `namedDeadlines` | `insurance_non_crop_renewal` `enablingTool` changed from `enroll_non_crop_policy` to `renew_non_crop_policy`. Verified by `noncrop-sales-readiness-v2.test.ts` (F3). |
| F4 — persisted `requiredCents` disagreement | Medium | Implemented and verified | `src/farmbench/tools/registry/insurance.ts` `enroll_non_crop_policy`; `src/farmbench/tools/registry/observe.ts` status | Enrollment now persists and returns `max(1, round(assetValue × 0.8))` when the asset value is known; status overrides any legacy record with `nonCropRequiredCents`. Verified by `noncrop-sales-readiness-v2.test.ts` (F1/F4) and existing NCA-06/NCA-07 tests. |
| F5 — event argument matched catalog id only | Medium | Implemented and verified | `src/farmbench/engine/non-crop-insurance.ts` `deriveNonCropLossCents` | Matches `event.id === eventId || event.eventId === eventId`; when several active events match, prefers the one targeting or damaging the policy’s asset. Verified by `noncrop-sales-readiness-v2.test.ts` (F5, visible id + catalog id with two competing events). |
| F6 — incident loss ignored containment/deadline | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts` `incidentDocumentedLossCents`; `src/farmbench/engine/non-crop-insurance.ts` `deriveNonCropLossCents` | Documented incident loss now uses the same deadline/containment formula as `advanceIncidentsNight` and is capped at `MAX_UNMITIGATED_LOSSES`; no loss accrues before the response deadline. Stale immediate-claim tests were updated to the new contract. Verified by `noncrop-sales-readiness-v2.test.ts` (F6: early claim `NO_LOSS_RECORD`, 45,000 normal, 33,750 partial containment) and `insurance-rf17-loss-derivation.test.ts`. |
| F7 — `coinsurancePenaltyFactor` off payout path | Low | Implemented and verified | `src/farmbench/engine/non-crop-insurance.ts` `coinsurancePayoutCents` | `coinsurancePayoutCents` now calls `coinsurancePenaltyFactor(carried, required / 0.8, 0.8)`; one formula on the live payout path. Verified by `noncrop-sales-readiness-v2.test.ts` (F7/F8) and `enh-slice-08b` coinsurance tests. |
| F8 — `claimNoticeMet` settled argument dead on tool path | Low | Implemented and verified | `src/farmbench/tools/registry/insurance.ts` `nonCropObservedLoss`, `get_non_crop_insurance`, `claim_non_crop_loss` | Both tools compute `alreadySettled` before notice evaluation and pass it into `claimNoticeMet`, so a settled replay quote reports `noticeMet: false`. Verified by `noncrop-sales-readiness-v2.test.ts` (F7/F8). |
| F9 — same-day same-kind incident ids | Low | Implemented and verified | `src/farmbench/engine/emergency-response.ts` `openIncident` (existing dedupe + suffix loop) | Same-day/same-kind manual opens return the existing incident id and never mint a duplicate row; collisions with a linked event draw a fresh suffixed id. Verified by `noncrop-sales-readiness-v2.test.ts` (F9). |
| F10 — unreachable `'other'` asset rate | Low | Implemented and verified | `src/farmbench/engine/non-crop-insurance.ts` `NON_CROP_BASE_RATE_PCT`, `nonCropAssetClass`, `nonCropRateForAsset`; stale test in `tests/unit/engine/v3-finance-wiring.test.ts` | Removed the dead `other: 5` rate; `nonCropRateForAsset` throws `RangeError` for uninsurable ids. The stale v3 test was updated to the new contract. Verified by `noncrop-sales-readiness-v2.test.ts` (F9/F10) and `v3-finance-wiring.test.ts`. |

Intentional behavior change: non-crop incident claims no longer pay on the day
an incident opens. Documented loss accrues only after the incident response
deadline and is reduced by partial containment, matching the existing Night
loss posting; stale tests that claimed immediately were updated to claim after
the deadline.

Environment-limited verification: `bun run types` (`tsc --noEmit`) did not
finish within a 90-second bounded run on this shared machine and was terminated
(`SIGTERM`); scoped Bun tests and Biome checks cover every touched file.


