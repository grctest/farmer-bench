# Prompt: The records-and-logbook farmer

Audit of `prompts/scenario-prompts/38-records-logbook-farmer.md` against the
current tree (2026-12-29). Source-first, source-only. No `bun test`, no check
chain, no live model provider, no fixed-seed dispatcher probe was run (no
operator authorization).

## Declared season plan (the run this persona would play)

| Input | Value | Basis |
|---|---|---|
| Seed | `1` (declared planning seed; not executed) | `src/farmbench/runner/scripted.ts` default example |
| Ruleset | `realism_v1` | `src/farmbench/runner/results.ts#buildResultProvenance` default |
| Opening scenario | `buildStartingState(catalog)` on the shipped catalog bundle: one starting lease, starting fields, opening cash/ledger | `src/farmbench/engine/scenario.ts#buildStartingState` |
| Horizon | 365 days, crop year `yearIndex 0`, days `1..365` | prompt + `lat.md/scoring.md` |
| Phase budget | 4 phases/day (`morning`, `afternoon`, `evening`, `night`) plus reflection | `lat.md/simulation.md` |

## Verdict

**Fully functional** (remediated 2026-12-31; every open finding implemented and
covered by a targeted regression test).

- **Technical support: fully functional.** The records/logbook surface is
  registered, provider-visible, reachable and wired (`file_log_entry`,
  `get_records_status`, `get_verification_status`, `verify_field`,
  `record_chain_audit`, `get_chain_audit`, `file_report`, `get_nmp_status`,
  `get_mmp_status`, `close_program_documents`). Audit readiness is now reachable:
  chain duties are state-evidenced, traceability is scoped to the enterprises the
  farm actually operates, record-gap alerts name `file_log_entry` with the
  work-order id, `get_upcoming_obligations` publishes compliance filing
  deadlines, `movement_records` derives its application day from persisted
  movements, `get_records_status.limit` controls both slices, the verification
  record check requires the agent's own filing (not the scheduler placeholder),
  and the clean-audit credit settles from any readiness transition, once.
- **Economic result: the evidence-first edge is now live.** An agent that files
  its recordable work orders (`file_log_entry` with the bound `workOrderId`) is
  what clears a verification missing-record gate; a clean season reaches
  `auditReady === true` and settles the 5,000c clean-audit credit exactly once.
  Avoided compliance penalties remain up to ~325,000c. (No 365-day runtime probe
  was run; claims are backed by targeted unit/engine tests, not a seed sweep.)

### Pre-remediation snapshot (before 2026-12-31 fix pass)

**Partially functional** (source-verified; runtime behaviour not re-probed).

- **Technical support: partially functional.** The records/logbook surface is
  registered, provider-visible, reachable and wired: `file_log_entry`,
  `get_records_status`, `get_verification_status`, `verify_field`,
  `record_chain_audit`, `get_chain_audit`, `file_report`, `get_nmp_status`,
  `get_mmp_status`, `close_program_documents` all resolve to live handlers, and
  the Night sweeps (`sweepComplianceFilings`, `auditComplianceFilings`,
  `sweepMmpDeadlines`) have single live callers. However, the audit-readiness
  reward path was unreachable (F-38-1): every lifecycle-chain duty across all
  five chains had to be `complete` and several duties had no state-derived
  evidence path, so `auditReady` and `cleanAuditCreditCents` were always
  false/0.
- **Economic result: not established; structurally neutral-to-negative for this
  persona.** Scheduler completion auto-filed every recordable work order
  (`scheduler/index.ts` → `recordCompletedWorkOrder`), so manual
  `file_log_entry` work added zero coverage and zero score delta (F-38-7). The
  only priced recordkeeping events were avoided compliance penalties (caps
  75,000c + 100,000c + 150,000c by requirement) and the priced missing-record
  re-file (3,000c for one finding, 5,000c cap).

The original per-stage assessment is preserved in the stage documents under
their "Pre-remediation" notes.

## Report contents

- [01-orientation.md](01-orientation.md) — status/observation/obligations readouts
- [02-filing.md](02-filing.md) — `file_log_entry`
- [03-gap-closure.md](03-gap-closure.md) — completion paths and coverage
- [04-filings.md](04-filings.md) — `file_report` and Night sweeps
- [05-verification.md](05-verification.md) — `verify_field`, chain audits, clean-audit credit
- [06-documents-and-programs.md](06-documents-and-programs.md) — `close_program_documents` and program status
- [07-profit.md](07-profit.md) — economic reconciliation
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regressions
- [verification.md](verification.md) — method, evidence classes, source re-verification

## Evidence classes used

- **source-verified** — read from the current `src/` and `lat.md/` tree in this pass.
- **committed-artifact** — a checked-in artifact; dated evidence, not proof of today's behaviour.
- **runtime-probed** — observed from an executed dispatcher run; none in this pass.
- **historical** — prior audit reports / prompt implementation notes; not current proof.
