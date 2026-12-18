# Worker heat safety — agent-readiness audit (re-audit)

Lens: live temperature, fatigue, PPE and certifications reach real injury rates, incident
records and cash. Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The hazard maths is live: regime-aware heat multiplies the Night
injury roll, fatigue and PPE scale it, an injury removes the hand and a workers-comp claim posts
real cash. But the safety incident ledger is blind to heat/strain injuries (High), the exposure
readout still bypasses climate, the ergonomic certified discount is still 0.75 rather than 0.5,
and several declared certification gates are unreachable or unwired.

**Re-audit counts.** Of this folder's six previous findings: **0 resolved, 2 partially resolved
(F3, F5), 4 still present (F1, F2, F4, F6)**. **14 new findings** were added (1 High, 5 Medium,
8 Low). The prompt's three remediation claims (night heat source, status PPE factor, incident
under-booking) are independently verified as resolved in current `src/`; they do not map to this
folder's F1/F2/F5 numbering (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_safety_status` now publishes PPE, heat factor and strain; incident count is bin/fire-only. |
| 2 | Heat response | [02-heat-response.md](02-heat-response.md) | Night roll uses regime-aware weather; heat-dome uplift and the raw exposure readout do not. |
| 3 | Strain and mitigation | [03-strain-and-mitigation.md](03-strain-and-mitigation.md) | Ergonomic certified mitigation is 0.75 while the incident rate publishes 0.5. |
| 4 | Assignment gate | [04-assignment-gate.md](04-assignment-gate.md) | Certification/PPE gates bite; `equipment_operation` and `loader_operation` do not. |
| 5 | Outcome | [05-outcome.md](05-outcome.md) | Injury posts comp cash; no measured hot-week pair, and heat injuries bypass the safety ledger. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings with exact
file/symbol fixes.

## What was verified

- Prompt claims: `MAX_SPEND_AUTHORITY_CENTS` (`src/farmbench/engine/workforce.ts:68`) and
  `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`src/farmbench/engine/delegation.ts:41`) exist; the
  Night labour pass resolves weather through `weatherForStateRead`; `get_safety_status` publishes
  the PPE factor and heat factor; `recordSafetyIncident` books the full 5,000-cent cost with an
  accounts-payable split.
- Prompt caveat: `get_worker_exposure` still calls raw `dailyWeather`, and
  `ergonomicInjuryRate` still applies 0.75 for a certified worker.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (**none** — no tests, check chain or season simulation were run
in this re-audit); **historical** = CHANGELOG/lat.md past change.
