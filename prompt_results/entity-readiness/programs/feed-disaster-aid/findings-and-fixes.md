# Findings and fixes - `feed_disaster`

No runtime probe. All findings source-verified.

## FD-01 (High -> High) - Recovery cap and dedupe can be bypassed with a different `fieldId`

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey` (`:156-162`), used at `disaster-aid.ts:457-461` and `src/farmbench/tools/registry/disaster-aid.ts:278-284`; dedupe `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey` (`:71-78`)
- **Why it matters**: the shared recovery bucket is `disaster_recovery:<event>:<fieldId|farm>:<year>`. A claim filed with `fieldId=F` writes one bucket; a second claim for the same event/year filed without a field (or another field) reads a different bucket with `priorRecoveryCents = 0` and can recover up to the full cap again. The dedupe key also includes `fieldId`, so the second claim is not refused as `ALREADY_FILED`. This is an economic double-recovery.
- **Correction**: the original cited the dedupe helper as engine `disaster-aid.ts:70-78` and the bucket write as `:278-285`; both live in `src/farmbench/tools/registry/disaster-aid.ts`. Scope is also incomplete: `get_disaster_aid_status` reports `priorRecoveryCents` from the farm-level bucket only (`engine/disaster-aid.ts:289-294`), so a field-keyed claim is invisible in status too - same root cause.
- **Exact fix**: make the recovery and dedupe keys field-independent (key only on event/year, or on the farm-level event), or, when `fieldId` is supplied, also read the farm-level bucket, e.g. `priorRecovery = max(paid(F), paid(undefined))` and write both. Prefer a single `disaster_recovery:<event>:<year>` key.
- **Improved fix**: keying only on event/year is right, but `insuredRecoveryCentsForEvent` filters policies by `fieldId` when one is supplied (`engine/disaster-aid.ts:181`). Once the cap is farm-level, pass `undefined` to the insurance offset so every policy covering the event is counted; otherwise a field-keyed claim still gets a smaller prior-recovery offset than a farm-level one. Apply the same key change to the second writer in `src/farmbench/tools/registry/programs.ts:353-363` (`apply_grant` shares `disasterRecoveryKey`).
- **Regression scenarios**:
  - Positive: claim event E on field F, then claim E with no field -> `CLAIM_DENIED` (`RECOVERY_CAP_EXCEEDED`) or `ALREADY_FILED`.
  - Negative: claim E in a new year -> `OK`.

## FD-02 (Medium) - 45-day lag is truncated at year end

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts#evaluateDisasterAid` (`:507`); `tools/registry/disaster-aid.ts:266-268`
- **Why it matters**: `dueDay = min(365, reportedDay + DISASTER_AID_LAG_DAYS)`, and `dueYearIndex` is derived from that clamped value, so claims filed late in the year pay early (as little as 0 days) instead of rolling into the next year. This is a partial mechanic and makes the advertised lag inaccurate.
- **Re-verified**: `src/farmbench/engine/disaster-aid.ts:507` still clamps; `src/farmbench/tools/registry/disaster-aid.ts:266-268` still derives the year from the clamped value (source-verified).
- **Exact fix**: return an unclamped absolute due day (`reportedDay + 45`) and let the caller compute `dueYearIndex = year + floor((dueDayRaw - 1) / 365)`, `dueDay = ((dueDayRaw - 1) % 365) + 1` - the same pattern already used at `programs.ts:415-418`.
- **Fix note**: the pattern is in `src/farmbench/tools/registry/programs.ts:415-418` (the engine `programs.ts` does not contain it). The fix is valid as written, but it only works if the `Math.min(365, ...)` is removed from `evaluateDisasterAid`; the modulo alone on a clamped value changes nothing.
- **Regression scenarios**:
  - Positive: report on day 340 -> `dueYearIndex = year + 1`, `dueDay = 20`.
  - Negative: report on day 100 -> `dueYearIndex = year`, `dueDay = 145`.

