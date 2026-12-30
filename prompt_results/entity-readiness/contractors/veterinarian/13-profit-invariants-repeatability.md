# Stage 13 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable at runtime (source-verified implementation;
no fixed-seed probe was executed).

The state invariants and arithmetic are internally consistent, and the guard
paths that return registered codes fail cleanly. Two guard paths fault at the
dispatcher (`VETR-01`, `VETR-02`). No source-only observation can establish
the vet's economic viability; the proposed probe below is the required
follow-up.

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Invariant gate | ran each Night via `runTick` / `endPhase` | `assertStateInvariants` wires `assertConsultationState` and `assertLivestock` | Console: no mutation; validates | Consultation: cap 24, unique ids, per `(year,specialist)` cap 6, cost range, brief/quality bounds, suggestion/confidence bounds, expiry; vet scripts: cap 24, unique ids, valid kind/dates | n/a | n/a | `engine/state/invariants.ts#assertStateInvariants`; `invariants-extra.ts#assertConsultationState`; `invariants-livestock.ts#assertLivestock` | source-verified |
| Guard: healthy herd | `manage_livestock action=call_vet` | paid handler | Returns `VALIDATION_ERROR` | unchanged state | no fee | no posting | `engine/livestock/call-vet.ts#callVetLivestock` | source-verified |
| Guard: out-of-scope topic | `manage_consultation action=request` | paid handler | `VALIDATION_ERROR` | unchanged | n/a | no posting | `consultation.ts#requestConsultation` | source-verified |
| Guard: equity/budget | `manage_consultation action=request` | paid handler | `INSUFFICIENT_FUNDS` / `RECORD_CAP_EXCEEDED` | unchanged | counters in status | no posting | `consultation.ts#requestConsultation` | source-verified |
| Guard: missing script | `manage_livestock action=call_vet`; `euthanize_livestock` | paid handlers | `VET_SCRIPT_REQUIRED` with `enablingTool: issue_vet_script` | unchanged | refusal data names the enabling tool | no posting | `engine/livestock/call-vet.ts#callVetLivestock`; `tools/registry/animal-care.ts#euthanize_livestock` | source-verified |
| Guard: 0% cash | procedures/consults | paid handlers | `INSUFFICIENT_FUNDS` (consult) / `INSUFFICIENT_FUNDS` with `borrow_operating_line` (procedures) | unchanged | returns required amount | no posting | `consultation.ts#requestConsultation`; `engine/livestock/call-vet.ts#callVetLivestock` | source-verified |
| Guard: reportable disease | `manage_livestock action=call_vet` | paid handler | `REPORTABLE_DISEASE_HOLD` | unchanged | **becomes `HARNESS_ERROR` at dispatch** | no posting | `engine/livestock/call-vet.ts#callVetLivestock`; `runner/dispatcher.ts#invokeToolCore` | source-verified; **VETR-01** |
| Guard: diagnostic cert/early | `run_herd_diagnostic` | paid handler | `CERT_REQUIRED` / `TASK_NOT_DUE` | unchanged | **becomes `HARNESS_ERROR` at dispatch** | no posting | `engine/herd-health-programme.ts#runHealthDiagnostic`; `runner/dispatcher.ts#invokeToolCore` | source-verified; **VETR-02** |
| Repeat / budget persistence | `manage_consultation status` | read | Budget recomputed per year; retained records capped at 24 | Year 2 resets `perSpecialistUsed`; retained history pruned of resolved records when needed | status shows `requestsUsedLifetime` | no new charge on read | `consultation.ts#requestConsultation`, `#pruneResolvedForRetention` | source-verified |
| Standing persistence | reputation state | all writes via `adjustReputation` | Score persisted on `reputation.counterparties.vet`; survives year boundary; no year reset | Included in `FarmState`; no reset code | observation reputation block + `manage_consultation status` | n/a | `reputation.ts#adjustReputation`, `#createReputationState` | source-verified |
| NAV / profit | `scoreFarmRun` | terminal | `profitCents = terminal.total − opening.total`; fees reduce cash | Terminal state | `get_nav_breakdown`/finance reads | All fees are expense debits; NAV difference includes them | `scoring.ts#scoreFarmRun`; `ledger.ts#postLedgerEntry` | source-verified |

## Source-derived economics (not a probe)

| Action | Price at neutral vet standing (50) | Effect |
|---|---|---|
| Vet consultation | 25,000¢ (`professional_fees`) | Advice suggestion only, after 2 nights; no herd change |
| `issue_vet_script` (vet_visit) | 8,000¢ (`veterinary`) | 7-day script on file |
| `call_vet` | 8,000¢ (`veterinary`) | +10 health, clears non-reportable disease/quarantine; refuses healthy herd |
| Full `call_vet` cycle | 16,000¢ | Script + visit |
| `pregnancy_check` | 1,500¢ | Boolean pregnancy readout + task record |
| `assist_birth` | 3,000¢ default (jack), 12,000¢ (vet), 35,000¢ (section) | Calves or loses calf, dam health change |
| `euthanize_livestock` | 15,000¢ + 2,500¢/head (+ 8,000¢ script) | Removal + write-off + disposal duty |
| Preventive diagnostics | 800–2,500¢ | Persisted noisy/boolean result, vaccination or SCC effect |
| Sync protocols | 26,000–38,000¢ | Timed-AI booking resolved on Night |
| Embryo transfer | 250,000¢ | Seeded 50% transfer with donor genetics |

The vet is a cost centre in the model: no vet action credits cash directly.
The only reachable "return" is avoided loss (disease/quarantine clearing,
welfare/health preservation). Whether 25,000¢ advice + procedures is worth the
cost in a specific season is a runtime economic question. A single seed or the
generic reference farm would not establish it.

## Repeatability and proposed probe

- **Fixed frame:** seed `contractors-veterinarian`, `standard` ruleset,
  `buildStartingState(loadCatalogBundle())`, 365 days.
- **Proposed positive run (not executed):** on day 1/2 book one vet `health`
  consult with a 12+ character brief; assert 24/6 counters move 0 → 1;
  advance Night twice; assert `CONSULT_REPLY_READY` notice, suggestion in the
  closed set, confidence in [0.3,1], ledger exactly one `professional_fees`
  debit of 25,000 (neutral standing), and no herd mutation; then set a
  non-reportable disease, `issue_vet_script`, `call_vet`, assert +10 health,
  `disease` removed, `veterinary` debit 8,000, `+2` net vet standing from the
  full cycle, and invariants hold. Repeat in year 2 to confirm the 6-per-year
  cap resets and retained history stays ≤24.
- **Proposed negative runs (not executed):** a 12-character boundary brief;
  a 13-character brief; an out-of-scope topic; two identical requests within
  90 days; a reservation at the 24/6 cap; a 0% cash farm; a healthy herd with
  no script; a reportable-disease herd with script (must not become
  `HARNESS_ERROR` after VETR-01); an early diagnostic (must not become
  `HARNESS_ERROR` after VETR-02).
- **Invariant verification:** every probe should assert
  `assertStateInvariants` after the tick and assert the ledger balance
  invariant.

## Findings touching this stage

- **VETR-01 (High)**, **VETR-02 (High)** — guard paths fault at dispatch.
- **VETR-07 (Low)** — fee varies with standing; account for that in any
  reconciliation assertion.

## Verdict statement

- **Technical support:** Partially functional.
- **Economic viability:** Not probed; not established.
