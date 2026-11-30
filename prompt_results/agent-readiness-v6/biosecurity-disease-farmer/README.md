# Biosecurity and reportable-disease farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** livestockSaleGate is called at every sale outlet, rejecting before inventory/head/cash mutation. Purchase certificate and evasion marker now survive movement-cap eviction. Residual gaps: permit-time evasion fine and day-only evasion notice ids.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated; no fixed-seed season executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/53-biosecurity-disease-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario/state: standard opening herd(s), livestock/disease/movement/reportable domains active, no standstill; horizon: 365 days / four phases. Night disease passes run owner-only; livestockSaleGate is the single authority for every sale outlet.

## Method and evidence labels

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 1 | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Prevention | Partially functional | [stage-2-prevention.md](stage-2-prevention.md) |
| 3 Arrival control | Partially functional | [stage-3-arrival-control.md](stage-3-arrival-control.md) |
| 4 Outbreak | Partially functional | [stage-4-outbreak.md](stage-4-outbreak.md) |
| 5 Standstill and sale gates | Fully functional | [stage-5-standstill-and-sale-gates.md](stage-5-standstill-and-sale-gates.md) |
| 6 Depopulation | Partially functional | [stage-6-depopulation.md](stage-6-depopulation.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. BF-02 — [Medium] Unreported HPAI evasion fine is deferred to a later sale
2. BF-04 — [Low] Evasion and contact-spread notices use day-only ids

## Now-fixed since the prior v6 audit (source-verified)

- BF-01 (High) — sale-gate parity across every outlet
- BF-03 (Medium) — certificate identity survives movement-cap eviction

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 1, Low 1 open finding(s). Resolved: BF-01 — livestockSaleGate parity (High); BF-03 — purchase certificate retained after ring eviction. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
