# Findings and fixes: feed disaster aid

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/program-06-feed-disaster-aid.md`.

Method: static source verification. **source-verified** only — no fixed-seed dispatcher
probe was authorised or run, and no `bun test` / full check chain / live provider was
used.

Open count: **3 Medium, 3 Low (0 Critical, 0 High).** Two prior High/OPEN caveats are
resolved.

| ID | Severity | Status | Title |
|---|---|---|---|
| FD-01 | High | **Resolved** | Re-filing could launder the 30-day notice |
| FD-02 | Medium | Open | 45-day lag truncated at day 365 |
| FD-03 | Medium | Open | Filing acreage is self-declared; farm ceiling double-counts pasture |
| FD-04 | Medium | Open | Filing requires a superset of the claim's documents |
| FD-05 | Medium | Open (mitigated) | Status hides active unfiled events |
| FD-06 | Low | Open | Status `kind` silently coerces unknown values to feed |
| FD-07 | Low | Open (partial) | Duplicated program metadata / literal lag |
| FD-08 | Low | Open | Claim requires caller to echo filing acres |
| FD-09 | Low | Open | Caller-supplied `rate` is ignored, not rejected |

---

## FD-02 (Medium, OPEN) — 45-day lag is truncated at day 365

- **Where:** `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` line 567
  `dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)`; the claim handler
  then derives `dueYearIndex`/`dueDay` at `src/farmbench/tools/registry/disaster-aid.ts`
  277–279.
- **Why it matters:** the 45-day receivable lag is a defining property of the entity. A
  claim filed on day 350 is due day 365 (15-day lag), not day 30 of the next year; a
  claim filed on day 365 can settle the same Night (0-day lag).
- **Exact fix:** return the unclamped ordinal from `evaluateDisasterAid`:
  `dueDay: input.reportedDay + DISASTER_AID_LAG_DAYS`. The existing rollover in the claim
  handler already computes `dueYearIndex` and 1–365 `dueDay`; `grantReceiptsNight`
  compares both, and `scheduled` items persist across the year boundary
  (`engine/clock.ts` 140–150). Update the `DisasterAidDecision.dueDay` comment to say it
  may exceed 365.
- **Positive regression:** a day-320 claim is due day 365 this year; a day-350 claim is
  `dueDay 30`, `dueYearIndex + 1`; `grantReceiptsNight` pays on day 30 next year.
- **Negative regression:** a day-364 claim is never settled on day 365; `grantReceiptsNight`
  does not pay any item with `dueYearIndex > clock.yearIndex` or `dueDay > clock.day`.

## FD-03 (Medium, OPEN) — Filing acreage is self-declared and the farm ceiling double-counts pasture

- **Where:** `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
  reads `acres` (2318) and only checks `acres > farmAcreageForAid(state)` (2343–2349);
  `src/farmbench/engine/disaster-aid.ts#recordAidFiling` persists it (116–154) and
  `#disasterRecoveryCapCents` (261–263) trusts it. `#farmAcreageForAid` (158–166) sums
  `field.acres + field.pastureAcres` even though `pastureAcres` is bounded to be a subset
  of `field.acres` (`engine/forage.ts#setPastureAcres` 172–185).
- **Why it matters:** the entity must derive the acreage authority from state, and the
  pool must be protected. A caller can declare up to the whole farm for one event, and a
  pasture field lets the ceiling reach twice the real area. With 12,000c/acrefeed and a
  3,000,000c pool, a large enough farm/lease can exhaust the pool in one filing.
- **Exact fix:** add an optional `fieldId`/`pastureId` to
  `file_disaster_aid_documents`, resolve an acre ceiling from the persisted
  field/pasture through a new `aidAcreageCeilingFor(state, fieldId)` in
  `engine/disaster-aid.ts`, store `verifiedAcres` on `AidFiling`, and use that ceiling
  in `evaluateDisasterAid` in place of the raw `filing.acres`. Fix `farmAcreageForAid` to
  sum `Math.max(field.acres, field.pastureAcres)` (or just `field.acres`) so pasture is
  not double-counted; keep it as a hard whole-farm upper bound.
- **Positive regression:** filing against a 40-acre field stores `filing.acres = 40` and
  pays `40 × 12,000 = 480,000c`; `farmAcreageForAid` on a 40-acre field with 40 pasture
  acres returns 40, not 80.
- **Negative regression:** a 100-acre request on a 40-acre field returns
  `INVALID_ACRES`; a claim above the stored ceiling returns `INVALID_LOSS` and posts no
  ledger entry.

## FD-04 (Medium, OPEN) — Filing requires a superset of the claim's documents

