# Stage 1: Identity, service ID and discovery — Accountant (paid specialist)

**Stage verdict: Fully functional.** Fee/lag/topic are published in the `status` response and tool description before commitment.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_consultation action=request` + `status`; schema admits `specialistId`/`topic`/`brief` with aliases and `requestKey` (`tools/registry/consultation.ts:42-136`). |
| Registration and availability predicate | One entry, domain `observe`, phase `M/A/E`, provider-visible via `nonPlaceholderTools`; `SPECIALIST_TOPICS.accountent=[finance]` (`consultation.ts:159`). |
| Handler and validation/normalization | `requestConsultation` validates specialist, topic scope, brief >=12 chars, duplicate and caps (`consultation.ts:295-388`). |
| Engine mutation | Creates one `CONSULT-…` record with 5-day arrival and posts 20,000c debit; no crop/live mutation (`:404-465`). |
| Scheduler / Night caller | `finance-system.ts:145` calls `advanceConsultationNight` each Night. |
| Persisted state + invariants | `extendedSystems.consultations.requests`; `assertConsultationState` called by `assertStateInvariants:183`. |
| Observation / alert / deadline | `consultationAlerts` + status publish fee, lag, topic and arrival (`consultation.ts:1215-1290`; tool status `:184-235`). |
| Ledger / NAV settlement | One balanced `professional_fees`/`cash` ledger entry; NAV reads ledger via `scoreFarmRun:968`. |
| Exact source symbols | SPECIALISTS; requestConsultation; consultationToolEntries; exportToolSchemas; assertConsultationState |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PARTIAL | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

S-01 (discovery alias); S-03 (ready alert).

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
