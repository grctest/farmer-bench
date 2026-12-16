# Deadstock versus cull — agent-readiness audit

Lens: deadstock has only disposal deadlines, and saleable culls are the only real sale path. Persona:
an AI agent running one fixed-seed 365-day season through the public tool surface (no live model
provider).

**Verdict: READY-WITH-GAPS.** Deadstock is clocked, priced and rejected from sale explicitly, while
live culls sell through the engine cull path. Gaps: the disposal action is a care task scattered
across tools, and the deadline clock pairs deaths to disposals by ordinal only.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Deadstock and cull candidates surfaced separately. |
| 2 | Deadstock clock | [02-deadstock-clock.md](02-deadstock-clock.md) | 24-72 h by severity, real Night charge. |
| 3 | Compliance gate | [03-compliance-gate.md](03-compliance-gate.md) | Late disposal posts cash, standing, outbreak. |
| 4 | Disposal path | [04-disposal-path.md](04-disposal-path.md) | Disposal is a care task, settles costs. |
| 5 | Cull path | [05-cull-path.md](05-cull-path.md) | `sellLivestock` sells only live culls. |
| 6 | Sale call | [06-sale-call.md](06-sale-call.md) | Engine quote; caller price ignored. |
| 7 | Negative test | [07-negative-test.md](07-negative-test.md) | Deadstock refused explicitly, no cash. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Both paths move real value. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