- **Where:** `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
  2336–2342 and 2361–2370 require all of `REQUIRED_AID_DOCUMENTS` (all three ids), while
  `src/farmbench/engine/disaster-aid.ts#aidRequiredDocuments` (265–270) and
  `tools/registry/disaster-aid.ts` (157–161) require only `loss_evidence` plus the
  kind-specific id (`feed_inventory` or `pasture_records`).
- **Why it matters:** a feed claim needs `pasture_records` at filing but status and claim
  say it does not (and the reverse for grazing). `get_disaster_aid_status` publishes
  `requiredDocuments` of size 2; following it produces `MISSING_DOCUMENT` at filing.
- **Exact fix:** add a `kind` argument to `file_disaster_aid_documents` restricted to
  `DISASTER_AID_KINDS`, resolve `requiredDocuments = aidRequiredDocuments(kind)` in the
  engine, validate against that (keeping `DISASTER_AID_DOCUMENT_IDS` as the closed
  vocabulary for unknown ids), and persist `kind` on `AidFiling`. Align
  `disasterRecoveryView`'s `missingDocuments`/`documentChecklist` to the same per-kind
  required set.
- **Positive regression:** a feed filing with `['feed_inventory','loss_evidence']`
  returns `OK` and is visible in `get_disaster_aid_status`; a grazing filing with
  `['pasture_records','loss_evidence']` returns `OK`.
- **Negative regression:** a feed filing missing `loss_evidence` returns
  `MISSING_DOCUMENT` naming `feed_inventory`/`loss_evidence`; an unknown document id
  returns `VALIDATION_ERROR` with no `aidFilings` mutation.

## FD-05 (Medium, OPEN, mitigated) — `get_disaster_aid_status` hides active unfiled events

- **Where:** `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` (320–326) returns
  `[]` for any event without a complete filing; `src/farmbench/tools/registry/quotes.ts`
  (953, description) promises "pre-filing disaster-aid status: active eligible events".
- **Why it matters:** an agent calling the dedicated status tool before filing sees no
  event id and no notice deadline. The observation slice
  `engine/disaster-recovery-view.ts#disasterRecoveryView` (198) already exposes active
  events, so the gap is mitigated but the tool remains misleading.
- **Exact fix:** emit one row per active qualifying event (`FORAGE_DISASTER_EVENTS`,
  current year, `startTick <= clock.ticks < expiresAtTick`) even when no filing exists,
  with `documents: []`, `claimed: false`, `daysToNoticeDeadline` from the event window,
  `missingDocuments`, and `enablingTool: 'file_disaster_aid_documents'`. Keep the existing
  row once filed. Update the description (and the `lat.md` sentence that says the tool
  only shows filed events).
- **Positive regression:** with an active `drought` event and no filing,
  `get_disaster_aid_status` returns an event row with the required document list and a
  positive deadline.
- **Negative regression:** after filing, the same event is returned once (no duplicate
  row), `claimed` reflects the pending claim, and the status tool posts no ledger entry.

## FD-06 (Low, OPEN) — Status `kind` silently coerces unknown values to feed

- **Where:** `src/farmbench/tools/registry/quotes.ts#getDisasterAidStatus` (around 960):
  `const aidKind = kind === 'grazing' ? 'grazing' : 'feed'`.
- **Why it matters:** a typo such as `kind: 'grazing_disaster'` or `kind: 'feed_disaster'`
  silently returns feed status, hiding a caller mistake.
- **Exact fix:** validate against `DISASTER_AID_KINDS`; on an unknown value return
  `VALIDATION_ERROR` with `{ allowed: [...DISASTER_AID_KINDS] }`.
- **Positive regression:** `kind: 'grazing'` returns grazing pools/documents;
  `kind: 'feed'` returns feed.
- **Negative regression:** `kind: 'unknown'` returns `VALIDATION_ERROR`, no status data.

## FD-07 (Low, OPEN, partial) — Duplicated program metadata and literal lag

- **Where:** `src/farmbench/tools/registry/programs.ts#DISASTER_PROGRAMS.feed_disaster`
  (95–106) hard-codes `paymentLagDays: 45` and `deadlineDay: 336`; `rateCentsPerAcre` and
  `poolCents` already reference the authoritative constants. The `feed_disaster` record is
  also reachable through `close_program_documents` (programs.ts 1846).
- **Why it matters:** prior "duplicated rate/pool" is resolved, but the literal lag can
  drift from `DISASTER_AID_LAG_DAYS`, and two document-closure pathways exist for the
  same program id.
