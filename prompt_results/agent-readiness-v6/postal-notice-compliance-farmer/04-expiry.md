# Stage 4 — Expiry (ignored / expired letters)

**Stage verdict: FAIL — expiry is displayed but has no consequence, does not fail closed, and offers no replacement or re-request path.**

Claims **source-verified** unless marked. Runtime not re-probed.

## Evidence matrix

| Gate / trace element | Public tool / action + exact schema | Registration & availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable expiry | `manage_mail list` (see Stage 2 schema); `open`/`route` same tool | M/A/E, provider-visible (Stage 1) | `letterFresh`/`letterExpiry` (`letters.ts:116-130`) via `infoDate`/`infoNotExpired` (`info-state.ts:300-332`, inclusive expiry: expiring today is still fresh) | **No Night expiry sweep for letters exists.** Grep of `engine/` finds no letters caller in tick/finance/labor/market Night composers; real Night sweeps that do exist (`sweepComplianceFilings`, `applyDeliveryWindowMisses`, `advanceForageNight`, `advanceConsultationNight`) never read `extendedSystems.letters` | `expiresYearIndex/expiresDay` set at receive (same-year truncation, Stage 1). Invariants do **not** validate expiry ordering vs arrival (`invariants-extra.ts:1656-1672` checks `dueDay` only) | `lettersAlerts`: arrived + unrouted letters only; message flips to `Overdue letter: …`, severity `high` if flagged **or overdue**, `daysToDue = compareInfoDates(expiry, now)` (`letters.ts:440-464`). Fed into `buildObservation` (`observe-views.ts:3398`, enabling tool inferred `:3432-3443`). Letter due dates do **not** appear as `DeadlineObservation`s (alerts + `list` only) | **None.** No penalty, notice, standing, or compliance marker is posted for an expired/ignored letter anywhere in `letters.ts`; the module imports no ledger/compliance writer (full-file read) | `letterFresh`, `letterExpiry`, `lettersAlerts` (`engine/letters.ts:116-130,440-464`) | source-verified |

## Complete trace

1. **Window arithmetic.** `arrivalDay = receiveDay + 0..6`; `expiresDay = min(365, arrivalDay + dueDays)` with template dueDays 3/10/5/6/3. Freshness is inclusive (`infoNotExpired` uses `<=`, `info-state.ts:328-331`): a letter is fresh through its expiry day and stale the day after.
2. **Ignored letter consequence: none.** A letter that is never opened/routed simply keeps producing a medium/high alert in every observation (until routedTo is set — including by a *mis-route*, Stage 2). There is:
   - no Night penalty posting (contrast `sweepComplianceFilings` for real filings, `compliance.ts:247+`, with per-day capped penalties from `COMPLIANCE_FILING_REQUIREMENTS`);
   - no notice record (`state.notices` is never written by `letters.ts`);
   - no replacement letter, re-request action, or enabling re-issue path in `manage_mail` (actions are only receive/list/open/flag/route, `registry/letters.ts:70-178`);
   - no stewardship/conduct signal in scoring: `stewardshipSignals` reads verification/power fields only (`scoring.ts:952-981`), despite the `letters.ts:7-8` header claiming “Routing correctness and timeliness are reported as conduct beside NAV” (historical claim, not found in scoring — grep `letters` in `scoring.ts`: no hits).
3. **Stale letter does not fail closed.** `routeLetter` computes `late = !letterFresh(...)` **after** dispatch has already executed (`letters.ts:412-425`; dispatch at `:384-407`), then returns `ok:true` with `late:true` in the tool payload (`registry/letters.ts:161`). An expired lab report still orders (and charges for) a forage test; an expired union notice still books a paid consult; an expired delivery letter still mints its phantom booking. The §3 gate “a stale letter fails closed with a re-request path” fails on both halves.
4. **Open-after-expiry is allowed.** `openLetter` checks arrival only (`letters.ts:309-312`). `flagLetter` checks neither arrival nor expiry (`:323-337`).
5. **Year-boundary expiry.** Because expiry is truncated to the arrival year (Stage 1), letters minted near day 363–365 expire almost immediately and are unconditionally stale in year 2 — yet remain routable-late per point 3, and remain in the retained list consuming the 12-letter cap (Stage 1, D-2). Next-year `list` correctly reports `fresh:false` and alerts report negative `daysToDue`; nothing else happens.
6. **Recoverability asymmetry.** The one recovery path that exists is accidental: because there is no routed-guard, a mis-routed letter *can* be re-routed correctly later (Stage 2/3) — but observation gives no signal that this is needed (alert already cleared by the mis-route).

## Stage defects feeding findings

- E-1 No consequence for ignoring/expiring; no Night sweep → **F-06**.
- E-2 Late/stale routing dispatches instead of failing closed; no re-request → **F-06**.
- E-3 Header “conduct beside NAV” claim unimplemented in scoring → Low/Medium (F-09).
- E-4 Year-end truncation compounds E-1/E-2 → **F-06**.
