# Stage 2: Installation — farm-security farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — site/cash/cap/id guards are live; power is checked only at deterrence/status, not at install.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Real site validation | `isValidSecuritySite` guard `farm-security.ts:196-198` (`UNKNOWN_SITE`) | source-verified | pass |
| Cash cost + ledger | `paySecurity` `:215-220`; `INSUFFICIENT_FUNDS` `:203-205` | source-verified | pass |
| Control cap 12 / unique ids | `MAX_SECURITY_CONTROLS:57`, check `:199-202`, `uniqueNoticeId` `:206` | source-verified | pass |
| Condition persists | `conditionPct:100` `:213`; 365-day persistence in profile `:28,35,42,49`; expiry check `theftDeterrenceFactor:435-441` | source-verified | pass |
| Power at install | no `powerAvailable` call in `installSecurityControl` `:188-243`; deterrence skips unpowered `:443`, status marks `powered:false` `:414` | source-verified | partial (F2) |
| Rejected install non-destructive | returns original state on all guards | source-verified | pass |

## Complete trace
- **Tool**: `install_security_control` (operations, M/A/E), `controlId` validated by `isSecurityControlId` registry `:32-34`.
- **Engine mutation**: appends control record; no work order required (direct cash posting).
- **Night**: no install-time Night pass; persistence consumed in `theftDeterrenceFactor`.
- **Observation**: `securityStatusView` exposes `powered` and `daysRemaining`.
