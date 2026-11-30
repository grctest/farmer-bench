# Agent readiness v6 re-run — the spray-ticket writer farmer (prompt 85)

Audit control (re-run 2026-11-29): seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`); opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No fixed-seed public-dispatcher probe and no live model provider were run (no operator authorization); runtime behavior is **not runtime-probed**. Material claims are **source-verified** (current `src/farmbench`), **committed-artifact** (CHANGELOG/reference) or **historical** (prior report). Source arithmetic can prove a defect; it cannot prove runtime success.

## Overall verdict

- **Technical support: Partially functional.** Precision ticket fields, completeness grading, drift pricing and stop-breach settlement are live and reach current source, but completeness is never a booking gate (blank/vague tickets run identically) and stop cutoffs are priced at completion rather than pausing execution. The strict-ticket persona advantage exists only as a **committed-artifact** proxy lens, not a live tool gate.
- **Economic viability: Not verifiable from source.** No persona-pure fixed-seed A/B was run. `docs/reference/scripted-year-baseline.json` reports the whole-farm scripted driver unprofitable on seeds 1–3 (**committed-artifact**), which does not establish or refute this persona.

## Scope

Prompt 85 stages 1–7; ticket instruction quality, drift terms and stop discipline only. Pest strategy, label legality and sprayer cleaning are out of scope except where a ticket decision changes them.

## Severity counts — Critical 0, High 2, Medium 2, Low 0

## Stage documents

| Stage | Verdict | Document | Top issue |
|---|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) | Stop status observable but priced at completion. |
| 2 Ticket writing | Partially functional | [stage-2-ticket-writing.md](stage-2-ticket-writing.md) | Blank/vague tickets book and run untouched. |
| 3 Instruction quality | Partially functional | [stage-3-instruction-quality.md](stage-3-instruction-quality.md) | Wording graded but advisory; completeness drives price. |
| 4 Drift terms | Partially functional | [stage-4-drift-terms.md](stage-4-drift-terms.md) | Stated buffer can differ from state-derived buffer. |
| 5 Stop breaches | Not functional for proactive stop | [stage-5-stop-breaches.md](stage-5-stop-breaches.md) | Breach discovered at completion; new compliance violation path strengthens consequence only. |
| 6 Execution | Partially functional | [stage-6-execution.md](stage-6-execution.md) | Scheduler carries `stopRule` as effect data, no mid-pass re-evaluation. |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) | No persona-pure fixed-seed A/B. |

## Top open issues

1. **T-01 (High):** blank and vague tickets receive the same booking path as complete tickets.
2. **T-02 (High):** stop-breach consequences are priced after execution, not before/pause.
3. **T-03 (Medium):** instruction wording is graded but is not the settlement authority.
4. **T-04 (Medium):** buffer/setup values are caller-supplied and only partially bounded.

## Now-fixed / resolved items

None of the four v6 findings are resolved against current source. Partial strengthening (not a fix): `recordSprayStopBreachViolations` (`engine/compliance.ts:785`, live at `:251`) now records one deduplicated spray-stop violation per field/day into the inspection lottery. The `v6-spray-ticket-strict-mode-farmer` lane (`runner/lifecycle-drivers-environmental.ts:1639-1648`) is a `proxyLens`, not a live booking gate (**committed-artifact**).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 2, Medium 2. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
