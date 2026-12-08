# Heavy-rain crusting farmer — agentic readiness audit

Lens: *heavy rain after planting crusts the soil, cuts emergence, and forces a replant decision*, played through the public tool surface over one 365-day season. Scope is the crust/replant tech tree only, per `prompts/environmental-prompts/01-heavy-rain-crusting-farmer.md`.

Grounding docs: [[crops#Planting timing and weather losses]], [[weather#Daily weather]], [[spatial-realism#Field zones]], [[land-water#Drainage]], [[tool-domains]], [[tool-catalog]].

## Verdict

**Partially ready -> Partially ready (unchanged).** The crust mechanic is live and consequential to stand/yield, and the replant path (advice tool, alerts, incident playbook, planting `replant` flag) is reachable. But the persona's committed counterfactual lens does not exercise crusting at all, and the paired rain-crusting lens patches a rain field the crust path never reads. Profit attribution for this persona therefore does not measure the crust edge.

## Enhancement pass

Re-verified against current source: 5 confirmed, 1 corrected (F-6 is a latent
alias with no callers), 1 invalidated (F-5: the crust-reduced emerged population
does not feed the yield population factor), 2 new (NEW-01: crust-driven
population changes never reach yield settlement; NEW-02: a feasibility-blind
replant flag overrides the feasible answer). Verdict unchanged: F-1 and F-2 still
block a crust-attributable profit lens.

## Findings by severity

| Severity | Count |
|---|---|
| High | 2 |
| Medium | 3 |
| Low | 2 |

See [findings-and-fixes.md](findings-and-fixes.md) for file/symbol-level detail.

## Stage documents

1. [01-orientation.md](01-orientation.md) — `get_field_status`, `get_climate`, rainfall and trafficability before planting.
2. [02-planting-window.md](02-planting-window.md) — soil-temperature gate, seedbed, planting work orders.
3. [03-heavy-rain-crusting.md](03-heavy-rain-crusting.md) — does a heavy-rain day actually cut emerged stand.
4. [04-population-assessment.md](04-population-assessment.md) — emerged vs target, replant trigger surfacing.
5. [05-replant-execution.md](05-replant-execution.md) — replant work order, second seed/labour cost, fresh stand.
6. [06-stand-recovery-yield.md](06-stand-recovery-yield.md) — final population into yield, crust penalty at harvest.
7. [07-profit.md](07-profit.md) — does a fixed-seed year reward crust avoidance/replanting.

Verification: [verification.md](verification.md).
