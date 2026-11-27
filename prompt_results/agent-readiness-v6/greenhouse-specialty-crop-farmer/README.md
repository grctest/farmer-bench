# Greenhouse / specialty-crop farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Protected structures, climate, transplants, postharvest lines and specialty/direct channels are exposed with live handlers and Night callers. Two source-verified postharvest defects can corrupt lot value/units and crash a later tick, so the full high-value loop is not trustworthy. No runtime success is claimed.

- **Technical support:** Partial. Capital, climate, transplants and processing reach persisted state, but postharvest quantity math and unbounded processing-day records break invariants.
- **Economic viability:** Not demonstrated. No protected-pure profitable reference exists; committed whole-farm artifacts show a seed-1 loss.

## Scope

`prompts/07-greenhouse-specialty-crop-farmer.md` §3 stages 1–6: orientation, capital/setup, transplants, planting/tending, harvest/postharvest and sale/profit for a protected high-value enterprise; livestock, bees, broad-acre grain and factories excluded except as inputs.

## Method and evidence labels

Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior audits consulted only after current-source analysis, as leads. Labels: **source-verified**, **committed-artifact**, **historical**; nothing runtime-probed. No tests, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 2 | 1 | 0 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Capital and setup | Partially functional | [stage-2-capital-and-setup.md](stage-2-capital-and-setup.md) |
| 3 Transplants | Partially functional | [stage-3-transplants.md](stage-3-transplants.md) |
| 4 Planting and tending | Partially functional | [stage-4-planting-and-tending.md](stage-4-planting-and-tending.md) |
| 5 Harvest and postharvest | Partially functional | [stage-5-harvest-and-postharvest.md](stage-5-harvest-and-postharvest.md) |
| 6 Sale and profit | Not verifiable | [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) |

## Top open issues

1. GH-01 — postharvest consumes native `lb`/`cwt`/`t`/`bu` quantities as kilograms and labels graded lots with the source unit.
2. GH-02 — postharvest never prunes `processedKg` day keys; the invariant allows at most three.
3. GH-03 — no protected-pure profitable reference.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
