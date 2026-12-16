# 57 - The custom-hire farmer

Audit of the custom-hire lens: ancillary service margin, phase caps, late liability, standing hits and offer gates.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works: `record_ancillary_income` settles only against a posted offer (rate and units read from the offer, caller values ignored), requires completed machine-bound harvest evidence, enforces phase and season caps cumulatively, prices late liability into cash/losses, and docks the named client's standing. Medium issues: job costs and the wage-only hourly wage are caller-supplied rather than state-derived, so the margin is not an engine figure; and the dominance guard is notice-only until a cap is exhausted.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Offer gate | [stage-2-offer-gate.md](stage-2-offer-gate.md) | works |
| 3 Margin | [stage-3-margin.md](stage-3-margin.md) | works (caller costs) |
| 4 Phase caps | [stage-4-phase-caps.md](stage-4-phase-caps.md) | works |
| 5 Late liability | [stage-5-late-liability.md](stage-5-late-liability.md) | works |
| 6 Standing | [stage-6-standing.md](stage-6-standing.md) | works (guard notice-only) |
| 7 Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
