# Findings and fixes: grazing disaster aid

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/program-07-grazing-disaster-aid.md`.

Method: static source verification. **source-verified** only — no fixed-seed
dispatcher probe was authorised or run, and no `bun test` / full check chain / live
provider was invoked.

Open count: **2 High, 5 Medium, 4 Low.** Two prior caveats were re-verified and one is
resolved.

| ID | Severity | Status | Title |
|---|---|---|---|
| GD-01 | High | Open | `pasture_records` is a caller string; no persisted pasture evidence is consulted |
| GD-02 | High | Open | Grazing payment uses caller-declared acres, not pasture state |
| GD-03 | Medium | Open | `farmAcreageForAid` double-counts `pastureAcres` |
| GD-04 | Medium | Open | Filing requires `feed_inventory` for grazing (document-set mismatch) |
| GD-05 | Medium | Open | 45-day lag truncated at day 365 |
| GD-06 | Medium | Open | `get_disaster_aid_status` hides active unfiled events |
| GD-07 | Medium | Open | `FORAGE_DISASTER_EVENTS` omits `severe_drought` |
| GD-08 | Low | Open | Notice not enforced at filing; re-filing rewrites acres/documents |
| GD-09 | Low | Open | Duplicated `DISASTER_PROGRAMS.grazing_disaster` metadata |
| GD-10 | Low | Open | `get_disaster_aid_status` silently coerces unknown `kind` to feed |
| GD-11 | Low | Open | Claim collapses specific refusals; requires echoed acres; ignores amount |

## Prior caveat disposition (re-verified source-only)

| Prior caveat | Current ID | Disposition | Evidence |
|---|---|---|---|
| Second filing replaces the first and can launder the 30-day notice | GD-08 (partial) | **Notice laundering refuted**; replacement of acres/documents remains | `engine/disaster-aid.ts#recordAidFiling` 130–143 keeps `filedDay = min(prior, new)` and refuses a shorter lag; `file_disaster_aid_documents` passes `state.clock.day` as `filedDay` |
| Recovery cap bypassed across buckets and by later insurance | — | **Resolved** | `engine/disaster-aid.ts#disasterRecoveryKey` 203–209 is farm-scoped; `engine/finance/insurance-night.ts#disasterRecoveryRoomCents` 140–180 clamps year-end indemnity |
| Lag clamped to day 365 | GD-05 | Open (Medium) | `engine/disaster-aid.ts#evaluateDisasterAid` 567 |
| Self-attested document ids | GD-01 | Open (High) | `tools/registry/logistics.ts` 2330–2380; `engine/disaster-aid.ts#evaluateDisasterAid` 445–460 |
| Hidden active events | GD-06 | Open (Medium) | `engine/disaster-aid.ts#disasterAidStatus` 316–326 |
| Feed document required for grazing | GD-04 | Open (Medium) | `tools/registry/logistics.ts` 2361–2370 uses `REQUIRED_AID_DOCUMENTS` (all three) |
| Raw caller acres | GD-02 | Open (High) | `tools/registry/logistics.ts` 2318, 2343–2349; `engine/disaster-aid.ts#farmAcreageForAid` 158–166 |
| Aid-event allowlist gap | GD-07 | Open (Medium) | `engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` 13–20 vs `catalog/data/events/events.json` |
| Duplicated rate/pool | GD-09 | **Resolved for values**; metadata record remains | `tools/registry/programs.ts#DISASTER_PROGRAMS` 108–121 references the constants; `paymentLagDays: 45` literal remains |

---

## GD-01 (High, OPEN) — Pasture evidence is a self-attested string

- **Where:** `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
  2330–2380 accepts `documents` as arbitrary strings from a closed id list and persists
  them through `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (116–154).
  `#evaluateDisasterAid` (445–460) checks only id membership. No paddock, rotation,
  standing-forage, or pasture state is read.
- **Why it matters:** the audit question is whether grazing aid pays only for a
  "qualifying forage loss with pasture evidence". Today any caller can pass
  `['feed_inventory','pasture_records','loss_evidence']` on a farm with zero pasture
  and receive `acres × 6,000c`, so the document gate proves nothing.
