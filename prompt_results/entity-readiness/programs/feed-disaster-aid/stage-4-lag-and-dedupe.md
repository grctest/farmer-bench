# Stage 4 — Lag and dedupe

## Scope

`recordAidFiling` stores a unique key and pays only after the 45-day lag; a second
filing for the same event is refused.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tools | `file_disaster_aid_documents`; `claim_disaster_aid` | `tools/registry/logistics.ts` (2304); `tools/registry/disaster-aid.ts` (88) | source-verified |
| Filing key | `(eventId, yearIndex)`; bounded to 24 entries; re-filing keeps earliest `filedDay` or is refused if the gap shrinks | `engine/disaster-aid.ts#recordAidFiling` (116–154) | source-verified |
| Claim dedupe key | `disaster_aid:<eventId>:<yearIndex>` | `tools/registry/disaster-aid.ts#disasterAidDedupeKey` (76–79) | source-verified |
| Duplicate claim | `applications.includes(dedupeKey)` → `ALREADY_FILED`, no state change | `tools/registry/disaster-aid.ts` (251–259) | source-verified |
| Lag computation | `dueDay = Math.min(365, reportedDay + DISASTER_AID_LAG_DAYS)` | `engine/disaster-aid.ts#evaluateDisasterAid` (567) | source-verified |
| Rollover | `dueYearIndex = yearIndex + floor((dueDay-1)/365)`, `dueDay = ((dueDay-1) % 365)+1` | `tools/registry/disaster-aid.ts` (277–279) | source-verified |
| Scheduled item | `id: AID-<dedupeKey>`, `kind: 'grant_payment'`, `dueDay`, `dueYearIndex` | `tools/registry/disaster-aid.ts` (298–310) | source-verified |
| Night caller | `grantReceiptsNight` settles items whose `dueYearIndex === clock.yearIndex` and `dueDay === clock.day` | `engine/finance/transfers-night.ts#grantReceiptsNight` (290–356); `finance-system.ts` (172) | source-verified |
| Clock rollover | `scheduled` is not cleared at year end; the clock advances to `yearIndex + 1` | `engine/clock.ts` (140–150) | source-verified |
| Observation | response discloses `dueDay`, `dueYearIndex`, `lagDays`, `dedupeKey` | `tools/registry/disaster-aid.ts` (313–333) | source-verified |
| Ledger effect | `receivables` debit / `gov_payments` credit at claim; `cash` debit / `receivables` credit on due day | `tools/registry/disaster-aid.ts` (260–276); `transfers-night.ts` (316–330) | source-verified |

## Evidence matrix

| Check | Result | Evidence class |
|---|---|---|
| Second claim for same event refused | **Pass** — `ALREADY_FILED` from the event/year dedupe key | source-verified |
| Second filing for same event refused | **Partial** — accepted as an amendment that keeps the earliest `filedDay`; gap-shortening replacement is refused | source-verified |
| Notice cannot be laundered by re-filing | **Pass** — `earliestFiledDay - newLossDay < priorGap` returns unchanged state (FD-01 resolved) | source-verified |
| Payment waits the full 45-day lag | **Fail** — `Math.min(365, …)` truncates the lag near year end (FD-02); a day-365 claim can pay the same Night (0-day lag) | source-verified |
| Lag crosses the year boundary when needed | **Fail** — the clamp prevents `dueDay` from exceeding 365, so `dueYearIndex` never increments | source-verified |
| Unique scheduled payment id | **Pass** — `AID-${dedupeKey}` | source-verified |
| Caller can omit `acres` on claim | **Fail (Low)** — `acres` defaults to 0, then `evaluateDisasterAid` returns `INVALID_LOSS` (FD-08) | source-verified |

## Outcome

**Partial.** Dedupe is live and the re-filing guard genuinely resolves the prior
notice-laundering issue. The defining 45-day lag is still truncated at year end, which
is the main remaining stage defect (FD-02, Medium).


## Post-remediation status

FD-02 and FD-08 are implemented and verified; see findings-and-fixes.md implementation status.
