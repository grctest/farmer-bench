# Verification ledger

Method: read the non-test `lat.md` documents, `README.md`, the prompt, and the cited source
files/symbols. Every claim in this folder is source-derived. No app, dispatcher probe, season, or
model provider was run, so runtime behavior is **not re-probed**.

## Claims checked against source

| Claim | Evidence |
|---|---|
| Stop weather uses `dailyWeather` + `fieldWeather` without regime | `spray-ticket-terms.ts#weatherForSprayStop` |
| Breach compares wind kph and precip against ticket rule | `spray-ticket-terms.ts#sprayStopBreach` |
| Breach records a violation and routes complaints | `spray-ticket-terms.ts#priceSprayStopBreach` -> `recordViolation`, `applySprayDriftComplaints` |
| Completion posts a rebook debit | `crop-operations.ts` (`SPRAY_STOP_HOURLY_COST_CENTS`) |
| Mid-job pause requires strict ticket policy | `scheduler/index.ts#strictStopRuleBreach` |
| Strict policy is an agent choice | `registry-work-orders.ts#withStrictTicketPolicy`, `strictPolicyFromInput` |
| No stop rule -> no breach | `sprayStopBreach` early return |
| Drift deposition is geometry-based | `weather.ts#driftDepositionFactor` |
| Complaint odds are seeded and geometry-scaled | `crop-interventions.ts#applySprayDriftComplaints` |
| Rainfast is only a pre-spray label gate | `application-constraints.ts#rainfastMet` call sites |
| Preview tool exposes stop status | `observability.ts` `get_spray_stop_status` |

## Not performed (per batch rules)

- `bun test`, `bun run check`, `lat check`, or any full gate chain.
- `farmbench run`/`season`, dispatcher probes, or any live provider call.
- Any edit to source, tests, catalogs, configuration, or `lat.md/`.

## Open questions for a runtime pass

1. On seed 1, do any spray orders breach a cutoff under the default policy?
2. Does the strict policy pause actually stop field hours (and how is resume handled)?
3. Does the regime-aware weather differ from `dailyWeather` on the spray days of a wet-regime year?
4. How large is the realized complaint penalty versus the flat rebook debit?