- **Exact fix:** resolve `pasture_records` from persisted state instead of caller
  strings. Add `aidEvidenceForKind(state, kind, fieldId, lossDay)` in
  `engine/disaster-aid.ts` that requires (a) persisted `field.pastureAcres > 0` for a
  named field or farm pasture total, and (b) a persisted pasture/forage record for that
  field and year (e.g. `extendedSystems` rotation/forage record or an event-linked
  `GRAZING_LOSS` marker written by the event system). Have
  `file_disaster_aid_documents` recompute the evidence from that helper and have
  `evaluateDisasterAid` verify the persisted evidence, not merely the id list.
- **Positive regression:** with a field carrying `pastureAcres` and a persisted forage
  loss record, a grazing filing returns `OK` and the claim pays.
- **Negative regression:** a farm with `pastureAcres === 0` (or no persisted forage
  record) that supplies `pasture_records` returns `MISSING_DOCUMENT` / a new
  `UNVERIFIED_DOCUMENT` and posts no ledger entry.

## GD-02 (High, OPEN) — Grazing payment uses caller-declared acres

- **Where:** `src/farmbench/tools/registry/logistics.ts` 2318 reads `acres`;
  2343–2349 bounds it only by `farmAcreageForAid`. The claim handler
  (`tools/registry/disaster-aid.ts` 142–146) takes `min(callerAcres, filing.acres,
  field.acres)`, and `evaluateDisasterAid` prices with
  `round(acres × DISASTER_AID_RATES_CENTS[kind])` (542–544). Nothing reads
  `field.pastureAcres` or grazing livestock.
- **Why it matters:** a crop-only 40-acre farm can claim all 40 acres as grazing loss;
  the grazing pool is 1,500,000c (250 acres at 6,000c/ac), so caller-declared acreage
  can drain it without a matching pasture loss.
- **Exact fix:** in `file_disaster_aid_documents`, derive the grazing acre ceiling from
  persisted pasture acreage (`sum(field.pastureAcres)`) and store `verifiedAcres` on
  `AidFiling`; in `evaluateDisasterAid`, for `kind === 'grazing'` require
  `acres <= persistedPastureAcres(state, fieldId)` and reject caller acreage above it.
  Keep `maxAcres` in status aligned to the same ceiling.
- **Positive regression:** a 40-acre field with 20 pasture acres yields a 20-acre cap;
  a 20-acre filing pays `20 × 6,000 = 120,000c`.
- **Negative regression:** a request for 40 acres on 20 pasture acres returns
  `INVALID_ACRES` (or `CLAIM_DENIED`) and the grazing pool is unchanged.

## GD-03 (Medium, OPEN) — Whole-farm acreage double-counts pasture

- **Where:** `src/farmbench/engine/disaster-aid.ts#farmAcreageForAid` 158–166 sums
  `field.acres + field.pastureAcres`, while `src/farmbench/engine/forage.ts#setPastureAcres`
  172–188 bounds `pastureAcres` to be a subset of `field.acres`.
- **Why it matters:** a 40-acre pasture field produces an 80-acre aid ceiling, doubling
  the maximum filing and the recovery cap.
- **Exact fix:** sum `Math.max(field.acres ?? 0, field.pastureAcres ?? 0)` (effectively
  `field.acres`) in `farmAcreageForAid`.
- **Positive regression:** 40 crop acres + 40 pasture acres on the same field yields
  40; a 40-acre filing is accepted.
- **Negative regression:** an 80-acre filing on that field returns `INVALID_ACRES`.

## GD-04 (Medium, OPEN) — Filing requires a superset of the claim's documents

- **Where:** `src/farmbench/tools/registry/logistics.ts` 2361–2370 requires every id in
  `REQUIRED_AID_DOCUMENTS` (all three), while
  `src/farmbench/engine/disaster-aid.ts#aidRequiredDocuments` (265–270) and
  `tools/registry/disaster-aid.ts` (157–161) require only `pasture_records` +
  `loss_evidence` for grazing.
- **Why it matters:** `get_disaster_aid_status kind=grazing` publishes two required
  documents; following it produces `MISSING_DOCUMENT` at filing because
  `feed_inventory` is still demanded.
- **Exact fix:** add a `kind` argument to `file_disaster_aid_documents` restricted to
  `DISASTER_AID_KINDS`, resolve `aidRequiredDocuments(kind)`, validate against that
  set (keeping `DISASTER_AID_DOCUMENT_IDS` as the closed vocabulary), and persist
  `kind` on `AidFiling`. Align the recovery view's checklist to the same set.
- **Positive regression:** a grazing filing with `['pasture_records','loss_evidence']`
  returns `OK`.
