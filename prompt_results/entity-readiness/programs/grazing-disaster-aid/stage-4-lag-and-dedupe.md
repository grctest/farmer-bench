# Stage 4: Lag and dedupe

Verdict: **Partial** · Evidence class: **source-verified**

Question: does `recordAidFiling` enforce the notice window and 45-day lag and refuse a second claim for the same event?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol |
|---|---|---|---|
| Notice window exists | Pass | `DISASTER_AID_NOTICE_DAYS = 30`, checked via `claimNoticeMet(lossDay, filedDay, 30)` | `disaster-aid.ts#DISASTER_AID_NOTICE_DAYS:43-44`; `#evaluateDisasterAid:410-419` |
| Notice measured from state | Pass | `lossDay`/`filedDay` are taken from the persisted filing, not the caller | `disaster-aid.ts:392-394`; `registry/disaster-aid.ts:147-153` |
| Re-filing cannot launder the 30-day notice | **Pass (resolved)** | `recordAidFiling` keeps `earliestFiledDay = min(prior.filedDay, recorded.filedDay)` and refuses a re-filing whose loss day is later (shorter window) | `src/farmbench/engine/disaster-aid.ts#recordAidFiling:101-118` |
| Re-filing cannot backdate new evidence | **Fail** | On an accepted re-filing the whole record is replaced (`next = {...recorded, filedDay: earliestFiledDay}`), so new acres/documents inherit the original filed day | `disaster-aid.ts:117-125` |
| One claim per event/year | Pass | `disasterAidDedupeKey(eventId, yearIndex)` is app-ended to `programsState.applications`; a repeat returns `ALREADY_FILED` | `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey:72-78`, `:248-256` |
| Dedupe is event+year (kind/field-free) | Pass | The key is `disaster_aid:<event>:<year>` — one event can never pay both feed and grazing, regardless of caller `kind` | `registry/disaster-aid.ts:73-78` |
| 45-day lag | **Fail** | `dueDay = Math.min(365, reportedDay + DISASTER_AID_LAG_DAYS)` truncates any late-season lag and never crosses into the next year | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid:542` |
| Lag encoded into scheduler | Pass (mechanical) | The tool splits `dueDay` into `dueYearIndex`/`dueDay`; with the engine clamp the split is harmless but cannot represent a next-year due date | `registry/disaster-aid.ts:274-276`, `:295-307` |
| Off-event / duplicate rejections specific | Pass | `UNLINKED_EVENT`, `LATE_NOTICE`/`DEADLINE_PASSED`, `ALREADY_FILED`, `NO_FILING`/`NO_LOSS_RECORD` are distinct codes | `disaster-aid.ts:402-419`; `registry/disaster-aid.ts:120-135`, `:188-233`, `:248-256` |

## Complete trace

- **Public tool:** `file_disaster_aid_documents` (`logistics.ts:2170`) → `claim_disaster_aid` (`registry/disaster-aid.ts:85`). `get_disaster_aid_status` discloses `daysToNoticeDeadline` (`disaster-aid.ts#disasterAidStatus:319-322`).
- **Handler:** `recordAidFiling` handles the prior-filing case (`:101-118`); `evaluateDisasterAid` performs the notice check (`:410-419`) and computes `dueDay` (`:542`); `claim_disaster_aid` appends the dedupe key and guards `applications.includes(dedupeKey)` (`registry/disaster-aid.ts:248-256`).
- **Mutation:** `extendedSystems.aidFilings` (max 24), `programsState.applications` (application id + dedupe key), `programsState.funds` (pool + recovery key), `state.scheduled` (one `grant_payment`).
- **Night caller:** `grantReceiptsNight` matches on `kind === 'grant_payment'` and `dueDay === clock.day`, and settles once per `settlement:grant:<id>:<yearIndex>` ledger key (`transfers-night.ts:268-298`; composer `finance-system.ts:174`).
- **Observation:** `daysToNoticeDeadline`, `claimed` flag and `poolRemainingCents` come from `disasterAidStatus` (`disaster-aid.ts:302-329`); a duplicate call returns `ALREADY_FILED` with the `dedupeKey` in `data`.
- **Ledger effect:** no second receivable for a duplicate; a clamped due day still produces exactly one receipt, just on the wrong day.
- **Evidence class:** source-verified. The notice-laundering conclusion is derived from the monotonic clock (`filedDay` always set to `state.clock.day` by the tool) plus the `earliestFiledDay` guard.

## Worked examples (source-derived, not executed)

- **Notice laundering refused (GD-01):** loss day 100, first filing day 120 → `filedDay=120`, window 20. Re-file on day 150 with a later loss day 130: `earliestFiledDay=120`, new window `120-130=-10 < 120-100=20` → handler returns the unchanged state (`disaster-aid.ts:114-116`). The 30-day clock cannot be reset.
- **Backdating persists (GD-M3):** loss day 100, first filing day 120 with 40 acres and `pasture_records`. Re-file on day 150 with the same loss day but 200 acres: guard compares equal windows (20 < 20 is false), so the new record is stored with `filedDay=120`. The larger acreage is backdated to day 120.
- **Lag truncation (GD-M1):** reported day 350 → `350+45=395`, clamped to 365. The scheduler receives `dueDay=365, dueYearIndex=0`, so a 45-day lag becomes 15 days and the payment never enters the next crop year.

## Resolved since prior audit

- **GD-01 (historical: "a second filing replaces the first and can launder the 30-day notice")** — source-verified resolved as to the *notice clock*: `recordAidFiling` preserves the earliest filed day and refuses a later loss day. The residual backdating of acres/documents is a separate, lesser finding (GD-M3) and is reported as such, not as a re-opened GD-01.
- **Once-only `grantReceiptsNight` settlement** — verified live with the `settlement:grant:` once key (`transfers-night.ts:279-280`). Do not re-report the duplicate-settlement caveat.

Findings: GD-M1, GD-M3.
