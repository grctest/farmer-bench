# Worker heat safety — agent-readiness audit

Lens: live temperature, fatigue, PPE and certifications reach real injury rates, incident
records and cash. Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Heat, strain, PPE and certification all move the Night injury roll and
incidents post real cash; but the exposure readout uses raw weather that can disagree with the
settled roll, and certified ergonomic mitigation is 0.75 vs. 0.5 elsewhere.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_safety_status` and `get_worker_exposure` expose certs, PPE, incidents. |
| 2 | Heat response | [02-heat-response.md](02-heat-response.md) | `heatInjuryFactor` = 1 + 8%/°C above 32. |
| 3 | Strain and mitigation | [03-strain-and-mitigation.md](03-strain-and-mitigation.md) | Ergonomic rate after 6 h; certified 0.75 vs. 0.5. |
| 4 | Assignment gate | [04-assignment-gate.md](04-assignment-gate.md) | `evaluateWorkSafety` blocks; `recordSafetyIncident` posts. |
| 5 | Outcome | [05-outcome.md](05-outcome.md) | Injury removes a hand; no paired heat lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