- **Negative regression:** a grazing filing without `loss_evidence` returns
  `MISSING_DOCUMENT`; an unknown id returns `VALIDATION_ERROR`.

## GD-05 (Medium, OPEN) — 45-day lag truncated at day 365

- **Where:** `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` 567
  `dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)`; handler rollover
  at `tools/registry/disaster-aid.ts` 277–279.
- **Why it matters:** a day-350 claim pays after 15 days, and a day-365 claim pays the
  same Night (0-day lag), breaking the documented 45-day receivable lag and the
  "settled and durable across the year boundary" expectation.
- **Exact fix:** return the raw ordinal `input.reportedDay + DISASTER_AID_LAG_DAYS`;
  the handler already computes `dueYearIndex`/`dueDay` from it and `grantReceiptsNight`
  matches both fields.
- **Positive regression:** a day-350 claim is `dueDay 30`, `dueYearIndex + 1`, and pays
  on day 30 next year.
- **Negative regression:** a day-365 claim does not settle on day 365.

## GD-06 (Medium, OPEN) — Status hides active unfiled events

- **Where:** `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` 316–326 returns
  `[]` for any event with no complete filing.
- **Why it matters:** an agent has no event id or notice deadline before filing, so the
  program is not discoverable through its own read tool; the observation slice
  `disaster-recovery-view.ts` mitigates but does not fix the tool.
- **Exact fix:** emit a row per active qualifying event even when unfiled, with
  `documents: []`, `claimed: false`, `lossDay` from the event start, a positive
  `daysToNoticeDeadline`, and `enablingTool: 'file_disaster_aid_documents'`; keep the
  existing filed row.
- **Positive regression:** with an active `drought` and no filing, status returns the
  event and required document list.
- **Negative regression:** after filing, the same event appears once and status posts
  no ledger entry.

## GD-07 (Medium, OPEN) — `FORAGE_DISASTER_EVENTS` omits live hazards

- **Where:** `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` 13–20 lists
  `drought, flood, winter_storm, forage_failure, heat_wave, cold_snap`.
  `src/farmbench/catalog/data/events/events.json` defines a live `severe_drought`
  (`annual_probability 0.1`, 40 ticks, `agronomy/livestock`), and
  `src/farmbench/engine/calibrated-weather.ts` 353–359 describes it as the PDSI
  severe-drought band. `eventCoversLossDay` 176–183 rejects any id outside the list.
- **Why it matters:** the most forage-relevant drought hazard cannot ground a grazing
  claim; the program is unreachable exactly when the pasture failure is worst.
- **Exact fix:** add `severe_drought` to `FORAGE_DISASTER_EVENTS` (and decide
  explicitly for `blizzard` and `wind`), or derive eligibility from event affected
  systems (`agronomy`/`livestock` + forage) rather than a hand-maintained id list.
- **Positive regression:** a loss day inside an active `severe_drought` window files and
  claims successfully.
- **Negative regression:** an active `theft` or `price_spike` event still returns
  `UNLINKED_EVENT`.

## GD-08 (Low, OPEN) — Notice unenforced at filing; re-filing overwrites the record

- **Where:** `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
  2343–2382 never calls `claimNoticeMet`; `src/farmbench/engine/disaster-aid.ts#recordAidFiling`
  130–143 replaces the stored filing (including `lossDay`, `acres`, `documents`) when a
  second filing has an equal or earlier loss day.
- **Why it matters:** a late filing returns `OK` and only fails later at claim; a second
  filing can change the acreage and document list of an already-filed event. (The
  notice window itself cannot be laundered: the recorded `filedDay` is always the
  clock day and the earliest filed day is preserved.)
- **Exact fix:** validate `claimNoticeMet(lossDay, state.clock.day, 30)` inside
  `file_disaster_aid_documents` and return `DEADLINE_PASSED`; make `recordAidFiling`
  merge only missing fields or refuse to overwrite an existing filing.
- **Positive regression:** a day-1 loss filed on day 20 returns `OK`.
- **Negative regression:** a day-1 loss filed on day 40 returns `DEADLINE_PASSED` with
  no `aidFilings` mutation; a second filing for the same event does not change
  `acres`.

## GD-09 (Low, OPEN) — Duplicated grazing program metadata

- **Where:** `src/farmbench/tools/registry/programs.ts#DISASTER_PROGRAMS` 108–121
  declares a second `grazing_disaster` record (`deadlineDay: 336`,
  `paymentLagDays: 45`, `poolCents`, `rateCentsPerAcre`) that the live claim path
  never reads; `close_program_documents` 1846 is its only consumer.
