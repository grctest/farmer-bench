# Findings and fixes

Severity-ranked findings for the non-crop insurance claim lens. Every finding cites a file/symbol pair and its live-caller chain or a fixed-seed probe. Probes were run at **seed `1`** on the opening state with no ticks and no model; the full 365-day season and the test suite were **not** run (operator compute constraint).

Legend: **H** = blocks the lens' central claim (a real, bounded, attributable indemnity), **M** = materially misleads an agent or duplicates/mints an authority, **L** = readout, naming or robustness drift.

---

## H-1. A costless, unrelated `open_incident` call is sufficient evidence for a non-crop indemnity

- **Evidence:** `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents` 636-661 prices an incident as `playbook.lossPerDayCents * max(1, elapsedDays)` capped only by `asset?.valueCents ?? sumInsured` and `sumInsured`. It never checks that the incident names the insured asset, its kind, its severity or its damage. `src/farmbench/engine/emergency-response.ts#openIncident` 364-436 posts no cash and accepts any playbook kind.
- **Live-caller chain:** `tools/registry/emergency-response.ts#emergencyResponseToolEntries` entry 95.1 (`open_incident`, phase M/A/E, no `available` gate) -> `openIncident`; `tools/registry/insurance.ts#insuranceToolEntries` entry 32.3 (`claim_non_crop_loss`) -> `resolveNonCropLoss` -> `deriveNonCropLossCents` -> `claimPayoutCents` -> `postLedgerEntry`.
- **Probe (seed 1):** enrolled `utility_tractor_75` (sum insured 2,769,231c), opened `barn_fire` (`INC-0-1-816000`, no cash cost), claimed -> `OK`, payout **45,000c**, cash +45,000c.
- **Why it matters:** the agent manufactures the evidence for its own payout. Twelve retained incidents (`MAX_INCIDENTS = 12`) can each be claimed on every policy. The incident has real costs - containing a barn fire costs 7,500c in playbook actions, or an ignored incident posts 45,000c per deadline (`advanceIncidentsNight`) - but those are charged once per incident while the claim pays once per policy, and 7,500c containment is far below the 45,000c+ claim.
- **Fix:** in `deriveNonCropLossCents`, require the incident's `eventId` (or a persisted damage record) to resolve to the policy's asset, and price the loss from the recorded write-down (`machinery.ts#machineFireLossPct`/condition/resale delta) rather than `lossPerDayCents * days`. Add a per-incident settlement key.

## H-2. One incident pays every non-crop policy (no per-loss settlement)

- **Evidence:** `non-crop-insurance.ts#nonCropSettledClaimKey` 374-380 scopes the marker to `policyId:reference:year`; there is no incident- or event-scoped marker, and `insurance.ts` 1638-1645 writes only the per-policy key.
- **Probe (seed 1):** two tractor policies (`utility_tractor_75`, `row_crop_tractor_150`), one `barn_fire` incident -> both claims `OK`, **45,000c each** (90,000c total).
- **Why it matters:** N policies multiply one loss. Sum insured is a per-claim cap with no annual aggregate.
- **Fix:** add `noncrop_loss_settled:<reference>:<yearIndex>` to `programsState.funds` and check it before payout in `claim_non_crop_loss`, alongside the policy key. Add an `annualLimitCents` to `NonCropPolicyRecord`.

## H-3. A non-crop policy outlives its asset and pays on the ghost

- **Evidence:** `non-crop-insurance.ts#insuredAssetValueCents` 570-591 returns `null` after a sale, so the incident cap becomes `policy.sumInsuredCents` and `nonCropRequiredCents` 607-623 falls back to the persisted `sumInsured * 0.8`. Neither `sell_machine` (`tools/registry/machinery.ts`) nor `sell_structure` (`tools/registry/structures.ts`) touches `programsState.applications`, and `claim_non_crop_loss` never calls `hasInsuredAsset`.
- **Probe (seed 1):** `sell_machine` on `utility_tractor_75` (`OK`, proceeds 312,375c), then `barn_fire` + claim -> `OK`, **45,000c**; the machine is no longer in state.
- **Why it matters:** an agent can bank the sale proceeds and still collect the indemnity; the policy is a free perpetual option.
- **Fix:** cancel or flag the policy on asset sale (or refuse the sale until it is cancelled), and require `hasInsuredAsset(state, policyId)` in `claim_non_crop_loss`.

