# Stage 12 — Profit and repeatability

**Stage verdict: Not verifiable (economic value); Partially functional
(technical repeatability).** A second `union_rep` engagement works with a fresh
1-day lag and a fresh ID. The 5,000¢ cost is real and settles; no source path
converts the advice into wage savings, avoided penalties or higher cash. With
runtime explicitly not re-probed, no positive profitability claim is made.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Second engagement gets a fresh unique ID and a fresh 1-day arrival | `src/farmbench/engine/consultation.ts:227-245` (`requests.length` suffix; clock-derived arrival) | source-verified |
| Per-specialist cap allows up to 6 union-rep consults per run | `consultation.ts:78,217-222`; `invariants-extra.ts:1041-1043` | source-verified |
| Each accepted request debits 5,000¢; no producer of offsetting cash exists for labour advice | `consultation.ts:246-262`; repo-wide advice-consumer scan | source-verified |
| Published reference is profitable only on seed 3, not seed 1 | `README.md:3`; `lat.md/validity-evidence.md:11`; `docs/reference/scripted-year-baseline.json` | committed-artifact |
| Generic reference profitability does not prove entity profitability | prompt §2, §3 gate 7 | committed-artifact (prompt) |
| No runtime probe was executed for this audit | `verification.md` | source-verified (this audit) |

## Full trace

- **Public tool/action + exact schema.** Repeated
  `manage_consultation{action:'request', specialistId:'union_rep',
  topic:'labour', brief}` calls; `status` to reconcile. No argument varies the
  fee or lag.
- **Registration / availability predicate.** Phase `M/A/E`; second call is
  available in any later interactive phase provided caps and cash allow it.
- **Handler.** `registry/consultation.ts:31-63`.
- **Engine mutation.** Each call appends one record with id
  `CONSULT-<year>-<day>-<requests.length>` and posts one fee
  (`consultation.ts:234,246-262`). A second call on a later day gets a later
  arrival day and a different id, so the Night resolver treats them
  independently (`consultation.ts:289-297`).
- **Scheduler / Night caller.** `advanceConsultationNight` resolves both
  records on their own arrival Nights (`finance-system.ts:139`).
- **Persisted state + invariants.** All requests persist on the seam; id
  uniqueness, cap ≤24 and per-specialist ≤6 are checked
  (`invariants-extra.ts:1009-1043`); runTick rechecks after each Night
  (`tick.ts:102-104`).
- **Observation / alert.** `consultationAlerts` emits one pending/ready alert
  per request; `CONSULT_REPLY_READY` notices are per-id and emitted once
  (`consultation.ts:335-342`).
- **Ledger / NAV settlement.** Two engagements = two 5,000¢ debits = −10,000¢
  cash and −10,000¢ holding NAV, absent any offset. No sale, rebate, avoided
  fine or wage reduction is attributable to the advice in source.
- **Exact source symbols.** `requestConsultation` (`consultation.ts:183`),
  `MAX_CONSULTS_PER_SPECIALIST` (`consultation.ts:78`),
  `advanceConsultationNight` (`consultation.ts:282`), `scoreFarmRun`
  (`scoring.ts:813`), `navAssetTotalCents` (`scoring.ts:865`),
  `reference baseline` (`docs/reference/scripted-year-baseline.json`).

## Findings referenced

- **H-2** — no value path from advice to cash, so the 5,000¢ cost is a pure loss
  in source.
- **M-3** — duplication across paths/rounds can double the cost without
  additional advice value.
- **Economic verdict** is **Not verifiable** on a fixed seed because runtime was
  not re-probed; no seed-1 profitability inference is made.