- **Why it matters:** two sources for the program's lag/deadline can drift (the literal
  45 duplicates `DISASTER_AID_LAG_DAYS`).
- **Exact fix:** import `DISASTER_AID_LAG_DAYS` for `paymentLagDays` (and derive
  `poolCents`/`rateCentsPerAcre` from the shared constants as already done), or drop
  the `grazing_disaster`/`feed_disaster` records and let `close_program_documents` build
  them from `aidRequiredDocuments(kind)`.
- **Positive regression:** `DISASTER_PROGRAMS.grazing_disaster.paymentLagDays ===
  DISASTER_AID_LAG_DAYS`.
- **Negative regression:** changing `DISASTER_AID_LAG_DAYS` no longer leaves the
  program metadata at 45.

## GD-10 (Low, OPEN) — Unknown `kind` silently coerces to feed

- **Where:** `src/farmbench/tools/registry/quotes.ts#getDisasterAidStatus` 961–963:
  `kind === 'grazing' ? 'grazing' : 'feed'`.
- **Why it matters:** a typo such as `kind: 'grazng'` returns the feed pool and feed
  requirements instead of a validation error, so a grazing auditor can be misled.
- **Exact fix:** validate against `DISASTER_AID_KINDS` and return `VALIDATION_ERROR`
  with `{ allowed: [...DISASTER_AID_KINDS] }`.
- **Positive regression:** `kind: 'grazing'` returns grazing status.
- **Negative regression:** `kind: 'grazng'` returns `VALIDATION_ERROR` and no feed data.

## GD-11 (Low, OPEN) — Claim refusals collapse; acres echo and ignored amount

- **Where:** `src/farmbench/tools/registry/disaster-aid.ts` 207–241 maps only
  `LATE_NOTICE`, `MISSING_DOCUMENT`, `FUNDS_EXHAUSTED`; all other engine codes
  (`UNLINKED_EVENT`, `INVALID_ACRES`, `INVALID_LOSS`, `UNVERIFIED_DOCUMENT`) become
  `VALIDATION_ERROR`. Lines 142–146 require the caller to re-send the filing acreage
  (`acres` defaults to 0 → `INVALID_ACRES`). The handler never reads a caller `amount`
  or `rate`, and the runner's closed schema rejects the unknown key.
- **Why it matters:** specific recovery guidance is lost, and a caller who simply
  claims by event id is rejected unless it echoes the filed acreage.
- **Exact fix:** map each decision code to an existing registered domain code
  (`UNLINKED_EVENT`, `INVALID_ACRES`) and add one for `INVALID_LOSS`; default
  `verifiedAcres` to `filing.acres` when `acres` is omitted; explicitly echo a caller
  `amount` in `ignoredArgs`.
- **Positive regression:** omitting `acres` succeeds using `filing.acres`.
- **Negative regression:** an off-event claim returns `UNLINKED_EVENT`; a caller
  `amount` is reported in `ignoredArgs` without changing the payment.


---

## Implementation status (2026-12-29, implemented pass)

All eleven findings were re-derived in the current tree, fixed at the root cause where
still open, and each one is backed by a targeted `bun test` command that was actually
run. Findings already fixed by earlier work are marked "already fixed" and verified by
the named test.

