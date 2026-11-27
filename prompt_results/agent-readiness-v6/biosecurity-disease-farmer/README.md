# Biosecurity and reportable-disease farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The containment loop is substantially live: disease tick, reportable standstill, calibrated depopulation/indemnity, evasion fines and multiple sale gates are implemented and wired. Coverage across every sale outlet is uneven (some outlets use distinct gates or none), and no runtime season was executed.

- **Technical support:** Partial-to-strong. Disease/SEIR ticks, standstill orders, movement certificates, evasion fines and gate-aware sale handlers have live callers; outlet parity is not uniform and some helpers are advisory.
- **Economic viability:** Not demonstrated. Indemnity (50% of removed value), blocked sales, treatment and mortality effects are modeled, but no fixed-seed profitability band was probed. Technical support and economic viability are reported separately.

## Scope

`prompts/scenario-prompts/53-biosecurity-disease-farmer.md` §3 stages 1–7: orientation, prevention, arrival control, outbreak, standstill and sale gates, depopulation, profit. Fixed seed `--seed 1 (proposed, not executed)`, `standard` ruleset, standard config livestock present, no active disease, 365-day season horizon.

## Method and evidence labels

- Worked source-first: the prompt was read in full and current `src/` was read before findings were formed. Design intent was then cross-checked against the focused non-test `lat.md/*.md` docs and root `README.md`/`CHANGELOG.md`. A prior v6 folder README was viewed only for output format and as a lead; current status was re-derived from source and is not inherited from it.
- Evidence labels: **source-verified** (current code read), **committed-artifact** (dated committed evidence), **historical** (prior report), **runtime-probed** (none — no probe was run).
- No operator authorization was given for a public-dispatcher probe; no live model provider, `bun test`, check chain, CLI dispatch, script, or runtime probe was executed. No source, test, catalog, config, or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 1 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Prevention | Partially functional | [stage-2-prevention.md](stage-2-prevention.md) |
| 3 Arrival control | Partially functional | [stage-3-arrival-control.md](stage-3-arrival-control.md) |
| 4 Outbreak | Partially functional | [stage-4-outbreak.md](stage-4-outbreak.md) |
| 5 Standstill and sale gates | Partially functional | [stage-5-standstill-and-sale-gates.md](stage-5-standstill-and-sale-gates.md) |
| 6 Depopulation | Partially functional | [stage-6-depopulation.md](stage-6-depopulation.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. BF-01 — Outlets processing inventory rather than live herd may bypass the standstill gate
2. BF-02 — Unreported HPAI evasion permits the move at permit time and relies on a later sale gate for the fine
3. BF-03 — Movement cap eviction can drop certificate history needed for traceability
4. BF-04 — Evasion and contact-spread notices use day-only ids

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