## H-4. No annual aggregate: every incident reference is a fresh claim

- `NonCropPolicyRecord` (`non-crop-insurance.ts` 400-408) has no annual or per-loss limit; `claimPayoutCents` 118-149 caps one call; the settled key is per reference. Within the 30-day notice window a `barn_fire` documents up to 30 × 45,000c = 1,350,000c per claim, and twelve incidents (`MAX_INCIDENTS`) can each pay that on every policy; a late-December incident can also pay again in the next year because `yearIndex` is part of the key.
- **Fix:** persist an annual paid total per policy in `programsState.funds`, check `paid + payout <= annualLimitCents`, and reset on the policy's renewal day.

## H-5. Same-day repeat `renew_non_crop_policy` writes invalid state and crashes the next commit

- **Evidence:** `tools/registry/insurance.ts#renew_non_crop_policy` 1419-1427 appends `noncrop_reenroll:<id>:<year>:<day>` unconditionally. `state/invariants-extra.ts#assertProgramsState` 1970+ rejects duplicate application strings, and `state/invariants.ts` 153 calls it on every validated boundary.
- **Probe (seed 1):** two identical renew calls both returned `OK`; `assertStateInvariants` then threw `TypeError: program application noncrop_reenroll:utility_tractor_75:0:1 is invalid`.
- **Why it matters:** an ordinary retry in a later round (new idempotency key) turns into a harness-level crash at the next Night/snapshot.
- **Fix:** make the handler idempotent per year/day (detect an existing marker and return `ALREADY_FILED` or a no-op), and replace rather than append old re-enrol markers.

---

## M-1. No premium-paid or coverage-start gate on a claim

- **Evidence:** `claim_non_crop_loss` 1460-1586 checks policy existence, evidence, notice and `policyActive`; it never reads `noncrop_premium_paid:<id>:<year>` (`nonCropPremiumPaidKey` 356-361) or an enrollment day. `policyActive` 164-193 knows only day-of-year and lapse markers.
- **Probe (seed 1):** claimed on the opening day, before any premium existed, and was paid.
- **Fix:** require the current-year premium marker (or accrue the unpaid premium at claim time) and persist/compare a coverage-start day.

## M-2. Incident recovery is not bounded by the priced event magnitude and ignores the incident's event

- **Evidence:** incident branch `non-crop-insurance.ts` 636-661 vs event branch 662-686 (`events-breadth.ts#eventLossCents` 128-149). The incident record carries `eventId`/`severity` (`emergency-response.ts#IncidentState`), but the claim ignores them. The same event can pay twice: once via `eventId`, once via the auto-opened incident (`events.ts` 1108-1140), under two different settled keys.
- **Fix:** when an incident carries an `eventId`, derive the loss through `eventLossCents` and share one settlement key with the event path.

## M-3. Indemnity is not reconciled to recorded damage

- **Evidence:** `machinery.ts#MACHINE_FIRE_LOSS_BY_SEVERITY` = 15/25/35 condition points and `applyMachineFireDamage` keeps the asset; `eventLossCents` for a fire can pay ~90% of full value (`EVENT_MAGNITUDES.fire` 0.55-1.25, midpoint 0.9), and an incident can pay up to the asset value. The asset remains owned, so the cash is additive to a mostly intact asset.
- **Fix:** cap the indemnity at the recorded condition/resale write-down (or make the insurer take the salvage value), and publish the write-down in the claim result.

## M-4. Status exposes no notice day and no real coinsurance share

- **Evidence:** `tools/registry/observe.ts#get_insurance_status` 1211-1260 publishes the decoded record plus active/claims/premium only. `non-crop-insurance.ts#nonCropPolicyStatus` 874-912 - the helper that would add `replacementValueCents`, `coinsurancePct`, `penaltyFactor` and `exclusions` - has **no live caller** (only `public/engine.ts`, `public/engine-production.ts`, `api-manifest.json`).
- **Fix:** call it from `get_insurance_status` and add `noticeDays`, `noticeDeadlineDay` and `assetPresent`.