- **Exact fix:** use `paymentLagDays: DISASTER_AID_LAG_DAYS` and
  `requiredDocuments: aidRequiredDocuments('feed')` in the definition, and either remove
  `deadlineDay` (the claim path enforces `DISASTER_AID_NOTICE_DAYS`, not 336) or
  explicitly mark the record as closure-only metadata.
- **Positive regression:** an assertion that
  `DISASTER_PROGRAMS.feed_disaster.paymentLagDays === DISASTER_AID_LAG_DAYS` passes.
- **Negative regression:** no payment behaviour changes when the metadata is edited; the
  claim path still uses `evaluateDisasterAid` only.

## FD-08 (Low, OPEN) — Claim requires the caller to echo filing acres

- **Where:** `src/farmbench/tools/registry/disaster-aid.ts` 116 and 142–146 — `acres`
  defaults to 0 and `verifiedAcres = Math.min(acres, filing.acres, …)`; then
  `evaluateDisasterAid` (479–491) returns `INVALID_LOSS` when
  `input.acres !== filing.acres`.
- **Why it matters:** an agent that follows the event and filing does not know it must
  restate the exact filing acreage; omitting `acres` yields `VALIDATION_ERROR`.
- **Exact fix:** default the effective acreage to `filing.acres` when `acres` is absent
  or 0, and reject only a supplied value that differs; or relax `evaluateDisasterAid` to
  use `min(input.acres, filing.acres)` when `input.acres > 0`.
- **Positive regression:** `claim_disaster_aid` without `acres` succeeds and pays
  `filing.acres × rate`.
- **Negative regression:** a caller-supplied acreage above the filing is clamped, below
  the filing returns `INVALID_LOSS`, and no ledger entry is posted.

## FD-09 (Low, OPEN) — Caller-supplied `rate` is ignored, not rejected

- **Where:** `src/farmbench/tools/registry/disaster-aid.ts` handler never reads `rate`;
  the generated schema does not advertise it, but `rate` is in the global closed
  validation vocabulary (`ALL_TOOL_ARG_KEYS`, `tools/input-schema-fallbacks.ts` 1475) so
  Ajv accepts it and the tool ignores it silently.
- **Why it matters:** stage 1 asks that a caller-supplied rate be rejected. Ignoring it is
  safe for settlement but leaves a silent no-op arg.
- **Exact fix:** add `rate` to the tool's `ignoredArgs` echo (like `reportedDay`) or reject
  it explicitly in `validateToolArgs` for `claim_disaster_aid`; no engine change needed.
- **Positive regression:** `claim_disaster_aid({ ..., rate: 999_000 })` still pays
  `acres × 12_000`.
- **Negative regression:** the response reports `rate` in `ignoredArgs` (or returns
  `VALIDATION_ERROR`) and never uses the supplied value.

---

## Resolved since prior audit (re-verified in current source)

| Prior ID | Prior caveat | Current status | Evidence |
|---|---|---|---|
| prompt FD-01 | Re-filing launders the 30-day notice | **Resolved** | `engine/disaster-aid.ts#recordAidFiling` 132–143 preserves earliest `filedDay` and rejects a shorter-gap replacement; committed test `tests/unit/engine/insurance-claims.test.ts` 367 |
| prompt FD-03 | Cross-bucket cap/dedupe bypass via `fieldId` | **Resolved** | `disasterRecoveryKey` 203–209 ignores `_fieldId`; `disasterAidDedupeKey` 76–79 is field-free |
| prompt FD-07 | Duplicated rate/pool | **Resolved for rate/pool** | `DISASTER_PROGRAMS` 95–106 references `DISASTER_AID_RATES_CENTS`/`DISASTER_AID_POOLS_CENTS` (residual lag literal tracked as FD-07) |
| Prior F-03 | Cancelled insurance policy passed the prerequisite | **Resolved** | `tools/registry/disaster-aid.ts#disasterProgramPrerequisites` 63–71 uses `cropPolicyActiveFor(state)` |
| Prior F-06 | Status cap used filed acres while claim used verified acres | **Resolved** | `evaluateDisasterAid` 479–491 and `disasterAidStatus` 343 agree on `filing.acres` |

## Notes

- `emergencyMicroDistressReason`, `activeHazardCount`, `compoundLossFactor` and
  `applyReplantFieldCompletion` all exist, are exported, and have callers beyond their
  declaration (**source-verified**, see `verification.md`).
- No Critical or High finding remains in the current source.



---

## Implementation status (post-remediation, 2027-01-02)

