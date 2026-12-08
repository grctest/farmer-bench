# Identity-preserved / malting-barley contract grower audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon. Source-only audit; runtime **not re-probed** (no dispatcher probe authorized).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged) The specialty/IP surface is broad and state-gated: contract signing, document filing, seed refuge, planting provenance, isolation/sampling, identity gates and settlement are registered tools, and settlement prices from engine state rather than caller marks. But the audit could not source-verify a full live season chain, and one documented observation defect is only partially resolved.

Enhancement pass: confirmed 2 · corrected 0 · invalidated 0 · new 1 (NEW-01: `SPEC-DELIVERY-` scheduled items are never cleaned at settlement). Runtime not re-probed.

- Technical result: **Partially functional**.
- Economic result: **Not established** (no fixed-seed 365-day run).

## Findings summary

| Severity | Count (original -> enhanced) |
| --- | --- |
| Critical | 0 -> 0 |
| High | 0 -> 0 |
| Medium | 0 -> 0 |
| Low | 2 -> 3 |

See [findings-and-fixes.md](findings-and-fixes.md). The prompt's prior Medium F25-01 (specialty deadlines invisible) **no longer reproduces**: `namedDeadlines` now scans signed specialty contracts.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Contracting](stage-2-contracting.md)
3. [Seed](stage-3-seed.md)
4. [Production](stage-4-production.md)
5. [Harvest and identity](stage-5-harvest-identity.md)
6. [Settlement](stage-6-settlement.md)
7. [Profit](stage-7-profit.md)

## Evidence basis

Source read directly under `src/farmbench`; docs under `lat.md/` (non-test) plus README/CHANGELOG. No tests, check chain, provider or lat CLI were run.
