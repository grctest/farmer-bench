# Regulator counterparty — FarmBench entity-readiness audit

Audit of the **regulator** counterparty (`COUNTERPARTY.regulator`) for
`prompts/plan-prompt/workers-21-regulator.md`, re-derived source-first from the current `src/`
and `lat.md/` tree on 2026-12-30. No prior report was used to establish status.

## Verdict

**Functional (implemented).** All 13 open findings were implemented or verified in the current
tree and covered by `tests/unit/entity-readiness/workers-regulator-impl.test.ts`
(21 pass / 0 fail).

- **Technical support: functional.** The identity is seeded and persisted; the standing
  view/observation/reputation graph expose it; `regulatorComplianceFactor` prices the persisted
  score into every priced buyer; the invariant hub validates the record (including
  `violationMarks`). The loop is complete: a positive clean-year credit (REG-06), an honest
  non-tool hint for open violations (REG-01), zero-penalty obligations apply their published hit
  (REG-05), `violationMarks` is declared/durable/validated (REG-07), the water-setback third
  breach escalates (REG-10), uninspected violations surface in alerts/deadlines (REG-13), and the
  remaining low-severity contract/accounting seams (REG-02/03/08/09/11/12/14) are addressed.
- **Economic result: source-derived, no full-year probe.** No fixed-seed dispatcher probe or
  365-day run was executed (operator authorization not provided). Source-derived, regulator
  standing has no NAV bucket and enters every priced buyer as a bounded ±1.25% factor; the
  clean-year credit makes the positive direction reachable, so a breach is recoverable rather
  than a permanent discount. Compliance fines dominate the money.

## Evidence classes used

- `source-verified` — every current finding and gate.
- `committed-artifact` — prior issue-registry/e2e IDs used only to preserve numbering.
- `runtime-probed` — targeted unit tests (see `findings-and-fixes.md#implementation-status`).
- `historical` — none used for current status.

## Findings snapshot

| ID | Severity | Status |
|---|---|---|
| REG-06 | High | **implemented** — clean-year credit recovers regulator standing |
| REG-01 | Medium | **implemented** — honest non-tool hint for open violations |
| REG-05 | Medium | **implemented** — zero-penalty obligations apply the hit |
| REG-07 | Medium | **implemented** — `violationMarks` declared, durable, validated |
| REG-10 | Medium | **implemented** — water-setback third breach escalates |
| REG-02 | Low | **implemented** — abstract-key choice documented |
| REG-03 | Low | **implemented** — MMP late path uses the violation writer |
| REG-08 | Low | **implemented** — standing-view `filings` counts named filings |
| REG-09 | Low | **implemented** — duplicate `file_report` returns `ALREADY_FILED` |
| REG-11 | Low | **implemented** — "Notify the regulator" persists a report + standing |
| REG-12 | Low | **implemented (verified in tree)** — `NOTICE_TO_COMPLY` producer + acknowledgment |
| REG-13 | Low | **implemented** — uninspected violations surface in alerts/deadlines |
| REG-14 | Low | **implemented** — unknown counterparty id returns `UNKNOWN_COUNTERPARTY` |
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
