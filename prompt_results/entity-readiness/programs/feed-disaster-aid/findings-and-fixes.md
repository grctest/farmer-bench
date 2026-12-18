# Findings and fixes: feed disaster aid

All findings below are **source-verified** from the current tree. No runtime probe was performed; no `bun test`, full check chain, or live provider was run. Severity ranking: Critical / High / Medium / Low.

Open count: **3 Medium, 2 Low (0 Critical, 0 High).**

---

## F-01 (Medium, OPEN) — Filing acreage is self-declared and bounded only by whole-farm acreage

- **Where:** `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` — `acres` read at `:2184`, checked only `acres > farmAcreageForAid(state)` at `:2209-2215`; `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (`:91-130`) persists it; `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (`:454-458`, `:468-481`) and `#disasterRecoveryCapCents` (`:236-238`) trust it.
- **Why it matters:** the entity requires "acreage from state, never a caller-declared loss." The filing has no field/pasture id and no event-footprint authority, so a caller may declare up to the entire farm's acreage for one event. With the authoritative 12,000c/acre feed rate and 3,000,000c pool, a ≥250-acre declaration exhausts the feed pool and raises the per-event cap to 3,000,000c in a single claim.
- **Exact fix:** add an optional `fieldId`/`pastureId` to `file_disaster_aid_documents` and resolve the acreage ceiling from the persisted field/pasture (`state.fields[].acres`, `state.fields[].pastureAcres`) through a new helper `aidAcresCeilingFor(state, eventId, fieldId)` that intersects the event's affected area with the named field; store the ceiling on `AidFiling` (e.g. `verifiedAcres`) and use it in `evaluateDisasterAid` in place of `filing.acres`. Keep `farmAcreageForAid` only as a hard upper bound.
- **Positive regression:** a filing naming a 40-acre field stores `filing.acres = 40` (or refuses a 100-acre request with `INVALID_ACRES`), and a feed claim pays `40 × 12,000 = 480,000c` before any cap.
- **Negative regression:** a filing that declares more than the named field's acres returns `INVALID_ACRES` at filing time with `enablingTool: 'get_disaster_aid_status'`; a claim whose acres exceed the field ceiling returns `INVALID_LOSS` and posts nothing.

## F-02 (Medium, OPEN) — Filing over-requires the grazing document for a feed claim

- **Where:** `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` — `REQUIRED_AID_DOCUMENTS` (all three ids) at `:2227-2234`; versus `src/farmbench/engine/disaster-aid.ts#aidRequiredDocuments` (`:240-245`) and `#disasterAidToolEntries` `:154-158` (kind-specific pair).
- **Why it matters:** `disasterAidStatus` and the claim both treat a feed claim as needing `feed_inventory` + `loss_evidence`, but filing forces `pasture_records` too. The same mismatch applies in reverse for grazing. Fail-closed, but an undocumented burden that can block an otherwise eligible feed claim and makes the status readout disagree with the filing gate.
- **Exact fix:** in `file_disaster_aid_documents`, take a `kind` argument restricted to `DISASTER_AID_KINDS`, resolve `requiredDocuments = aidRequiredDocuments(kind)` from `src/farmbench/engine/disaster-aid.ts`, and validate against that instead of `REQUIRED_AID_DOCUMENTS`; persist the resolved `kind` on `AidFiling`. Keep `REQUIRED_AID_DOCUMENTS` as the closed vocabulary used to reject unknown ids (`:2202-2205`).
- **Positive regression:** a feed filing with `['feed_inventory','loss_evidence']` returns `OK` and is visible in `get_disaster_aid_status`.
- **Negative regression:** a feed filing missing `loss_evidence` (or carrying an unknown id) returns `MISSING_DOCUMENT` / `VALIDATION_ERROR` with no `aidFilings` mutation.

## F-03 (Medium, OPEN) — "Active crop insurance" prerequisite accepts a cancelled policy

- **Where:** `src/farmbench/tools/registry/disaster-aid.ts#disasterProgramPrerequisites` — `(state.insurance?.policies ?? []).length === 0` at `:62-68`. Cancellation keeps the policy row with `status: 'cancelled'` (`src/farmbench/tools/registry/insurance.ts:227`); the engine's authoritative predicate `src/farmbench/engine/insurance-engine.ts#cropPolicyActiveFor` (`:36-54`) is not used.
- **Why it matters:** the published prerequisite and the tool description say "active crop insurance is required," and the same gate is shared with `apply_grant`. A farm that cancelled its only policy — or whose policy has lapsed for the year — still passes and can receive disaster aid, contradicting the documented eligibility rule.
- **Exact fix:** replace the length check with `if (!cropPolicyActiveFor(state)) { missing.push({ code: 'DISASTER_PREREQUISITE_MISSING', enablingTool: 'enroll_insurance', reason: 'active crop insurance is required for disaster aid' }); }`, importing `cropPolicyActiveFor` from `src/farmbench/engine/insurance-engine.ts`.
- **Positive regression:** a farm with one current-year, unbilled-or-billed, non-cancelled policy covering today passes the prerequisite and (given filing/notice/dedupe) can claim.
- **Negative regression:** a farm whose only policy has `status: 'cancelled'` or whose coverage year has lapsed receives `DISASTER_PREREQUISITE_MISSING` with `enablingTool: 'enroll_insurance'` and no ledger posting.

