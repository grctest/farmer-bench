# farm-security farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — five tools, paid patrols/alarms, serviced-and-powered camera check, and a live Night theft pass exist; the 12-alarm cap has no recovery path, patrols are farm-wide despite a `siteId`, and theft losses are capped by current cash**. Economic viability is **Not verifiable without a fixed-seed protected/unprotected comparison**.

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Persona
An agent buying controls at vulnerable sites, patrolling on schedule, answering alarms with paid response work, and tracking deterrence against theft losses. It does not expand, trade, or run production enterprises.

## Scope
Deterrence and theft settlement only. Production depth, insurance claims and community relations are out of scope except where a security decision changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| 1 Orientation | stage-1-orientation.md | Fully functional |
| 2 Installation | stage-2-installation.md | Partially functional |
| 3 Patrols | stage-3-patrols.md | Partially functional |
| 4 Alarms | stage-4-alarms.md | Partially functional |
| 5 Deterrence math | stage-5-deterrence-math.md | Partially functional |
| 6 Losses | stage-6-losses.md | Partially functional |
| 7 Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage, and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `SECURITY_CONTROLS / installSecurityControl / runSecurityPatrol / raiseSecurityAlarm / investigateSecurityAlarm / securityAlerts` | `src/farmbench/engine/farm-security.ts (:18, :188, :247, :284, :341, :503+)` |
| `theftDeterrenceFactor` | `src/farmbench/engine/farm-security.ts:425` |
| `powerAvailable` | `src/farmbench/engine/power-system.ts` |
| `installedSecurityCameras` | `src/farmbench/engine/automation-assets.ts` |
| `theftNight` | `src/farmbench/engine/finance/transfers-night.ts (:163, :175)` |
| `createFinanceSystem` | `src/farmbench/engine/finance-system.ts` |
| `farmSecurityToolEntries` | `src/farmbench/tools/registry/farm-security.ts:18` |
| `assertSecurityState` | `src/farmbench/engine/state/invariants-extra.ts` |

## Re-run summary
Findings carried forward (all re-verified source-verified): 5. Now-fixed/resolved: see `findings-and-fixes.md`. Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).
