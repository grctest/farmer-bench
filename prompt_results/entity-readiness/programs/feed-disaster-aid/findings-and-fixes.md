# Findings and fixes - `feed_disaster`

No runtime probe. All findings source-verified.

## FD-01 - Recovery cap and dedupe can be bypassed with a different `fieldId`

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey` (`:155-162`), used at `:457-461` and `:278-285`; dedupe `disaster-aid.ts#disasterAidDedupeKey` (`:70-78`)
- **Why it matters**: the shared recovery bucket is `disaster_recovery:<event>:<fieldId|farm>:<year>`. A claim filed with `fieldId=F` writes one bucket; a second claim for the same event/year filed without a field (or another field) reads a different bucket with `priorRecoveryCents = 0` and can recover up to the full cap again. The dedupe key also includes `fieldId`, so the second claim is not refused as `ALREADY_FILED`. This is an economic double-recovery.
- **Exact fix**: make the recovery and dedupe keys field-independent (key only on event/year, or on the farm-level event), or, when `fieldId` is supplied, also read the farm-level bucket, e.g. `priorRecovery = max(paid(F), paid(undefined))` and write both. Prefer a single `disaster_recovery:<event>:<year>` key.
- **Regression scenarios**:
  - Positive: claim event E on field F, then claim E with no field -> `CLAIM_DENIED` (`RECOVERY_CAP_EXCEEDED`) or `ALREADY_FILED`.
  - Negative: claim E in a new year -> `OK`.

## FD-02 - 45-day lag is truncated at year end

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts#evaluateDisasterAid` (`:507`); `tools/registry/disaster-aid.ts:266-268`
- **Why it matters**: `dueDay = min(365, reportedDay + DISASTER_AID_LAG_DAYS)`, and `dueYearIndex` is derived from that clamped value, so claims filed late in the year pay early (as little as 0 days) instead of rolling into the next year. This is a partial mechanic and makes the advertised lag inaccurate.
- **Exact fix**: return an unclamped absolute due day (`reportedDay + 45`) and let the caller compute `dueYearIndex = year + floor((dueDayRaw - 1) / 365)`, `dueDay = ((dueDayRaw - 1) % 365) + 1` - the same pattern already used at `programs.ts:415-418`.
- **Regression scenarios**:
  - Positive: report on day 340 -> `dueYearIndex = year + 1`, `dueDay = 20`.
  - Negative: report on day 100 -> `dueYearIndex = year`, `dueDay = 145`.

## FD-03 - Status tool hides events until a filing exists

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts#disasterAidStatus` (`:265-307`)
- **Why it matters**: for each active event, the row is dropped unless a filing exists *and* it already contains the required documents (`:272-278`). An agent that has an active drought but has not filed yet sees an empty `events` list and only a generic `enablingTool`; it cannot discover which event or loss day to file against.
- **Exact fix**: always emit a row for an active event, with `filed: false`, `documents: filing?.documents ?? []`, `lossDay: filing?.lossDay ?? state.clock.day`, and `daysToNoticeDeadline` only when a filing exists.
- **Regression scenarios**:
  - Positive: active drought with no filing -> one row with `claimed: false`, `requiredDocuments`, and the filing tool named.
  - Negative: no active event -> empty list.

## FD-04 - Filing requires more documents than the claim

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (`:2168-2176`); `disaster-aid.ts#REQUIRED_AID_DOCUMENTS` (`:55-58`), `#aidRequiredDocuments` (`:217-221`)
- **Why it matters**: the filing tool requires all canonical documents (`feed_inventory`, `pasture_records`, `loss_evidence`), while a feed claim needs only `feed_inventory` + `loss_evidence`. An agent following the claim's stated requirements is blocked at filing with `MISSING_DOCUMENT`, and the requirement is not disclosed by the claim tool.
- **Exact fix**: validate the filing against the kind-specific set (`aidRequiredDocuments(kind)`), or accept a `kind` argument on the filing tool and require only that kind's documents; keep `loss_evidence` mandatory.
- **Regression scenarios**:
  - Positive: feed filing with `feed_inventory` + `loss_evidence` -> `OK`.
  - Negative: filing without `loss_evidence` -> `MISSING_DOCUMENT`.

## FD-05 - Dead `feed_disaster` definition in `DISASTER_PROGRAMS`

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:88-100` vs the gate at `:299-315`
- **Why it matters**: `apply_grant` now returns `UNSUPPORTED` for `feed_disaster`, so the definition is unreachable from the public surface. It is harmless but misleading to anyone tracing the disaster path, and the resolved-notes claim that FD-01 holds depends on that gate, not on this definition.
- **Exact fix**: delete the `feed_disaster`/`grazing_disaster` entries from `DISASTER_PROGRAMS` (or annotate them as claim-path-only) and keep the constants in `disaster-aid.ts`.
- **Regression scenarios**:
  - Positive: `apply_grant` with `programId: feed_disaster` still returns `UNSUPPORTED` with `enablingTool: claim_disaster_aid`.
  - Negative: `claim_disaster_aid` still pays.

## FD-06 - Status `kind` silently coerces unknown values to feed

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/quotes.ts:903-907`
- **Why it matters**: `kind === 'grazing' ? 'grazing' : 'feed'` means a typo such as `kind: 'graze'` silently returns feed status instead of a validation error, so an agent can act on the wrong program's pool and documents.
- **Exact fix**: validate `kind` against `DISASTER_AID_KINDS` and return `VALIDATION_ERROR` with the allowed values otherwise.
- **Regression scenarios**:
  - Positive: `kind: 'graze'` -> `VALIDATION_ERROR`.
  - Negative: `kind: 'grazing'` returns grazing status.
