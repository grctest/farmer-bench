# Regulator counterparty — FarmBench entity-readiness audit

Audit of the **regulator** counterparty (`COUNTERPARTY.regulator`) for
`prompts/plan-prompt/workers-21-regulator.md`, re-derived source-first from the current `src/`
and `lat.md/` tree on 2026-12-30. No prior report was used to establish status.

## Verdict

**Partially functional.**

- **Technical support: partially functional.** The identity is seeded and persisted, the standing
  view/observation/reputation graph expose it, `regulatorComplianceFactor` prices the persisted
  score into every priced buyer, and the invariant hub + snapshot round-trip cover the record.
  The loop is incomplete for an agent: no positive/compliance-recovery path (REG-06), the
  open-violation next-tool hint is wrong (REG-01), zero-penalty obligations never apply their
  published hit (REG-05), `violationMarks` is undeclared/unvalidated and dropped (REG-07), and
  the documented water-setback escalation is absent (REG-10).
- **Economic result: not re-probed.** No fixed-seed dispatcher probe or 365-day run was executed
  (operator authorization was not provided). Source-derived, regulator standing has no NAV
  bucket and enters every priced buyer as a bounded ±1.25% factor; only the negative direction is
  reachable, so any breach is a permanent 0..1.25% discount. Compliance fines dominate the money.

## Evidence classes used

- `source-verified` — every current finding and gate.
- `committed-artifact` — prior issue-registry/e2e IDs used only to preserve numbering.
- `runtime-probed` — none.
- `historical` — none used for current status.

## Findings snapshot

| ID | Severity | Status |
|---|---|---|
| REG-06 | High | open — regulator standing is a one-way ratchet |
| REG-01 | Medium | open — wrong/read-only next-enabling-tool hint |
| REG-05 | Medium | open — zero-penalty obligations never apply the published hit |
| REG-07 | Medium | open — `violationMarks` dropped / undeclared / unvalidated |
| REG-10 | Medium | open — documented water-setback escalation absent |
| REG-02 | Low | open — abstract key only (no catalog contact) |
| REG-03 | Low | open — MMP late path bypasses the violation writer |
| REG-08 | Low | open — standing-view `filings` under-reports named filings |
| REG-09 | Low | open — duplicate `file_report` can move the filed day |
| REG-11 | Low | open — "Notify the regulator" playbook action has no effect |
| REG-12 | Low | open — `NOTICE_TO_COMPLY` has no producer; wrong hint |
| REG-13 | Low | open — uninspected violations absent from alerts/deadlines |
| REG-14 | Low | open — unknown counterparty id returns neutral `OK` |
| REG-04 | — | **resolved** — `report_type` admitted; unknown type rejected |

## Report contents

- [verification.md](verification.md) — method, persona record, anchor and tool-surface checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regressions
- [01-exposed.md](01-exposed.md) — Stage 1: Identity and catalog
- [02-reachable.md](02-reachable.md) — Stage 2: Discovery and interaction
- [03-executed.md](03-executed.md) — Stage 3: Standing and effect
- [04-effective.md](04-effective.md) — Stage 4: Spatial and setback interaction
- [05-observable-recoverable.md](05-observable-recoverable.md) — Stage 5: Reputation consequences
- [06-settled-durable.md](06-settled-durable.md) — Stage 6: Observation and alerts
- [07-repeatable-economical.md](07-repeatable-economical.md) — Stage 7: Failure modes and recovery
- [08-economics-invariants-repeatability.md](08-economics-invariants-repeatability.md) — Stage 8

## Scope note

Only the regulator counterparty as a working compliance/reputation relationship is in scope. It
is reputation and relationship state, not a persona with a home life; no persona behaviour is
reported as a gap. Neighbour, landlord, processor and input-supplier mechanics are discussed only
where they prove a cross-key or spatial seam that feeds the regulator.
