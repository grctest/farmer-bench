# Night-asset-effects farmer — agent-readiness audit

Lens: powered, serviced automation assets apply their night effect and wear once per night.
Persona: an AI agent buying automation, keeping power and service current, and then cutting
power on a fixed-seed run through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Power and service really gate the Night effect, wear is charged at
most once per asset per night, and servicing restores condition for a priced ledger entry. But
notice-only assets (security camera, generator transfer switch) still wear when their advisory
note counts as "work", and wear is charged on the first rule that reaches an asset even when no
wear was needed.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Asset condition, power and service state are readable. |
| 2 | Asset profiles | [02-asset-profiles.md](02-asset-profiles.md) | Profiles govern effect class and labour/repair cost. |
| 3 | Power gate | [03-power-gate.md](03-power-gate.md) | `powerAvailable` gates every rule-bound asset. |
| 4 | Service gate | [04-service-gate.md](04-service-gate.md) | Servicing restores to 100 and posts the cost once. |
| 5 | Use | [05-use.md](05-use.md) | `useAutomationAsset` wears one point per call. |
| 6 | Night effect | [06-night-effect.md](06-night-effect.md) | One effect per asset per night via `wornAssets`. |
| 7 | Negative probe | [07-negative-probe.md](07-negative-probe.md) | No power → no effect; wear still single. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Executions persisted in `lastAutomationNight`. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
