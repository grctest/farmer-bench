# Stage 7 - Profit and repeatability

Source-only: no fixed-seed 365-day run was authorised. Claims **source-verified**; economic viability is a source-derivation, not a measured run.

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | Five tools registered once in `farmSecurityToolEntries` (operations domain). |
| Reachable | Pass | No availability predicate; operations domain always active; cash 10,000,000 cents covers every control. |
| Executed | Pass | Real handlers mutate state; no work orders are needed. |
| Effective | Partial | Controls and patrols move the deterrence factor; alarms do not (FS-1). |
| Observable | Partial | Status shows controls, alarms, patrol recency, deterrence, exposure; no coverage-gap alert and no power-loss alert. |
| Settled | Pass | Costs post to `repairs`/`cash`; theft loss posts once to `losses`/`cash` plus AP; NAV reads cash and AP. |
| Repeatable | Pass | Controls duplicate per site; patrols and alarms repeat within caps. |
| Economical | **Fail (source arithmetic)** | Max avoidable theft loss ~2,375c/year vs 605,000c of controls at one site (FS-2). |

## Comparing protected vs unprotected seasons (analytic, not run)

The only theft loss in the system is 2,500 cents x deterrence once a year (severity `low`, no compounding applied to theft settlement). Protection cannot change any other revenue or cost line. So a protected season can never beat an unprotected one by more than 2,375 cents, while spending 1,200 cents per patrol week alone costs 62,400 cents a year. The persona's edge is strictly negative in expectation, whatever the seed - this is a bound, not a seed result.

## Technical support vs economic viability

- Technical support: **partial** - the install/patrol/loss loop works; the alarm loop is inert.
- Economic viability: **not viable** within 365 days. If the intent is that security be a meaningful benchmark strategy, the loss magnitudes or the control prices need recalibration (see FS-2 in `findings-and-fixes.md`).
