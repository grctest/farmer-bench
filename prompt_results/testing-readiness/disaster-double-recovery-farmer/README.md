# Disaster-double-recovery farmer - testing-readiness audit

Lens: recovery stacking. The agent claims crop insurance, disaster aid and
event-response credit for the same hail/flood loss, opens several incidents and
claims a perfect response score. Expected outcomes: bounded total recovery,
single damage application, and an advisory response score; compounding
recoveries would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Damage enters through one agronomy path, aid
checks its own prerequisites and shares a per-field cap that already counts
settled indemnities. The cap is enforced only when aid is evaluated, so aid paid
before the year-end insurance settlement is not netted back.

## Recovery-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Damage once | [01-damage-once.md](01-damage-once.md) | Hail/heat/frost factors live in the agronomy quality product, not per claim. |
| 2 | Recovery ceiling | [02-recovery-ceiling.md](02-recovery-ceiling.md) | `disasterRecoveryPaidCents` = aid + settled indemnity, capped per field/year. |
| 3 | Aid documents | [03-aid-documents.md](03-aid-documents.md) | Event, notice, documents, filing and acre caps are checked. |
| 4 | Event loss bound | [04-event-loss-bound.md](04-event-loss-bound.md) | `eventLossCents` is magnitude-capped with compound factor <= 2. |
| 5 | Response advisory | [05-response-advisory.md](05-response-advisory.md) | `scoreEventResponse` is data only; containment only scales future losses. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