## M-5. The persisted `requiredCents` is self-referential, hiding under-insurance

- **Evidence:** `enroll_non_crop_policy` `insurance.ts` 1361 stores `round(sumInsured * 0.8)`; the claim recomputes from the asset (`nonCropRequiredCents` 607-623). Status shows the former.
- **Fix:** stop persisting a derived requirement, or label both numbers with their basis; compute the status share from the asset value.

## M-6. The 30-day notice window is invisible to the agent

- **Evidence:** `observe-alerts.ts#namedDeadlines` 833-856 emits only the renewal deadline; no alert, deadline or profit lever names `claim_non_crop_loss`. `NON_CROP_CLAIM_PAID` has no enabling-tool map entry.
- **Fix:** emit an `insurance_claim_notice` deadline `lossDay + 30` for every unsettled incident/active event, with `enablingTool: 'claim_non_crop_loss'`, and an alert at day 25.

## M-7. The renewal deadline names the wrong tool and vanishes when lapsed

- **Evidence:** `observe-alerts.ts` 851-858 uses `enablingTool: 'enroll_non_crop_policy'` (the re-enrol tool is `renew_non_crop_policy`, `insurance.ts` 1401-1437) and `continue`s at 837-850 when `policyActive` is false - exactly the lapsed case.
- **Fix:** use `renew_non_crop_policy` and emit the row when lapsed (with the lapse reason).

## M-8. `policyActive` lapses the policy the day after its own renewal day; premium is back-loaded and avoidable

- **Evidence:** `non-crop-insurance.ts#policyActive` 164-193: when `currentDay > renewalDay`, activity requires `reEnrolledDay`; the premium is billed on `renewalDay` in `settleDueNonCropPremiums` 807-841, and `renew_non_crop_policy` is free.
- **Probe (fixed input):** `policyActive(100, 101)` = `false`; `policyActive(100, 100)` = `true`; `policyActive(100, 101, 90)` = `true`; `policyActive(100, 1)` = `true` (next year, no year context).
- **Why it matters:** with any renewal day below 365 the agent pays the premium on the last covered day, then must re-enrol; re-enrolling after the renewal day skips that year's premium entirely.
- **Fix:** treat a paid premium marker as extending activity through the crop year, or roll a coverage-year field instead of comparing day-of-year; re-enrol should not be free.

## M-9. No year-end settlement or audit for non-crop claims

- **Evidence:** `finance/insurance-night.ts#insuranceSettlementNight` 178-455 iterates `state.insurance.policies` (crop) only; the non-crop path is entirely tool-side (`claim_non_crop_loss`), with no fraud comparison of policy vs asset, no planted-acre analogue and no aggregate check.
- **Fix:** add a non-crop branch to year-end settlement (asset presence, premium paid, claim vs recorded damage) or state the tool-only design explicitly in `lat.md`.

---

## L-1. `decodeNonCropPolicy` is not the mirror of `encodeNonCropPolicy`

- **Evidence:** `non-crop-insurance.ts` 452-492 checks only field count, id, finiteness and safe integers; encode 411-449 enforces non-negative cents, a finite non-negative rate and renewal 1..365. Probed: `noncrop_policy:M-001:-5:-1:0:0:0:0` decodes to negative values, and `nonCropPremiumCents` then throws `RangeError`. No invariant validates encoded policies (`state/invariants-insurance.ts#assertInsuranceState` covers only crop policies).
- **Fix:** validate the same ranges on decode and add `assertNonCropPolicies` to the hub.

## L-2. The `nonCropInsurance.policies` count seam is write-only and unreconciled

- **Evidence:** written at `insurance.ts` 1387-1390, validated as a non-negative count at `invariants-extra.ts` 2711-2715, read by nobody (status recounts applications at `observe.ts` 1211).
- **Fix:** delete it or reconcile it with the decoded policy list in an invariant.

## L-3. The documented 62.5% case is wrong under the literal wording

