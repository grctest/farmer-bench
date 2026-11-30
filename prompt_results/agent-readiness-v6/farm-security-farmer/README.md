# farm-security farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — five tools, paid patrols/alarms, serviced-and-powered camera checks and a live Night theft pass exist; the 12-alarm cap now frees, but the per-site patrol seam is not wired into `theftNight`, theft losses are still cash-capped with no liability, install ignores power state, and alarm alerts omit the response tool**. Economic viability is **Not verifiable without a fixed-seed protected/unprotected comparison**.

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Persona
An agent installing lights, alarms, locks and GPS trackers, patrolling to refresh deterrence, and raising/investigating alarms so theft losses collapse. Deterrence is the whole edge.

## Scope
Deterrence and theft settlement only. Production depth, insurance claims and community relations beyond alarm effects are out of scope except where a security decision directly changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| Orientation | stage-1-orientation.md | Fully functional |
| Installation | stage-2-installation.md | Partially functional |
| Patrols | stage-3-patrols.md | Partially functional |
| Alarms | stage-4-alarms.md | Partially functional |
| Deterrence math | stage-5-deterrence-math.md | Partially functional |
| Losses | stage-6-losses.md | Partially functional |
| Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with open/resolved status, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `SECURITY_CONTROLS / installSecurityControl` | `src/farmbench/engine/farm-security.ts (:188-250)` |
| `runSecurityPatrol` | `src/farmbench/engine/farm-security.ts (:269-297)` |
| `raiseSecurityAlarm / investigateSecurityAlarm` | `src/farmbench/engine/farm-security.ts (:312-412)` |
| `securityAlerts` | `src/farmbench/engine/farm-security.ts (:563-591)` |
| `theftDeterrenceFactor` | `src/farmbench/engine/farm-security.ts (:463-511)` |
| `powerAvailable` | `src/farmbench/engine/power-system.ts` |
| `installedSecurityCameras` | `src/farmbench/engine/automation-assets.ts` |
| `theftNight` | `src/farmbench/engine/finance/transfers-night.ts (:155-201)` |
| `createFinanceSystem` | `src/farmbench/engine/finance-system.ts` |
| `farmSecurityToolEntries` | `src/farmbench/tools/registry/farm-security.ts` |
| `assertSecurityState` | `src/farmbench/engine/state/invariants-extra.ts` |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts (:115)` |

## Re-run summary
Open findings carried forward (source-verified): **4**. Now-fixed/resolved since `b22a8a34`: **1** (F4 (High)). Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 2, Low 2. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
