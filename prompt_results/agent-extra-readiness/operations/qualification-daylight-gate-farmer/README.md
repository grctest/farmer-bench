# Qualification-daylight-gate farmer — agent-readiness audit

Lens: only qualified, non-fatigued operators within daylight bind orders. Persona: an AI agent
assigning and swapping operators and pushing daylight edges on a fixed-seed run through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Skill/authority/fatigue gating is enforced both at booking and in
the live dispatch loop, and daylight gates queued binding through the phase field-hour budget.
The resume decision is fed a hard-coded `operatorAvailable: true`, and the owner's fatigue is the
only non-worker fatigue limit checked at binding.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Qualification and capacity views exist per worker. |
| 2 | Qualification gate | [02-qualification-gate.md](02-qualification-gate.md) | Skill, specialty, certs, shift caps. |
| 3 | Fatigue gate | [03-fatigue-gate.md](03-fatigue-gate.md) | 90 cutoff pauses/refuses; owner only at binding. |
| 4 | Daylight gate | [04-daylight-gate.md](04-daylight-gate.md) | `fieldHours` gates bind and progress. |
| 5 | Queue selection | [05-queue-selection.md](05-queue-selection.md) | Starvation-aware selection, skipped orders retried later. |
| 6 | System wiring | [06-system-wiring.md](06-system-wiring.md) | Gates live in the scheduler tick and activation. |
| 7 | Negative probe | [07-negative-probe.md](07-negative-probe.md) | Unqualified/fatigued operator stays queued. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Enforced in state; resume context hard-coded. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
