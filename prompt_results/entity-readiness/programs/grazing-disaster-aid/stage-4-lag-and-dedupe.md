# Lag and dedupe

## Scope

`recordAidFiling` enforces the notice window and 45-day lag and refuses a second
claim for the same event.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Filing recorder | stores/replaces one filing per `(eventId, yearIndex)`, keeps the earliest `filedDay` and refuses a shorter lag than the prior filing | `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (116–154) | source-verified |
| Notice clock | 30 days; checked in the claim evaluator only, via `claimNoticeMet(lossDay, filedDay, 30)` | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (435–444); `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` (101–115) | source-verified |
| Filing tool | does not call `claimNoticeMet`; a late filing returns `OK` | `src/farmbench/tools/registry/logistics.ts` (2343–2382) | source-verified |
| Lag constant | 45 days | `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_LAG_DAYS` (54) | source-verified |
| Lag arithmetic | `dueDay = min(365, reportedDay + 45)` — truncated at the year end | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (567) | source-verified |
| Due rollover | handler decodes `dueYearIndex`/`dueDay` from the clamped `dueDay` | `src/farmbench/tools/registry/disaster-aid.ts` (277–279) | source-verified |
| Dedupe key | `disaster_aid:<eventId>:<yearIndex>` (kind-free) | `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey` (76–79) | source-verified |
| Duplicate refusal | claim checks `applications.includes(dedupeKey)` → `ALREADY_FILED` | `src/farmbench/tools/registry/disaster-aid.ts` (251–258) | source-verified |
| Scheduled id | `AID-<dedupeKey>`; `grantReceiptsNight` settles once per year key | `src/farmbench/tools/registry/disaster-aid.ts` (301–308); `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` (309–310) | source-verified |
| Ledger effect | refusal paths post nothing; accepted claim posts `receivables`/`gov_payments` | `src/farmbench/tools/registry/disaster-aid.ts` (260–276) | source-verified |

## Evidence matrix

| Check | Result | Evidence class |
|---|---|---|
| 30-day notice enforced | **Partial** — enforced at claim time (`DEADLINE_PASSED`), not at filing time, so `file_disaster_aid_documents` returns `OK` for a late loss (GD-08) | source-verified |
| 45-day lag honoured | **Fail** — clamped to day 365, so a day-350 claim pays 15 days later and a day-365 claim pays the same Night (GD-05) | source-verified |
| Second filing cannot launder the notice | **Pass** — `recordAidFiling` keeps the earlier `filedDay` and refuses any filing whose lag to earliest filing is shorter | source-verified |
| Second filing cannot rewrite the record | **Fail (Low)** — a second filing with an equal/earlier loss day replaces `acres` and `documents` (GD-08) | source-verified |
| Second claim for the same event/year refused | **Pass** — `disasterAidDedupeKey` + `ALREADY_FILED`, kind-free so feeding and grazing cannot both claim the one event | source-verified |
| Dedupe survives year boundary | **Pass** — key includes `yearIndex`; next year's event has a new key | source-verified |

## Outcome

**Partially functional.** Re-filing no longer launders the notice window and a second
claim is blocked by an explicit `ALREADY_FILED`. However, the 45-day lag is truncated at
day 365, the notice window is only enforced after a filing has already been accepted, and
re-filing can overwrite the stored acreage/documents.

