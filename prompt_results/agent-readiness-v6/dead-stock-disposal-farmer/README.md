# Dead-stock and disposal farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Both public disposal paths are registered, reachable, priced and seeded, and both now record a `dispose` care duty that clears the compounding clock — the prior "only the care task clears the clock" gap is **resolved**. A new `disposal` observation slice (deadline hours, days since death, enabling tool) is live — the prior "no deadline readout" gap is **resolved**. What remains: disposal vocabularies still differ (`renderer|compost` vs `render|compost|bury`), Night compounding is `realism_v1`-gated with no in-tool disclosure, and waste inspection has no agent-facing trigger/preview. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — both disposal paths execute and clear the clock; compounding disclosure and inspection preview are not agent-visible.
- **Economic viability:** Not verifiable — a `47-deadstock-versus-cull-farmer` committed lens delta exists, but it is dated evidence, not proof of current runtime or of this persona's prompt-vs-late discipline.

## Scope and run parameters

Persona: mortality manager disposing every death by the severity-scaled 24–72 h deadline, choosing cost/risk method, keeping inspectors satisfied. Out of scope: mortality prevention, treatment, predator control, marketing, household/succession. Test `standard` and `realism_v1` separately (compounding is ruleset-gated). Horizon 365 days. Probe seed would be `--seed 1`. **No probe run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt, non-test `lat.md/` implementation-map docs, `README.md`/`CHANGELOG.md` and current `src/` registry, dispatcher, husbandry, predation, waste, automation, observe, ledger and invariants symbols were read directly. Prior findings were historical leads. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Deadlines | Partially functional | [stage-2-deadlines.md](stage-2-deadlines.md) |
| 3 Method choice | Partially functional | [stage-3-method-choice.md](stage-3-method-choice.md) |
| 4 Compounding | Partially functional | [stage-4-compounding.md](stage-4-compounding.md) |
| 5 Pathogen risk | Fully functional | [stage-5-pathogen-risk.md](stage-5-pathogen-risk.md) |
| 6 Inspection | Partially functional | [stage-6-inspection.md](stage-6-inspection.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **DS-01 (Low, downgraded):** two disposal vocabularies (`renderer|compost` vs `render|compost|bury`); both now clear the clock via a shared `dispose` care task (source-verified).
- **DS-03 (Medium):** `advanceDisposalCompounding` no-ops unless `realism_v1` or hidden `enableDisposalCompounding`; no in-tool disclosure (source-verified).
- **DS-04 (Medium):** `wasteInspectionOutcome` has a live caller only in the automation Night pass; no agent-facing preview (source-verified).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
