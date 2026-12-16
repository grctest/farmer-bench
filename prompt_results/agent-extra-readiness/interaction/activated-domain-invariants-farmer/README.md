# Activated-domain invariants - agent-readiness audit

Lens: invariants, opportunities and night automations stay correct when the
real optional domains activate.
Persona: an AI agent on a fixed-seed (`--seed 1`) season activates livestock,
apiary/bees, machinery, storage, manure and aquaculture through their concrete
tools, then checks per domain for a validator, a visible opportunity and a
night effect.

**Verdict: READY-WITH-GAPS.** Every real optional domain has a validator on the
hub and a night pass, and most have profit levers. The gaps are manure's missing
opportunity lever, partial automation-rule coverage (no rule kinds for apiary,
aquaculture, manure or machinery), and capability rows that omit `bees`/`farm`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Domains + capabilities published; opportunities capped at 8. |
| 2 | Domain activation | [02-domain-activation.md](02-domain-activation.md) | Each domain grows from a real tool write. |
| 3 | Invariant coverage | [03-invariant-coverage.md](03-invariant-coverage.md) | Hub delegates per domain; optional seams return early. |
| 4 | Opportunity coverage | [04-opportunity-coverage.md](04-opportunity-coverage.md) | Relevance switch covers every lever id. |
| 5 | Automation coverage | [05-automation-coverage.md](05-automation-coverage.md) | Six rule kinds, asset-bound. |
| 6 | Per-domain seam matrix | [06-per-domain-seam-matrix.md](06-per-domain-seam-matrix.md) | Table below. |
| 7 | Invisible-domain check | [07-invisible-domain-check.md](07-invisible-domain-check.md) | Manure has no lever; no domain is fully invisible. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No per-domain coverage artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