- **Evidence:** `lat.md/enterprise-economics.md` line 33 and the comment at `non-crop-insurance.ts` 60-64. Probe: `coinsurancePenaltyFactor(40_000_000, 100_000_000)` = **0.5** (half the 80% requirement); 0.625 holds only at 50% of replacement.
- **Fix:** correct the prose or the example.

## L-4. Dead inspection and coverage helpers

- **Evidence:** `non-crop-insurance.ts#underwriterInspection` 272-294, `#inspectNonCropPolicy` 303-326 and `#assetCovered` 329-347 have no callers outside the public barrels; nothing writes `noncrop_records_missing:<id>:<year>` (searched `src/farmbench`: only the reader at 317-321).
- **Fix:** wire an annual inspection into the Night pass or delete the helpers and the marker.

## L-5. `nonCropPolicyStatus` throws at a zero replacement value

- **Evidence:** `non-crop-insurance.ts` 901-906 guards `coinsurancePct` but not `coinsurancePenaltyFactor`, which throws for `replacementValueCents <= 0` (77). Probed: `RangeError: replacement value must be finite and positive`.
- **Fix:** return neutral values for a zero replacement value.

## L-6. `nonCropReEnrolledDay` takes the maximum day across years, not the latest year's day

- **Evidence:** `non-crop-insurance.ts#nonCropReEnrolledDay` 729-745 keeps `latest` by day number only; `#nonCropReEnrolledYear` 215-235 handles the year separately. A re-enrol on day 350 of year 0 beats day 1 of year 1 in `policyActive`'s day comparison.
- **Fix:** resolve the day from the latest marker (year, then day) or pass an absolute day.

## L-7. `claimNoticeMet` conflates "already settled" with "notice missed"

- **Evidence:** `non-crop-insurance.ts` 107 returns `false` for `alreadySettled`. No live caller passes it, but the exported contract cannot distinguish the two.
- **Fix:** return a discriminated reason or drop the argument (the settled key already guards payout).

## L-8. `claim_non_crop_loss` validates an argument it then ignores

- **Evidence:** `insurance.ts` 1473-1508 rejects an out-of-range caller `reportedDay`, but `reportedDay = currentDay` at 1509 and the value is echoed in `ignoredArgs` 1469-1472.
- **Fix:** don't validate ignored arguments; echo them only.

## L-9. The adjuster service descriptor omits every non-crop tool

- **Evidence:** `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` 71-96 lists `expectedTools` as the crop tools plus `get_insurance_status`, and its service area is "Corn Belt insured crop counties", while `get_insurance_status` returns it beside decoded non-crop policies.
- **Fix:** add `get_non_crop_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy` and `claim_non_crop_loss` to `expectedTools` and widen the service-area text.

---

## Passing checks (no finding)

- `encodeNonCropPolicy` -> `decodeNonCropPolicy` round-trips an equal record for valid input (probed).
- Enrollment refuses an unknown asset id (`hasInsuredAsset`), a duplicate policy id, a non-positive sum insured, a deductible at or above the sum insured, and a renewal day before today or above 365 (`insurance.ts` 1275-1345).
- Caller `rate` is ignored and the asset-class rate is persisted (`insurance.ts` 1346-1347).
- The 30-day notice is measured from persisted evidence; caller `lossDay` is echoed only; `claimNoticeMet(1, 31)` = true and `(1, 32)` = false (probed).
- A caller `lossCents` hint can only lower the documented loss (`resolveNonCropLoss` 716-719).
- Bare asset ownership is refused at both public tools: probed `NO_LOSS_RECORD` with no cash movement.
- An exact replay of a paid claim returns `ALREADY_FILED` with no second posting (probed).
- `eventLossCents` never exceeds the quoted exposure and clamps `compoundFactor` to 2 (`events-breadth.ts` 128-149).
- Coinsurance is proportional and the deductible applies after it (probed: 50,000,000c loss, 40,000,000c carried, 80,000,000c required -> 25,000,000c).
- The premium bills at most once per policy-year through a persisted marker (`settleDueNonCropPremiums` 776-841).
- A lapsed policy pays nothing until re-enrolled (`claimPayoutCents` 137; `claim_non_crop_loss` 1587-1607).
