# Capacity-binding farmer

Audit lens: every field order binds real slots or queues without spending seed early.

Fixed evidence setup (audit brief): seed 42, ruleset `realism_v1`, opening scenario "standard
diversified farm", horizon 365 days. No dispatcher probe was run (not authorized); runtime is
**not re-probed** and findings are source-verified.

## Overall verdict

**Fully functional** for the lens. Slot capacity is derived from live payroll/fleet state,
enforced at activation (bind or queue), and planting seed is consumed only once an order is
bound; queued orders keep their seed until the scheduler promotes them. Only low-severity
cleanups were found.

## Technical vs economic result

- Technical: capacity derivation, per-phase limits, activation gate, queue path and
  single seed settlement are all wired with live callers.
- Economic: not assessed (out of lens).

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Resource derivation | [stage-2-resource-derivation.md](stage-2-resource-derivation.md) | Functional |
| 3 Phase capacity | [stage-3-phase-capacity.md](stage-3-phase-capacity.md) | Functional |
| 4 Order creation | [stage-4-order-creation.md](stage-4-order-creation.md) | Functional |
| 5 Activation gate | [stage-5-activation-gate.md](stage-5-activation-gate.md) | Functional |
| 6 Queue path | [stage-6-queue-path.md](stage-6-queue-path.md) | Functional |
| 7 Bound path | [stage-7-bound-path.md](stage-7-bound-path.md) | Functional |
| 8 Evidence and settlement | [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Functional (source-verified) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification:
[verification.md](verification.md).

## Finding summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 4 |

## Enhancement pass

Original verdict -> enhanced verdict: **Fully functional -> Fully functional**. Every finding
and stage claim was re-derived from current source; no dispatcher probe is authorized, so
runtime remains **not re-probed**. Counts: **3 confirmed / 0 corrected / 0 invalidated / 1 new**
(NEW-01, Low: an empty machine fleet still reports one machine slot). The original three Low
findings stand; the summary table now counts four Low findings.
