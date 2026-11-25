# Biosecurity and reportable-disease farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Natural outbreaks, movement standstills, unified sale gates and engine-owned depopulation indemnity are live and pass current source, and standstill/quarantine state is now observable. Gaps remain in the evasion penalty (no deterministic fine) and standstill duration (caller-trusted), and no clean-herd profitability band is published. No runtime success is claimed; this is a source-only snapshot.

- **Technical support:** Partial. `manage_livestock` biosecurity followups, `husbandry_task vaccinate`, the sale gate and depopulation handlers have live callers, but containment can be evaded cheaply and a caller can shorten a reportable standstill.
- **Economic viability:** Not demonstrated. The committed reference leaves seed 1 unprofitable and no containment band exists.

## Scope

`prompts/53-biosecurity-disease-farmer.md` §3 stages 1–7: orientation, prevention, arrival control, outbreak, standstill/sale gates, depopulation, profit. Fixed seed (`--seed 1`), `standard` ruleset, opening herd state, 365-day horizon.

## Method and evidence labels

- Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior `agent-readiness-v3/v4` folders were consulted only after current-source analysis and as leads.
- Evidence labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled runtime-probed.
- No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No source, test, catalog, config or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 2 | 1 | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Prevention | Partially functional | [stage-2-prevention.md](stage-2-prevention.md) |
| 3 Arrival control | Partially functional | [stage-3-arrival-control.md](stage-3-arrival-control.md) |
| 4 Outbreak | Partially functional | [stage-4-outbreak.md](stage-4-outbreak.md) |
| 5 Standstill and sale gates | Fully functional | [stage-5-standstill-and-sale-gates.md](stage-5-standstill-and-sale-gates.md) |
| 6 Depopulation | Fully functional | [stage-6-depopulation.md](stage-6-depopulation.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. BS-01 — unreported movement under a standstill posts a lottery violation, not a deterministic fine.
2. BS-02 — `orderStandstill` accepts a caller-supplied duration with no calibrated floor.
3. BS-03 — `manage_livestock` does not advertise a `vaccinate` action.
4. BS-04 — no containment profitability band; seed 1 unprofitable.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