## FD-03 (Medium) - Status tool hides events until a filing exists

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts#disasterAidStatus` (`:249-316`)
- **Why it matters**: for each active event, the row is dropped unless a filing exists *and* it already contains the required documents (`:272-278`). An agent that has an active drought but has not filed yet sees an empty `events` list and only a generic `enablingTool`; it cannot discover which event or loss day to file against.
- **Re-verified**: symbol now spans `:249-316`; the row gate is `:272-278` and the countdown is `:296-299` (source-verified). `lat.md/information-programs.md:37` documents the current "only live events with filed documents" behaviour, so the fix also needs that design note updated.
- **Exact fix**: always emit a row for an active event, with `filed: false`, `documents: filing?.documents ?? []`, `lossDay: filing?.lossDay ?? state.clock.day`, and `daysToNoticeDeadline` only when a filing exists.
- **Fix note**: valid, but pair it with FD-04. The status row publishes the kind-specific `requiredDocuments` (two ids) while `file_disaster_aid_documents` still demands all three (`logistics.ts:2168-2177`); emitting unfiled rows without fixing FD-04 would hand the agent an incomplete document list.
- **Regression scenarios**:
  - Positive: active drought with no filing -> one row with `claimed: false`, `requiredDocuments`, and the filing tool named.
  - Negative: no active event -> empty list.

## FD-04 (Medium) - Filing requires more documents than the claim

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (`:2168-2177`); `disaster-aid.ts#REQUIRED_AID_DOCUMENTS` (`:55-58`), `#aidRequiredDocuments` (`:217-221`)
- **Why it matters**: the filing tool requires all canonical documents (`feed_inventory`, `pasture_records`, `loss_evidence`), while a feed claim needs only `feed_inventory` + `loss_evidence`. An agent following the claim's stated requirements is blocked at filing with `MISSING_DOCUMENT`, and the requirement is not disclosed by the claim tool.
- **Re-verified**: `logistics.ts:2168-2177`, `engine/disaster-aid.ts:55-58` and `:217-221` (source-verified).
- **Exact fix**: validate the filing against the kind-specific set (`aidRequiredDocuments(kind)`), or accept a `kind` argument on the filing tool and require only that kind's documents; keep `loss_evidence` mandatory.
- **Improved fix**: `recordAidFiling` keeps one filing per event/year (`engine/disaster-aid.ts:88-108`), shared by feed and grazing. Relaxing the filing tool to a kind-specific set means a second kind's filing replaces the first, so both kinds can never be claimed on the same event. Either store filings per `event/kind/year`, or keep the union requirement at filing and instead disclose the full set from `claim_disaster_aid`/status. Do not apply the kind-specific relaxation without one of those.
- **Regression scenarios**:
  - Positive: feed filing with `feed_inventory` + `loss_evidence` -> `OK`.
  - Negative: filing without `loss_evidence` -> `MISSING_DOCUMENT`.
  - Regression guard: feed claim then grazing claim on the same event both resolve their own filing docs.

## FD-05 (Low -> Low) - `feed_disaster` definition in `DISASTER_PROGRAMS`

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:88-100` vs the gate at `:299-315`
- **Why it matters**: `apply_grant` now returns `UNSUPPORTED` for `feed_disaster`, so the definition is unreachable from the public surface. It is harmless but misleading to anyone tracing the disaster path, and the resolved-notes claim that FD-01 holds depends on that gate, not on this definition.
- **Correction**: the definition is not dead. `close_program_documents` resolves `DISASTER_PROGRAMS[programId]` at `programs.ts:1301-1303` to derive `requiredDocuments` (`feed_inventory`, `loss_evidence`), so it is publicly reachable. The `apply_grant` gate at `:299-315` is real (source-verified), but the "unreachable" premise is wrong.
- **Exact fix**: delete the `feed_disaster`/`grazing_disaster` entries from `DISASTER_PROGRAMS` (or annotate them as claim-path-only) and keep the constants in `disaster-aid.ts`.
- **Improved fix**: do not delete the entries while `close_program_documents` depends on them; it would silently downgrade that tool to `VALIDATION_ERROR` unless the caller passes explicit `requiredDocuments`. Either move the document lists to a dedicated map consumed by `close_program_documents`, or keep the entries and add a comment that `apply_grant` redirects to `claim_disaster_aid`.
- **Regression scenarios**:
  - Positive: `apply_grant` with `programId: feed_disaster` still returns `UNSUPPORTED` with `enablingTool: claim_disaster_aid`.
  - Negative: `claim_disaster_aid` still pays.
  - Regression guard: `close_program_documents` with `programId: feed_disaster` still resolves its two required documents.

## FD-06 (Low) - Status `kind` silently coerces unknown values to feed

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/quotes.ts:905-906`
- **Why it matters**: `kind === 'grazing' ? 'grazing' : 'feed'` means a typo such as `kind: 'graze'` silently returns feed status instead of a validation error, so an agent can act on the wrong program's pool and documents.
- **Re-verified**: the coercion is at `quotes.ts:905-906` (the original `:903-907` range was stale by two lines); `stringArgAny(input, 'kind') || 'feed'` also turns an empty string into feed (source-verified).
- **Exact fix**: validate `kind` against `DISASTER_AID_KINDS` and return `VALIDATION_ERROR` with the allowed values otherwise.
- **Regression scenarios**:
  - Positive: `kind: 'graze'` -> `VALIDATION_ERROR`.
  - Negative: `kind: 'grazing'` returns grazing status.

