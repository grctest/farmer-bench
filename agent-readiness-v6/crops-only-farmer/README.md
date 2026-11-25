# Strictly crops-only farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The standard crop loop is exposed and reaches real state through work orders, completion handlers, storage and direct sale, but a source-verified settlement crash on completed haul orders and caller-controlled drying economics break the advertised elevator/logistics path. No runtime success is claimed.

- **Technical support:** Partial. Planting, spraying, fertilising, harvesting, drying and `sell_spot` are wired; completed haul orders can trigger a `TypeError` when settlement fails, and drying price is caller-supplied.
- **Economic viability:** Not demonstrated. No crops-pure profitable 365-day reference exists; committed whole-farm artifacts show a seed-1 loss.

## Scope

`prompts/03-crops-only-farmer.md` §3 stages 1–7: orientation, acquisition, work orders, tending, harvest/storage, marketing and profit. Animals, bees, orchard, greenhouse and employee management are out of scope except as capacity inputs.

## Method and evidence labels

Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior audits were consulted only after current-source analysis, as leads. Labels: **source-verified**, **committed-artifact**, **historical**; nothing runtime-probed. No tests, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 1 | 2 | 0 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Acquisition | Partially functional | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3 Work orders | Partially functional | [stage-3-work-orders.md](stage-3-work-orders.md) |
| 4 Tending | Partially functional | [stage-4-tending.md](stage-4-tending.md) |
| 5 Harvest and storage | Partially functional | [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md) |
| 6 Marketing | Partially functional | [stage-6-marketing.md](stage-6-marketing.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. CRP-01 — settlement failure on a `complete` order calls `failWorkOrder`, throwing `invalid work order transition: complete -> failed`.
2. CRP-02 — `rateCentsPerBu` is a caller argument, permitting zero-cost drying.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
