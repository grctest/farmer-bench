# Stage 7: Profit and repeatability — farm-security farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially repeatable** (patrols/installs repeat, alarms after cap do not); economic viability **Not verifiable**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Repeat install/patrol | unique ids and caps `farm-security.ts:200,206,258`; same-day patrol pays again | source-verified | pass |
| Alarm cycle breaks at cap | F4 | source-verified | fail |
| Cost treatment | `paySecurity` posts labor/cash; NAV via `scoreFarmRun`; capital controls are cash expenses, not NAV assets (no asset write verified) | source-verified | partial |
| Fixed-seed protected vs unprotected seasons | no probe performed | not re-probed | cannot claim |

## Complete trace
- **Persistence**: controls persist 365 days then expire from deterrence; patrol recency decays; alarm records persist indefinitely.
- **Economics**: avoided loss requires a run; control costs 45k–260k, patrol/investigation priced in constants — no profitability claim.
