# Biosecurity and reportable-disease farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** The single authoritative livestockSaleGate is now called across every sale outlet checked (processing, product, cull, auction, depth), so standstill/quarantine/withdrawal/certificate gates reject before inventory or cash mutation. Residual gaps are at the permit-time evasion fine, certificate identity surviving movement-cap eviction, and day-only evasion notice ids.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated. Reported separately; no fixed-seed season was executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/53-biosecurity-disease-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario: standard opening herd(s), livestock/disease/movement/reportable domains active, no active standstill; horizon: 365 days / four phases; disease ticks run per Night.

## Method and evidence labels

Source-first: every named symbol in prompt section 4 was read in current src/, then focused lat.md docs and README/CHANGELOG were cross-checked. Prior folder text used only as a lead. No dispatcher probe or test run (no operator authorization); runtime not re-probed.

Labels used: **source-verified** (current code read this session), **committed-artifact** (dated committed evidence such as CHANGELOG/lat.md state), **historical** (prior report, status not inherited), **runtime-probed** (none in this audit). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Prevention | Partially functional | [stage-2-prevention.md](stage-2-prevention.md) |
| 3 Arrival control | Partially functional | [stage-3-arrival-control.md](stage-3-arrival-control.md) |
| 4 Outbreak | Partially functional | [stage-4-outbreak.md](stage-4-outbreak.md) |
| 5 Standstill and sale gates | Fully functional | [stage-5-standstill-and-sale-gates.md](stage-5-standstill-and-sale-gates.md) |
| 6 Depopulation | Partially functional | [stage-6-depopulation.md](stage-6-depopulation.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. BF-02 — [Medium] Unreported HPAI evasion fine is deferred to a later sale
2. BF-03 — [Medium] Movement cap eviction can drop certificate history
3. BF-04 — [Low] Evasion and contact-spread notices use day-only ids

## Now-fixed since the prior v6 audit (source-verified)

- BF-01 (sale-gate parity)

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
