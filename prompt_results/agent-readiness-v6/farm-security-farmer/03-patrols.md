# Stage 3 — Patrols

**Stage verdict: Partially functional.** `run_security_patrol` charges 1,200c, writes a per-site stamp and a farm-wide "last patrol" stamp, and the deterrence authority applies a 0.9 factor for a fresh patrol. The site scope does not survive into settlement: the only Night caller asks for deterrence without a site, so a patrol at site A also protects site B.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| One registry entry, operations domain, `M/A/E`, both id aliases | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` (order 96.2); static schema includes `site`/`site_id`/`site_kind` | source-verified | pass |
| Paid labour/cash posting, site validation, non-destructive rejection | `src/farmbench/engine/farm-security.ts#runSecurityPatrol` + `#paySecurity` (1,200c to `repairs`) | source-verified | pass |
| Seven-day deterrence clock and observable decay | `#theftDeterrenceFactor` `patrolFresh` (0..7 days → ×0.9); `securityStatusView.patrolDaysRemaining` | source-verified | pass |
| Per-site stamps are persisted in addition to the farm-wide stamp | `#runSecurityPatrol` writes both `patrols[siteId]` and `lastPatrolYearIndex`/`lastPatrolDay` | source-verified | pass |
| Site scope governs the settled theft loss | `src/farmbench/engine/finance/transfers-night.ts#theftNight` calls `theftDeterrenceFactor(next)` with **no** `siteId` | source-verified | **fail — FS-4** |
| Repeat calls are priced each time and do not mint state | `#runSecurityPatrol` has no idempotency guard; each call posts another 1,200c and overwrites the stamp | source-verified | pass (priced, not free) |

## Complete trace

- **Public tool / action and exact schema.** `run_security_patrol`, domain `operations`, action `run_security_patrol`, phase `M/A/E`. Handler reads `siteId`/`site_id`; static provider schema includes `site`, `site_id`, `site_kind`, `action`, `verb`, `dry_run` and shared keys. **source-verified.**
- **Registration and availability predicate.** One entry at order 96.2 in `farmSecurityToolEntries`; spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` duplicate guard; no placeholder flag, no `available`/`prerequisite` predicate; `M/A/E` phases. **source-verified.**
- **Handler.** `tools/registry/farm-security.ts#invoke` (lines ~72–78) forwards `siteId` to the engine and returns `OK` with `{id, costCents:1200}` or the unchanged state plus a rejection code (`UNKNOWN_SITE`, `INSUFFICIENT_FUNDS`). Both codes are registered. **source-verified.**
- **Engine mutation.** `farm-security.ts#runSecurityPatrol` (lines ~278–320): validates site and cash, calls `#paySecurity` (debit `repairs`, credit `cash`, recompute `finance.cashCents`), and writes `lastPatrolYearIndex`, `lastPatrolDay` and `patrols[siteId] = {yearIndex, day}`. **source-verified.**
- **Scheduler / Night caller.** No scheduler work order; the patrol is an immediate paid tool action. The fresh-stamp read is consumed at Night by `theftNight` via `#theftDeterrenceFactor`, **source-verified.**
- **Persisted state and invariants.** `state.extendedSystems.security` optional seam; `assertSecurityState` checks the control/alarm caps and ids but does **not** bound or validate `patrols`/`lastPatrol*`. No invariant defect was found in the stamps themselves (they are written only by the handler). **source-verified.**
- **Observation / alert.** `securityStatusView` publishes `patrolDaysRemaining` from whichever stamp is selected; with a `siteId` it uses `patrols[siteId]`, otherwise the farm-wide stamp. **source-verified.**
- **Ledger / NAV settlement.** Each patrol posts one balanced `repairs`/`cash` entry; no once-key, so repeated calls are each charged — consistent with a paid recurring action. Cash and therefore NAV fall by 1,200c per call. **source-verified.**
- **Exact source symbols.** `src/farmbench/engine/farm-security.ts#runSecurityPatrol`, `#paySecurity`, `#theftDeterrenceFactor`, `#securityStatusView`; `src/farmbench/engine/finance/transfers-night.ts#theftNight`; `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`.

## Notes

- No fixed-seed dispatcher probe was run; the seven-day decay boundary is derived from the `sincePatrol >= 0 && sincePatrol <= 7` predicate, **source-verified**, not runtime-probed.
- The patrol-scope defect (FS-4) is written up in [findings-and-fixes.md](findings-and-fixes.md); it is a settlement caller defect, not a missing handler or missing stamp.
