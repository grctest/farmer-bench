# Farm-security farmer — agent readiness audit (v6)

**Persona:** loss-prevention officer. Edge is deterrence: controls, patrols, alarm response, lower theft losses.
**Assigned prompt:** `prompts/scenario-prompts/79-farm-security-farmer.md`

**Verdict: Partially functional.**
- Technical support: controls, patrols, alarms and theft settlement are registered and live. Alarm investigation changes nothing that deterrence reads, theft ignores site scope, and the control tech tree cannot plausibly pay back within 365 days at the published magnitudes.
- Economic result: **negative within one horizon** by source arithmetic for the full control set; persona profitability not established.

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `farmSecurityToolEntries` → `farm-security.ts` → Night `theftNight` (`transfers-night.ts`) in `createFinanceSystem` → ledger/NAV → `assertSecurityState`.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Installation | fully functional | [stage-2-installation.md](stage-2-installation.md) |
| 3 | Patrols | fully functional | [stage-3-patrols.md](stage-3-patrols.md) |
| 4 | Alarms | partially functional | [stage-4-alarms.md](stage-4-alarms.md) |
| 5 | Deterrence math | partially functional | [stage-5-deterrence-math.md](stage-5-deterrence-math.md) |
| 6 | Losses | fully functional | [stage-6-losses.md](stage-6-losses.md) |
| 7 | Profit and repeatability | not verifiable / negative (economic) | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| FS-1 | High | Alarm investigation has no effect on deterrence or theft loss; the `investigated` flag is never read by any loss path | `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm`, `src/farmbench/engine/finance/transfers-night.ts#theftNight` |
| FS-2 | High | The security tech tree cannot pay back within 365 days at current theft magnitudes and control costs (arithmetic below) | `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `#theftDeterrenceFactor` |
| FS-4 (prior F1) | Medium | `theftNight` calls `theftDeterrenceFactor(next)` without `siteId`, so a patrol at site A protects site B | `src/farmbench/engine/finance/transfers-night.ts` (line 211) |

Resolved: F4 - `raiseSecurityAlarm` prunes investigated records above `MAX_SECURITY_ALARMS` and ids use `nextSequenceAfter('ALARM', ...)`, so the 12-alarm cap frees. Not reproduced: prior F3 - the uncovered theft remainder posts to accounts payable and is counted in NAV obligations. See [verification.md](verification.md).