## F-04 (Low, OPEN) — 45-day lag silently clamped at day 365

- **Where:** `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` — `dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)` at `:542`; rollover in `src/farmbench/tools/registry/disaster-aid.ts:274-276` then never crosses the year boundary; `lagDays: 45` published at `:328`.
- **Why it matters:** a claim on day 350 is due day 365 of the same year (15-day lag) rather than day 30 of the next year (45-day lag). The 45-day lag is a defining property of this entity, and the response's `lagDays` misstates what the engine will do.
- **Exact fix:** remove the clamp and return the unclamped absolute due day, e.g. `dueDay: input.reportedDay + DISASTER_AID_LAG_DAYS`, keeping the tool's existing `floor((dueDay-1)/365)` / `%365` rollover (`disaster-aid.ts:274-276`) to derive `dueYearIndex` and `dueDay`. Document `DisasterAidDecision.dueDay` as a possibly-cross-year ordinal.
- **Positive regression:** a day-320 claim is due day 365 (45 days); a day-350 claim is due day 30 of the next year with `dueYearIndex + 1`.
- **Negative regression:** the returned `dueDay` is never earlier than `reportedDay + 45`, and `grantReceiptsNight` never pays a grant before that absolute day.

## F-05 (Low, OPEN) — `get_disaster_aid_status` hides active unfiled events despite "pre-filing" description

- **Where:** `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` — filters to events active today **and** with a complete filing at `:288-301`; `src/farmbench/tools/registry/quotes.ts#getDisasterAidStatus` description at `:921` promises "Pre-filing disaster-aid status: active eligible events…".
- **Why it matters:** an agent calling the dedicated status tool before filing sees `events: []` and no event ids to file against. The main observation's `disaster` view partially mitigates this (`src/farmbench/engine/disaster-recovery-view.ts:136-232`, published through `src/farmbench/engine/observe-views.ts:2130/2152/4499`), but the tool named for this purpose is misleading.
- **Exact fix:** in `disasterAidStatus`, emit one row per active qualifying event (same filter as `disasterRecoveryView`: `FORAGE_DISASTER_EVENTS` or campaign, year-index and tick window) even when no filing exists, with `requiredDocuments`, `maxAcres`, `poolRemainingCents`, `daysToNoticeDeadline` from the event's own window, `documents: []`, `claimed: false`, and `enablingTool: 'file_disaster_aid_documents'`. Keep the existing full row when a filing exists.
- **Positive regression:** with an active `drought` event and no filing, `get_disaster_aid_status` returns a row with `eventId: 'drought'`, `missingDocuments` and the notice deadline.
- **Negative regression:** a fed/claimed event is not duplicated; `ALREADY_FILED` still blocks a second claim, and no status row posts a ledger entry.

---

## Resolved since prior audit

The earlier report in this folder was treated as historical. Each reopened caveat was re-derived from current source (**source-verified**):

| Prior ID | Prior caveat | Current status | Source evidence |
|---|---|---|---|
| FD-01 | A second filing replaces the first and launders the 30-day notice | **Resolved** | `src/farmbench/engine/disaster-aid.ts#recordAidFiling` `:101-118` preserves the earliest `filedDay` and refuses a replacement that shortens the notice interval; tool uses clock day (`logistics.ts:2242`) |
| FD-02 | Lag clamped to day 365 | **Still open as F-04 (Low)** | `disaster-aid.ts:542` |
| FD-03 | Cross-bucket cap/dedupe bypass via `fieldId` | **Resolved** | `disaster-aid.ts#disasterRecoveryKey` `:178-184` ignores `_fieldId`; `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey` `:73-78` is field-free |
| FD-04 | Hidden active events | **Partially resolved → F-05 (Low)** | `disaster-recovery-view.ts:136-232` + `observe-views.ts:2152` expose all active events in observation; `disasterAidStatus` `:288-301` still hides unfiled events |
| FD-05 | Grazing document required on feed filing | **Still open as F-02 (Medium)** | `logistics.ts:2227-2234` |
| FD-06 | Raw caller acres | **Still open as F-01 (Medium)** | `logistics.ts:2184`, `:2209-2215` |
| FD-07 | Duplicated rate/pool | **Resolved** | Rate/pool single-sourced in `disaster-aid.ts:23-41`; `programs.ts#DISASTER_PROGRAMS.feed_disaster` `:103-104` references the same constants |
| Prior F-06 | Status cap used filed acres while claim used verified acres | **Resolved** | `disaster-aid.ts:318` vs `:454-458`/`:503` now agree |
| Prior F-01/F-02 (High) | Notice laundering / cross-field cap+dedupe bypass | **Resolved** | see FD-01 and FD-03 above |

No finding in this pack is rated Critical or High in the current source.
