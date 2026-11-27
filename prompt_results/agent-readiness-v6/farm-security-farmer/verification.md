# Verification — farm-security farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Overall verdict
- Technical support: **Partially functional** (orientation and deterrence math pass; installation, patrols, losses partial; alarm stage fails after cap).
- Economic viability: **Not verifiable** — no fixed-seed protected/unprotected comparison.

## Gate summary
| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | five tools at `tools/registry/farm-security.ts:18-120`, single spread `registry.ts:175`, correct phases/domain/aliases |
| Reachable | pass | operations domain; site validated against live state `farm-security.ts:196`; cash/cap guards |
| Executed | pass | handlers → engine → ledger; Night theft `transfers-night.ts:155` called `finance-system.ts:133` |
| Effective | partial | deterrence product live; patrol site-scope gap (F1); alarm cap dead-end (F4) |
| Observable/recoverable | partial | status/alerts live; alarm enabling tool absent (F5) |
| Settled/durable | partial | ledger once; loss cash cap without receivable (F3); 365-day control expiry |
| Repeatable/economical | not verifiable | patrol/install repeat; alarm cycle fails after cap |

## Symbol-location audit
All prompt-cited symbols resolved: `SECURITY_CONTROLS:22`, `installSecurityControl:188`, `runSecurityPatrol:247`, `raiseSecurityAlarm:284`, `investigateSecurityAlarm:341`, `securityAlerts:504`, `theftDeterrenceFactor:425` (`engine/farm-security.ts`); `installedSecurityCameras` `automation-assets.ts:277`, `powerAvailable` `power-system.ts` (live callers in `farm-security.ts:414,443` and `automation-assets.ts:282`); `theftNight` `finance/transfers-night.ts:155` with caller `finance-system.ts:133`; `createFinanceSystem` `finance-system.ts:89`; `farmSecurityToolEntries` `tools/registry/farm-security.ts:18`; `assertSecurityState` `state/invariants-extra.ts:1559` called `state/invariants.ts:132`. No stale-path findings.

## Probe limitations
No runtime/test/provider probe; seed/ruleset/opening/horizon not re-probed (365-day horizon is design context). Line numbers from 2026-11-27 reads; parallel edits may shift them.
