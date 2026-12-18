# Stage 4: Lag and dedupe

Verdict: **Partial** · Evidence class: **source-verified**

Question: does `recordAidFiling`/`claim_disaster_aid` store a unique key, pay only after the 45-day lag, and refuse a second filing for the same event?

## Evidence matrix

| Gate | Status | Evidence | Symbol | Evidence class |
|---|---|---|---|---|
| Exposed | Pass | Tool returns `dueDay`, `dueYearIndex`, `lagDays`, `dedupeKey` and schedules `grant_payment` | `disaster-aid.ts:274-276`, `:295-307`, `:310-330` | source-verified |
| Reachable | Pass | Dedupe key checked against `programsState.applications` before any posting | `disaster-aid.ts:248-256` | source-verified |
| Executed | Pass | Key is `disaster_aid:<event>:<year>` — field-free; second claim returns `ALREADY_FILED` | `disaster-aid.ts#disasterAidDedupeKey` (`:73-78`), `:250-255` | source-verified |
| Effective | Partial | Lag is `DISASTER_AID_LAG_DAYS = 45` but `dueDay` is clamped with `Math.min(365, reportedDay + 45)`, shortening it for claims after day 320 | `disaster-aid.ts#evaluateDisasterAid` (`:542`); `disaster-recovery-view`/tool rollover `:274-276` | source-verified |
| Observable | Pass | `ALREADY_FILED` carries the dedupe key; `dueDay`/`dueYearIndex` disclosed; `lagDays` disclosed (but can be inaccurate after day 320) | `disaster-aid.ts:250-255`, `:326-328` | source-verified |
| Settled | Pass | Cash arrives through one scheduled `grant_payment` at the computed due day | `disaster-aid.ts:295-307`; `transfers-night.ts#grantReceiptsNight` (`:268-298`) | source-verified |
| Repeatable | Pass | One claim per event/year regardless of field argument; recovery key also field-free | `disaster-aid.ts:73-78`, `:178-184` | source-verified |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `claim_disaster_aid` | disaster-aid `invoke` | appends `disaster_aid:<event>:<year>` to `applications`; appends scheduled grant | `grantReceiptsNight` | `ALREADY_FILED` with `dedupeKey`; `dueDay`, `dueYearIndex`, `lagDays` | receivable at claim; cash at due day | `src/farmbench/tools/registry/disaster-aid.ts:248-307`; `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey` (`:73-78`) | source-verified |
| `evaluateDisasterAid` | engine helper called by handler | none (pure decision) | n/a | `dueDay` in decision | none | `src/farmbench/engine/disaster-aid.ts:537-547` | source-verified |
| `get_disaster_aid_status` | quotes `invoke` | none | n/a | `claimed` flag via `disaster_aid:` application prefix | none | `src/farmbench/tools/registry/quotes.ts:926-942`; `disaster-aid.ts:323-327` | source-verified |

## Trace and notes

- Dedupe is field-free: `disasterAidDedupeKey(eventId, yearIndex) = 'disaster_aid:<encodedEvent>:<year>'` (`disaster-aid.ts:73-78`). It is checked after eligibility but before ledger posting (`:248-256`), so a duplicate returns `ALREADY_FILED` with no mutation. The `fieldId` argument only validates field existence and is echoed in the response (`disaster-aid.ts:102-109`, `:313`); it cannot split the dedupe key.
- The recovery key is likewise farm-scoped: `disasterRecoveryKey(eventId, _fieldId, yearIndex) = 'disaster_recovery:<encodedEvent>:farm:<year>'` (`disaster-aid.ts:178-184`) — the field argument is deliberately ignored and named `_fieldId`.
- **Prior High cross-bucket cap/dedupe bypass is resolved** at source: both keys no longer include a caller field id, and the shared ceiling is one per event/year.
- **F-04 (Low, open):** `evaluateDisasterAid` returns `dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)` (`disaster-aid.ts:542`). The tool's rollover arithmetic (`dueYearIndex = yearIndex + floor((dueDay-1)/365)`, `dueDay = ((dueDay-1)%365)+1`, `:274-276`) never sees a value above 365, so a claim on day 350 is due on day 365 (15-day lag) in the *same* year, not 45 days later in the next year. The response still publishes `lagDays: 45` (`:328`), so the observed lag is inaccurate for claims after day 320.
- `grantReceiptsNight` settles exactly one payment per scheduled grant: it filters `kind === 'grant_payment'`, `amountCents > 0`, matching `dueYearIndex`/`dueDay` (`transfers-night.ts:268-275`) and guards with once key `settlement:grant:<item.id>:<year>` (`:279-298`). The scheduled id embeds the dedupe key (`AID-<dedupeKey>`, `disaster-aid.ts:298`), so a replay cannot double-post.
