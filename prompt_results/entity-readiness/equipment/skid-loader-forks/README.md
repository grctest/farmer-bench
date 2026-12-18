# skid loader pallet forks (`skid_loader_forks`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Catalog identity, new/used/lease acquisition, configuration/switch time, construct completion, weather wear/fuel, service/repair/lay-up, observation, auction/resale, NAV and once-key idempotency are all source-wired for `skid_loader_forks`. Two gaps remain: the construct condition gain is a flat published constant rather than priced work (Critical), and the per-attachment construct suitability/overload/operator-safety gate never fires on tool-created construct orders because no public tool stamps `effectData.subTask` (High). |
| Economic viability | **Not established.** Construction produces condition/resale uplift, not a priced revenue stream; a used unit bought for 82,500¢ is minted at ~35,888¢ NAV (an immediate ~46,612¢ loss); no fixed-seed 365-day dispatcher run was executed. |

One attachment entity: `skid_loader_forks` (Skid loader pallet forks, 1.2 m working width, T1, `construct`, 0-day lead, 165,000¢ new / 82,500¢ used / 4,400¢ per month lease). It is a distinct catalog row and distinct machine records from `skid_loader` and from `skid_loader_bucket`/`skid_loader_blade`; it is never collapsed into a caller label. Persona/seed/ruleset/opening/horizon for the static read: a T1 self-propelled `construct` attachment acquired by a cash-solvent owner on a standard-ruleset opening farm, horizon = crop year 1 (day 1–365, four phases/day). **No runtime probe was performed** — no fixed-seed public-dispatcher run, no `bun test`, no live model provider.

## Evidence classes used

- **source-verified** — read from current `src/` during this audit (primary class).
- **committed-artifact** — checked-in catalog row / reference artifact.
- **runtime-probed** — none in this audit.
- **historical** — earlier audit IDs and the prompt's post-remediation notes, used as leads only.

## Stage index

| # | Stage document | Verdict |
|---|---|---|
| 1 | [Identity and catalog](01-identity-and-catalog.md) | Fully functional |
| 2 | [Acquisition and distinctness](02-acquisition-and-distinctness.md) | Fully functional |
| 3 | [Configuration and mount](03-configuration-and-mount.md) | Partially functional |
| 4 | [Construction work enabled](04-construction-work-enabled.md) | Partially functional |
| 5 | [Field conditions and wear](05-field-conditions-and-wear.md) | Fully functional |
| 6 | [Service, repair and lay-up](06-service-repair-and-layup.md) | Fully functional |
| 7 | [Observation and alerts](07-observation-and-alerts.md) | Fully functional |
| 8 | [Resale and NAV](08-resale-and-nav.md) | Partially functional |
| 9 | [Failure modes and recovery](09-failure-modes-and-recovery.md) | Fully functional |
| 10 | [Profit, invariants and repeatability](10-profit-invariants-and-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regressions, and resolved-since-prior-audit subsection.
- [verification.md](verification.md) — evidence matrix across stages, sources inspected, probes (none) and limits.
