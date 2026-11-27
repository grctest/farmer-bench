# Dead-stock and disposal farmer — agent readiness v6 (source-first re-audit)

## Overall verdict: Partially functional

Both disposal vocabularies are live: `husbandry_task task=dispose` (`renderer|compost`) records a care-ledger disposal and prices a flat lateness fine, while `manage_predation action=dispose` (`render|compost|bury`) prices method-specific cost and pathogen/predation multipliers. `realism_v1` additionally runs a Night compounding pass with a geometric fine cap, neighbour complaints and an `disposal.avian` outbreak draw. Gaps: the two vocabularies do not share a clock or method table, the compounding gate is ruleset-opt-in rather than a documented always-on mechanic, and inspection sampling is reached only through the automation system. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — both paths execute and the `realism_v1` Night pass has a live caller; method/clock parity and observation of deadlines are incomplete.
- **Economic viability:** Not verifiable — no authorized fixed-seed prompt-vs-late-vs-neglected counterfactual; committed reference seeds 1–3 are unprofitable (committed-artifact).

## Scope and run parameters

Persona: mortality manager disposing every death by its severity-scaled 24–72 h deadline, choosing the best cost/risk method and keeping inspectors satisfied. Out of scope: mortality prevention, disease treatment, predator control, marketing, household/succession. Default `standard` ruleset (flat 15,000-cent late fine); `realism_v1` independently tested as the compounding ruleset. Horizon 365 days. Any authorized probe would use `--seed 1`; **no probe was run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` registries, disposal engine, predation, waste, finance-night, sale-gate, observe and invariant code were traced. Prior audits were historical leads only. No `bun test`, check chain, CLI, provider or probe was run. Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Deadlines | Partially functional | [stage-2-deadlines.md](stage-2-deadlines.md) |
| 3 Method choice | Partially functional | [stage-3-method-choice.md](stage-3-method-choice.md) |
| 4 Compounding | Fully functional | [stage-4-compounding.md](stage-4-compounding.md) |
| 5 Pathogen risk | Partially functional | [stage-5-pathogen-risk.md](stage-5-pathogen-risk.md) |
| 6 Inspection | Partially functional | [stage-6-inspection.md](stage-6-inspection.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **DS-01 (High):** `husbandry_task` disposal (`renderer|compost`) and `manage_predation` disposal (`render|compost|bury`) use different method vocabularies and different completion records; only the care-ledger task clears the clock that `disposalClock`/`staleDisposalClock` read.
- **DS-02 (High):** late-deadline and compounding state are not published as a deadline/alert in observation, so an agent cannot see how much time remains before a fine.
- **DS-03 (Medium):** Night compounding is gated on `rulesetId === 'realism_v1'` (or an explicit seam flag); `standard` keeps only the flat fine.
- **DS-04 (Medium):** waste inspection sampling has a live caller only via `automation.ts`.
- **DS-05 (Low):** no persona-specific disposal-discipline profitability counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
