# Audit pack — 26-traceability-chain-audit-farmer

Re-run of the 26 sales/valuation audit prompt against the **current** `src/` and non-test `lat.md` tree. This pack fully replaces the prior stale content.

## Lens

Lot lineage and custody records should reduce sale risk and rejection.

Design docs consulted for intent: `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`, plus root `README.md`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict

**MOSTLY WORKS** — Lineage is a real sale gate and residue coupling is live. The per-lot observation gap is now fixed; what remains are a synthetic NAV-credit counterfactual, a stale prompt citation, and a stale lat.md producer claim.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Findings summary

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-01 | Medium | OPEN | Published counterfactual injects a synthetic traceability credit | 8 |
| F-02 | Medium | OPEN (prompt citation) | Prompt cites a stale path for `residueTestOutcome` | 5 |
| F-03 | Low | FIXED SINCE PRIOR AUDIT | Per-lot traceability not surfaced in sales observation | 1 |
| F-04 | Low | OPEN (documentation) | lat.md claims the traceability credit has no producer (stale doc) | 8 |
| F-05 | Info (works) | WORKS | Lineage gates and report readers verified | 2,3,4,5,6,7 |

Full severity-ranked detail, exact file/symbol fixes and removed/resolved items: [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

- [Orientation](stage-01-orientation.md)
- [Record creation](stage-02-record-creation.md)
- [Completeness](stage-03-completeness.md)
- [Audit report](stage-04-audit-report.md)
- [Residue coupling](stage-05-residue-coupling.md)
- [Rejection and risk](stage-06-rejection-and-risk.md)
- [Remediation](stage-07-remediation.md)
- [Settlement and evidence](stage-08-settlement-and-evidence.md)

## Re-run scope notes

- Persona out of scope: farm home life, post-death succession, and all domains outside the stated lens.
- No source, test, config, `lat.md`, prompt, golden or reference artifact was modified by this audit; only this pack's documents were rewritten.
