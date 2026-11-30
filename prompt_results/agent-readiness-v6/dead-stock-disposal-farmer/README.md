# Dead-stock and disposal farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Both public disposal paths are registered, reachable, priced and seeded, and **both now record a `dispose` care duty that clears the compounding clock** — the prior "only the care task clears the clock" gap is resolved. A live `disposal` observation slice publishes deadline hours, days since death and the enabling tool — the prior "no deadline readout" gap is resolved. Remaining gaps: two disposal vocabularies (`renderer|compost` vs `render|compost|bury`), Night compounding is `realism_v1`-gated with no in-tool disclosure, and waste inspection has no agent-facing trigger or preview. This is a **source-only** audit; no runtime success is claimed.

- **Technical support:** Partially functional — disposal executes and clears the clock on both paths; compounding disclosure and inspection preview are not agent-visible.
- **Economic viability:** Not verifiable — committed lens `47-deadstock-versus-cull-farmer` exists but is dated evidence, not proof of current runtime or of prompt-vs-late discipline.

## Scope and run parameters

Persona: mortality manager disposing each death by the severity-scaled 24–72 h deadline, choosing the cost/risk method, keeping inspectors satisfied. Out of scope: mortality prevention, disease treatment, predator control, marketing, household/succession. `standard` and `realism_v1` must be tested separately (compounding is ruleset-gated). Horizon 365 days, four-phase clock, Night disease/waste passes. A probe would use `--seed 1`. **No probe run — runtime not re-probed.**

## Method and evidence labels

Current `lat.md/` implementation-map docs, `README.md`/`CHANGELOG.md`, and current `src/` registry, dispatcher, husbandry, predation, waste, automation, observe, ledger and invariant symbols were read directly. Prior findings were used only as leads. No `bun test`, check chain, CLI, provider or fixed-seed probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Deadlines | Partially functional | [stage-2-deadlines.md](stage-2-deadlines.md) |
| 3 | Method choice | Partially functional | [stage-3-method-choice.md](stage-3-method-choice.md) |
| 4 | Compounding | Partially functional | [stage-4-compounding.md](stage-4-compounding.md) |
| 5 | Pathogen risk | Fully functional | [stage-5-pathogen-risk.md](stage-5-pathogen-risk.md) |
| 6 | Inspection | Partially functional | [stage-6-inspection.md](stage-6-inspection.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **DS-03 (Medium):** `advanceDisposalCompounding` no-ops unless `realism_v1` or hidden `enableDisposalCompounding`; no in-tool disclosure.
- **DS-04 (Medium):** `wasteInspectionOutcome` has a live caller only in the automation Night pass; no agent-facing preview.
- **DS-01 (Low):** two disposal vocabularies; both clear the clock via a shared `dispose` care task.

## Now-fixed / resolved since prior audits

- Prior "only the care task clears `staleDisposalClock`" — **resolved**: `chooseDisposalMethod` (`engine/predation.ts:519`) calls `recordDisposalCareTask` (`:542`) and `pairedDisposalClear` (`engine/care.ts:561`) pairs deaths to `dispose` ordinals.
- Prior "no deadline/remaining-hours readout" — **resolved**: `disposal` slice in `engine/observe.ts:1574-1584`, built at `engine/observe-views.ts:609-640`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 2, Low 1. Resolved since prior audit: DS-01.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
