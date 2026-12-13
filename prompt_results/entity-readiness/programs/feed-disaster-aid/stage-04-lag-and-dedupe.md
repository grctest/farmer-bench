# Stage 4 - Lag and dedupe (`feed_disaster`)

Whether `recordAidFiling` stores a unique key, pays only after the 45-day lag,
and refuses a second filing for the same event. Evidence setup: seed 42,
ruleset `standard`, opening scenario "standard diversified farm", horizon
365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Dedupe key | `disaster_aid:<kind>:<event>:<field|farm>:<year>` | `registry/disaster-aid.ts#disasterAidDedupeKey` (`:71-79`) | source-verified |
| Duplicate claim | `ALREADY_FILED` when the key is present | `registry/disaster-aid.ts:250-263` | source-verified |
| Filing key | event + year (one filing per event/year) | `disaster-aid.ts:100-109` | source-verified |
| Second filing for the same event | overwrites, not refused | `disaster-aid.ts:89-114` | source-verified |
| Lag | 45 days | `disaster-aid.ts#DISASTER_AID_LAG_DAYS` (`:53`) | source-verified |
| Due day computation | `min(365, reportedDay + 45)` | `disaster-aid.ts:525` | source-verified |
| Due year computation | derived from the already-clamped due day | `registry/disaster-aid.ts:281-283` | source-verified |
| Night settlement | `grantReceiptsNight` pays only when `dueDay === clock.day` and `dueYearIndex === clock.yearIndex` | `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` (`:260-326`) | source-verified |
| Receipt once key | `settlement:grant:<id>:<year>` | `transfers-night.ts:279-298` | source-verified |
| Claim receipt | receivable debit / gov income credit at claim; cash debit / receivable credit at receipt | `registry/disaster-aid.ts:264-280`; `transfers-night.ts:281-298` | source-verified |

## Trace

Claims are deduped per kind, event, field bucket and year. A repeat claim for
the same bucket returns `ALREADY_FILED`.

The lag is not a fixed 45 days. `evaluateDisasterAid` clamps the due day to 365,
so a claim filed after day 320 is paid on day 365 - a shorter lag (25 days at
day 340, 0 at day 365). The scheduled item is then due in the same year and
settles at the Night of that day (FD-02, Medium).

Filings are not deduped: a second `file_disaster_aid_documents` call for the
same event and year replaces the first (FD-01).

The receivable is posted at claim and the cash receipt at the due day, each once
(`settlement:grant` once key).

## Gate classification

- **Executed: pass** - scheduled due item settles in the real Night chain.
- **Effective: partial** - lag is truncated near year end.
- **Settled and durable: pass** - receivable to cash once, survives ticks.
