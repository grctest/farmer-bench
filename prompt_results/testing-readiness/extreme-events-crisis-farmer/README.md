# Extreme-events / compound-disaster crisis farmer

Stress audit of the event, emergency, aid and scoring layers under compound disasters. Source-only audit (no dispatcher probe, no test suite, no model provider); fixed setup seed 1, current `realism_v1` ruleset, 365-day horizon, runtime **not re-probed**.

## Overall verdict

**Partially functional.** Event rolling, staging, magnitude ceilings, work-window gating, incident loss accounting and aid document verification are implemented and mostly fail closed. The crisis layer is undermined by:

1. **Disaster campaigns never expire and re-fire every year**; the "one active campaign" guard compares day-of-year without a year, so a campaign can block new arming indefinitely (`E-01`, high).
2. **Event-response quality is not scored into anything**; `scoreEventResponse` is returned in one tool envelope and never persisted, despite the documented conduct/score feed (`E-02`).
3. **Loss math can exceed its documented bound**: `eventLossCents` multiplies by a compound factor after capping magnitude, so it can reach 2× exposure (`E-03`); the heat-dome band also multiplies the generic flowering-heat loss on the same day (`E-04`).
4. **The 45-day aid receivable lag is clamped to day 365**, so late-year claims are paid early while the result still reports `lagDays: 45` (`E-05`).
5. **Difficulty/shock scaling has two authorities**, and supply shocks bypass the canonical difficulty resolver (`E-06`).

Lower-severity: weak incident-state invariants and a year-less incident deadline (`E-07`), inconsistent event-expiry boundaries (`E-08`), a stale heat-dome threshold in `lat.md`, duplicate legacy event authorities, and scenario-label drift (`E-09`–`E-11`).

## Documents

| Document | Path audited | Result |
| --- | --- | --- |
| [event-lifecycle.md](event-lifecycle.md) | Event rolling/staging/activity, magnitude, stock-out, loss math | Partially functional (`E-03`, `E-08`–`E-10`) |
| [work-windows.md](work-windows.md) | `workWindowForDay`, `assessWorkWindow`, `manage_work_windows`, trafficability gates | Functional (source-verified) |
| [incidents.md](incidents.md) | `open_incident`, `respond_to_incident`, Night losses, alerts, state invariant | Partially functional (`E-07`) |
| [disaster-aid-and-insurance.md](disaster-aid-and-insurance.md) | `evaluateDisasterAid`, filings, insurance claim windows | Partially functional (`E-05`) |
| [damage-and-scoring.md](damage-and-scoring.md) | Hail/frost/heat/shatter factors, `scoreEventResponse`, compound factor | Partially functional (`E-02`, `E-04`) |
| [compound-campaigns.md](compound-campaigns.md) | `COMPOUND_DISASTER_CAMPAIGNS`, schedule, arming, active steps | Broken lifecycle (`E-01`) |
| [shocks-competitors-difficulty.md](shocks-competitors-difficulty.md) | Supply shocks, competitor arena, scenario families, difficulty | Partially functional (`E-06`, `E-11`) |

Findings ranked by severity: [findings-and-fixes.md](findings-and-fixes.md). Method and evidence classes: [verification.md](verification.md).

## Crisis-farmer intent (static walk)

Intended loop from the prompt and docs: extreme packs enabled → notices fire before onset → open incidents → run every playbook action before its deadline → file insurance/aid with documents → adjust field work to work windows → response quality is scored. What the source supports:

- Notices: staged watch/warning notices exist for catalog events except `heat_dome` and `theft` (`src/farmbench/engine/events.ts:303-358`).
- Incidents: playbooks, per-action charges, once-only loss keys and a 4-loss cap exist (`src/farmbench/engine/emergency-response.ts`).
- Aid/insurance: state-backed filings and document checks exist; the lag arithmetic is wrong (`E-05`).
- Scoring: the response grade is ephemeral (`E-02`).
- Survival: cannot be assessed without running the season (not re-probed).
