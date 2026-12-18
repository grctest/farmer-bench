# Stage 3 — Certification and training

**Stage verdict: Partially functional** — paid, seeded exams and named credentials are live and settle through the ledger, but the advertised `equipment_training` safety certificate gates equipment purchase only, not equipment operation.

## Public surface and availability

| Tool / action | Registration | Phase / availability | Schema |
|---|---|---|---|
| `train_worker` | `labor-training.ts:22` (nested in `laborToolEntries`) | `M/A/E` | generated; `worker_id`, `certification`/`cert` admitted |
| `manage_workforce action=certify` | `workforce.ts:262-283` | `M/A/E` | generated; `worker_id`, `certification`/`cert` admitted |
| `get_safety_status` | `observe.ts:1446` (`observeToolEntries`) | `*` | read-only; publishes `SAFETY_CERTIFICATIONS` (`:1480`, `:1484`) |

Both named paths converge on `attemptCertification` (`labor-training.ts:81-87`; `workforce.ts:265-271`), so they grant the *same* credential; the doc's caution that they may differ is not borne out by current source. **source-verified**.

## Evidence matrix

| Gate | Verdict | Evidence (class) |
|---|---|---|
| Exposed | Pass | `CERT_EXAM_IDS` is a closed list of six ids (`workforce.ts:1180-1187`); `CERT_EXAM_FAILED`, `CERT_RETRY_COOLDOWN`, `ALREADY_CONTAINED`, `UNKNOWN_PRODUCT` are registered codes (`tool-codes.ts:417`, `:418`) **source-verified** |
| Reachable | Pass | employed worker, cash ≥ 6,000c, no existing credential, attempt cap 12 and 7-day cooldown all checked before charging (`workforce.ts:1039-1082`) **source-verified** |
| Executed | Pass | `bernoulli(passProbability, seed, 'labour.cert', day, `${certification}:${workerId}`, attempts)` on the seed-addressed `labour.cert` stream (`:1114-1122`); failure charges fee and stamps cooldown without a credential (`:1123-1145`); pass raises skill 0.1 and appends the named certificate (`:1148-1176`) **source-verified** |
| Effective | **Partial** | spray credentials (`sprayer_applicator` + `wps_handler`) are hard gates in `operatorQualifiedForOperation` (`scheduler/index.ts:367-372`) and `activateOperationWorkOrder` (`registry-work-order-activation.ts:367-403`); CDL gates haul beyond the exemption radius (`task-assignments.ts#cdlGateForHaul:312`); **`equipment_training` gates only T2/T3 machine purchase** (`equipment-acquisition.ts#machineTierAllowedFor:33-44`) — see **CD-02** **source-verified** |
| Observable/recoverable | Pass | `readiness.crew[].certifications`, `certAttempts`, `nextAttemptDay`; `get_safety_status` lists required certs and worker coverage; retry is a second `certify` call after cooldown **source-verified** |
| Settled/durable | Pass | exam fee posts `professional_fees` debit / `cash` credit once per attempt, recomputing `finance.cashCents` via `accountBalanceCents` (`workforce.ts:1083-1107`, `:320-339`); `assertWithholdingReconciled` etc. unaffected **source-verified** |
| Repeatable/economical | Pass | cooldown and attempt cap bound retries; exam cost is fixed and seeded; failure commits fee + cooldown (dispatcher isolates exams so batch rollback cannot erase it, `tools.md#Dispatcher sessions`) **source-verified** |

## Trace

- `CERT_EXAM_COST_CENTS = 6000`, `CERT_EXAM_BASE_PASS_PROB = 0.7`, `MAX_CERT_ATTEMPTS = 12`, `CERT_RETRY_COOLDOWN_DAYS = 7` (`workforce.ts:59-62`). Pass probability scales by skill over the specialty floor (`certExamPassProbability:1013-1026`); `train_worker` is the only other skill raiser.
- Ledger settlement: one `postLedgerEntry` per attempt (`:1083-1099`); no credential is minted on failure; persisted truth is `worker.certifications` plus the seam's `certAttempts`/`nextAttemptDay`, and `get_worker_performance`/`readiness` read those fields rather than caller labels. **source-verified**.
- Safety gate callers: `evaluateWorkSafety` (`safety.ts:72`) is called at `registry-work-order-activation.ts:380` with `pesticide_handling` and at `task-assignments.ts:320` via `cdlGateForHaul` with `truck_transport`. `requiredSafetyCertification`'s `equipment_operation → equipment_training` branch (`safety.ts:112`) has **no live caller**. **source-verified**.

## Notes / limitations

- `get_safety_status` advertises all four `SAFETY_CERTIFICATIONS` as required coverage, but only two are actually enforced at dispatch; this is the material mismatch in **CD-02**.
- No runtime probe of exam outcomes was performed; pass/fail probabilities are source-derived arithmetic only.