All finding IDs below were re-checked against the current tree and closed with code + a
regression test that was executed. The verification commands are recorded in
[verification.md](verification.md).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| FD-02 | Medium | **Implemented and verified** | `engine/disaster-aid.ts#evaluateDisasterAid` returns the unclamped `reportedDay + DISASTER_AID_LAG_DAYS`; claim handler rollover computes `dueYearIndex`/`dueDay` | `tests/unit/tools/feed-disaster-aid-readiness.test.ts` FD-02: day-350 → dueDay 30 next year and `grantReceiptsNight` pays there; day-320 → dueDay 365 same year; day-364 → next year dueDay 44 |
| FD-03 | Medium | **Implemented and verified** | `engine/disaster-aid.ts#aidAcreageCeilingFor`, `AidFiling.fieldId`, `evaluateDisasterAid` field-ceiling check; `tools/registry/logistics.ts#file_disaster_aid_documents` accepts `fieldId`/`field_id`, validates the field, persists it, rejects acres over the field ceiling; `farmAcreageForAid` sums `max(acres, pastureAcres)` (`input-schema-fallbacks.ts` exposes `fieldId`) | FD-03 tests: pasture is not double-counted; a 10-acre field rejects a 100-acre filing with `INVALID_ACRES` and stores 10; whole-farm 40-acre filing pays `40 × 12,000 = 480,000` |
| FD-04 | Medium | **Implemented and verified** | `tools/registry/logistics.ts#file_disaster_aid_documents` resolves `aidRequiredDocuments(kind)` and persists the filing; `evaluateDisasterAid` and `disasterAidStatus` use the same per-kind set | FD-04 tests: feed pair and grazing pair both `OK`; missing `loss_evidence` → `MISSING_DOCUMENT`; unknown document id → `VALIDATION_ERROR` with no filing mutation |
| FD-05 | Medium | **Implemented and verified** | `engine/disaster-aid.ts#disasterAidStatus` emits one row per active qualifying event (`startTick <= clock.ticks < expiresAtTick`), filed or not, with `missingDocuments`, `daysToNoticeDeadline` and `enablingTool`; `tools/registry/quotes.ts#get_disaster_aid_status` description updated | FD-05 tests: active unfiled event row has required/missing docs, positive deadline, `claimed: false`; after filing a single row; after claim `claimed: true`; status never posts ledger entries |
| FD-06 | Low | **Implemented and verified** | `tools/registry/quotes.ts#getDisasterAidStatus` validates `kind` against `DISASTER_AID_KINDS` and returns `VALIDATION_ERROR` with `allowed` | FD-06 tests: `grazing`/`feed` return their sets; `kind: 'grazing_disaster'` → `VALIDATION_ERROR` with `allowed: ['feed','grazing']` |
| FD-07 | Low | **Implemented and verified** | `tools/registry/programs.ts#DISASTER_PROGRAMS` uses `DISASTER_AID_LAG_DAYS` for `feed_disaster`/`grazing_disaster`; `deadlineDay` commented as closure-only metadata; `DISASTER_PROGRAMS` exported for the test | FD-07 tests: `paymentLagDays === DISASTER_AID_LAG_DAYS`, feed documents match, `apply_grant('feed_disaster')` → `UNSUPPORTED` with `enablingTool: 'claim_disaster_aid'` |
| FD-08 | Low | **Implemented and verified** | `tools/registry/disaster-aid.ts` claim handler adopts `filing.acres` when `acres` is absent or 0; any other value must still match | FD-08 tests: claim with no `acres` pays `filing.acres × rate`; 4 and 11 acre claims return `INVALID_ACRES` and post no ledger entry |
| FD-09 | Low | **Implemented and verified** | `claim_disaster_aid` input schema rejects `rate` as an additional property; the handler also returns `VALIDATION_ERROR` if `rate` reaches it directly | FD-09 tests: handler `rate: 999_000` → `VALIDATION_ERROR` with no state change; `validateToolArgs` rejects `rate` with `unsupportedArgs: ['rate']` |

### Notes

- `FD-01` (notice laundering), `FD-03` cross-bucket key and `FD-07` rate/pool references
  were already resolved in the pre-existing tree and remain covered by the existing tests.
- `disasterRecoveryView` remains kind-agnostic (it serves both aid kinds and compound
  campaign events), so its document checklist continues to publish the union of
  `REQUIRED_AID_DOCUMENTS`; the per-kind rule is enforced on the live
  filing/status/claim path.
- No latent behavior was left unverified: every finding above has an executed test in
  `tests/unit/tools/feed-disaster-aid-readiness.test.ts` or `tests/disaster-aid-cap.test.ts`.