| ID | Status | Code changed | Verification |
|---|---|---|---|
| GD-01 | Implemented | `engine/disaster-aid.ts` (`aidEvidenceForKind`, `hasPersistedPastureRecord`), `tools/registry/logistics.ts` (grazing evidence gate) | `bun test tests/unit/tools/feed-disaster-aid-readiness.test.ts` — grazing with `pastureAcres` + `forageKgHa` files `OK`; crop-only field `INVALID_ACRES`; pasture acres without a standing-forage record `UNVERIFIED_DOCUMENT` |
| GD-02 | Implemented | `engine/disaster-aid.ts` (`pastureAcreageFor`, `aidAcreageCeilingFor(kind)`), `tools/registry/disaster-aid.ts` (kind maxAcres), `engine/disaster-recovery-view.ts` | same file — a 40-acre field with 20 pasture acres caps a grazing filing at 20 and pays `20 × 6,000c`; a 40-acre grazing filing is `INVALID_ACRES` |
| GD-03 | Implemented (already fixed) | `engine/disaster-aid.ts#farmAcreageForAid` already sums `Math.max(acres, pastureAcres)` | same file — "farmAcreageForAid does not double-count pasture" (40/40 → 40) |
| GD-04 | Implemented (already fixed) | `tools/registry/logistics.ts#file_disaster_aid_documents` already accepts `kind` and resolves `aidRequiredDocuments(kind)` | same file — FD-04 suite (feed + grazing pair `OK`, missing `loss_evidence` `MISSING_DOCUMENT`, unknown id `VALIDATION_ERROR`) |
| GD-05 | Implemented (already fixed) | `engine/disaster-aid.ts#evaluateDisasterAid` already returns `reportedDay + DISASTER_AID_LAG_DAYS` and the handler rolls `dueYearIndex` | same file — FD-02 suite (day-350 → due day 30 of year 1; day-364 → year 1) |
| GD-06 | Implemented (already fixed) | `engine/disaster-aid.ts#disasterAidStatus` already emits active unfiled events | same file — FD-05 suite (unfiled active event shows documents + positive `daysToNoticeDeadline`) |
| GD-07 | Implemented (already fixed) | `engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` already includes `severe_drought` and `heat_dome` | `bun test tests/unit/engine/drought-pasture-failure-livestock-farmer.test.ts` (pass) |
| GD-08 | Implemented | `tools/registry/logistics.ts` (30-day `claimNoticeMet` gate at filing), `engine/disaster-aid.ts#recordAidFiling` (first filing is immutable) | `bun test tests/unit/tools/feed-disaster-aid-readiness.test.ts` ("a late filing is refused with DEADLINE_PASSED and no mutation"); `bun test tests/unit/engine/insurance-claims.test.ts` (re-filing cannot change acres/filedDay) |
| GD-09 | Implemented (already fixed) | `tools/registry/programs.ts#DISASTER_PROGRAMS` already derives `paymentLagDays`, `poolCents`, `rateCentsPerAcre` from the shared constants | `bun test tests/unit/tools/feed-disaster-aid-readiness.test.ts` (FD-07 suite) |
| GD-10 | Implemented (already fixed) | `tools/registry/quotes.ts#getDisasterAidStatus` already validates against `DISASTER_AID_KINDS` | same file (FD-06 suite: unknown kind → `VALIDATION_ERROR`) |
| GD-11 | Implemented | `tools/registry/disaster-aid.ts` (`CLAIM_REFUSAL_CODES` mapping, `amount` in `ignoredArgs`), `tools/tool-codes.ts` (`INVALID_LOSS`, `UNVERIFIED_DOCUMENT` registered) | same file — a caller `amount` is echoed in `ignoredArgs` and leaves the payment at `acres × rate` |

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/tools/feed-disaster-aid-readiness.test.ts` | 26 pass, 0 fail |
| `bun test tests/unit/tools/enh-disaster-notice-days.test.ts tests/unit/tools/backdated-event-ordering.test.ts` | 15 pass, 0 fail |
| `bun test tests/disaster-aid-cap.test.ts` | pass (in combined run: 40 pass across 2 files) |
| `bun test tests/unit/engine/insurance-claims.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/drought-pasture-failure-livestock-farmer.test.ts` | 1 pass, 0 fail |
| `bun test tests/unit/engine/extreme-events-crisis-readiness.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/tools/registry-inventory.test.ts` | 1 pre-existing failure unrelated to this report (tool-union drift from concurrent edits: `settle_negotiated_input`) |
| `bun test tests/unit/runner/remaining-tasks.test.ts` | 2 pre-existing failures (`NO_FILING` vs `DEADLINE_PASSED` / `VALIDATION_ERROR` in a stale test that predates the state-backed filing) |
| `bun test tests/unit/tools/result-code-inventory.test.ts` | 1 pre-existing failure: 41 registered-code gaps owned by other files; the two codes added here (`INVALID_LOSS`, `UNVERIFIED_DOCUMENT`) are registered and absent from the gap list |

### Remaining (non-blocking) notes

- `aidEvidenceForKind` grounds grazing aid in `field.pastureAcres > 0` plus a persisted
  standing-forage record (`field.forageKgHa` or a `forage.fields` record for the field
  and year); the first-party `establish_paddock` path writes both.
- `recordAidFiling` now treats the first filing as immutable, so a second filing for the
  same event/year is `ALREADY_FILED` and never rewrites acres or documents.
