# Thermal-index early-warning farmer — environmental readiness audit

Narrow-lens audit of FarmBench agentic readiness for an early-warning herd manager: an AI agent playing a full 365-day season through the public tool surface, computing THI and wind-chill from daily weather, watching danger thresholds before heat or cold losses land, and acting on warnings. Ration design, breeding programmes and marketing are out of scope except where a warning changes them.

Fixed-seed persona (`--seed 1`), public tools only, no live model provider.

## Verdict

**Pass with caveats.** The thermal indices are live and delivered: `heatStressIndex` and `coldStressIndex` are invoked at runtime (cold in the Night tick penalty, heat in breeding penalties and observation), the per-herd observation carries `thi`, `windChillC`, `heatDanger`, `coldDanger` and `thermalThreshold`, and cold danger really adds a wind-driven health/mortality penalty that shelter mitigates. The main gaps are that danger booleans are observation-only with no enabling tool, heat danger has two different definitions (`stressIsDangerous(...,'heat')` at THI 80 vs `heatStressDanger` at the humidity-derived threshold, and the former has no runtime caller), and only the cold index feeds the live thermal-loss path directly.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-heat-index.md](stage-2-heat-index.md)
- [stage-3-cold-index.md](stage-3-cold-index.md)
- [stage-4-danger-flags.md](stage-4-danger-flags.md)
- [stage-5-delivery.md](stage-5-delivery.md)
- [stage-6-response.md](stage-6-response.md)
- [stage-7-profit.md](stage-7-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 4 |

Enhancement pass: 3 confirmed · 2 corrected · 0 invalidated · 1 new. Verdict unchanged:
**Pass with caveats**. (M1 and L1 were corrected against current source; NEW-01 is a dead
duplicate threshold constant.)