## New findings (enhancement pass)

## NEW-01 - 30-day notice and loss day trust caller-supplied days, not the clock

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/disaster-aid.ts:112` (`reportedDay = numberArg(input, 'reportedDay', state.clock.day)`), `:157-171`; `src/farmbench/engine/disaster-aid.ts:360-384`; `src/farmbench/engine/non-crop-insurance.ts:103-117`
- **Why it matters**: the notice check is `claimNoticeMet(lossDay, reportedDay, 30)`, but `reportedDay` is whatever the caller passes (only integer/range validated at `disaster-aid.ts:360-364`), and neither `lossDay` nor `reportedDay` is checked against `state.clock.day`. `AidFiling` stores no filing day (`engine/disaster-aid.ts:61-67`), so a claim filed long after the event can assert `reportedDay = lossDay + 5` and pass; a loss day in the future also passes when an event covers it. The advertised 30-day notice is therefore not enforced.
- **Exact fix**: derive `reportedDay` from `state.clock.day` (ignore the caller value and echo it in `ignoredArgs`, as the insurance tools do at `tools/registry/insurance.ts:489`, `:923`, `:1221`), reject `lossDay > state.clock.day`, and persist `filedDay` in `AidFiling` so the claim verifies against the filing rather than the request.
- **Regression scenarios**:
  - Positive: loss on day 10, claim on day 60 with `reportedDay: 20` -> `DEADLINE_PASSED` (or `VALIDATION_ERROR` for the forged day).
  - Negative: loss on day 10, claim on day 20 -> `OK`.
  - Negative: future `lossDay` beyond the clock -> `VALIDATION_ERROR`.

## NEW-02 - Insurance recovery is double-counted in the shared recovery bucket

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/disaster-aid.ts:278-284` (bucket write); `src/farmbench/engine/disaster-aid.ts:193-211` (bucket + insurance read), `:181-190` (insurance sum)
- **Why it matters**: `priorRecoveryCents` already includes settled insurance for the event (`disasterRecoveryPaidCents` = aid bucket + `insuredRecoveryCentsForEvent`), but the write persists `priorRecoveryCents + paymentCents` into the aid bucket. The next claim reads that bucket and adds the same insurance again, so the remaining cap shrinks by the insurance amount twice and a legitimate second claim can be falsely denied with `RECOVERY_CAP_EXCEEDED` or underpaid. The same write pattern exists in `apply_grant` (`tools/registry/programs.ts:485-486`).
- **Exact fix**: store aid-only cents in the bucket, e.g. `bucketAid = (decision.priorRecoveryCents ?? 0) - insuredRecoveryCentsForEvent(state, eventId, fieldId, year)`, then write `bucketAid + decision.paymentCents`; or keep separate `disaster_recovery_aid` and `disaster_recovery_insured` buckets. Apply to both writers.
- **Regression scenarios**:
  - Positive: insurance settles 500,000 c on event E; claim pays P; a second claim on E sees prior recovery = aid + 500,000 once, not aid + 1,000,000.
  - Negative: no insurance settlement -> prior recovery and payment unchanged.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
| --- | --- | --- | --- |
| FD-01 | High | Corrected (symbol file, scope) | High |
| FD-02 | Medium | Confirmed | Medium |
| FD-03 | Medium | Confirmed | Medium |
| FD-04 | Medium | Confirmed (fix needs improvement) | Medium |
| FD-05 | Low | Corrected (premise "dead" wrong) | Low |
| FD-06 | Low | Confirmed | Low |
| NEW-01 | - | New | High |
| NEW-02 | - | New | Medium |

Counts: 4 confirmed, 2 corrected, 0 invalidated, 2 new.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-DISASTER-DAYS` - Disaster notice window and loss day use the persisted clock. Source: `tools/registry/disaster-aid.ts; engine/disaster-aid.ts; tools/registry/logistics.ts`. Test: `tests/unit/tools/enh-disaster-notice-days.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
