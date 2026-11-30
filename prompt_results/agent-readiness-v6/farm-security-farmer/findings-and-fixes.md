# Findings and fixes — farm-security-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### F1

**Severity:** Medium · **Stage:** OPEN (partially mitigated, source-verified)

**Finding (source-verified; re-confirmed against current source).** Per-site patrol stamps now exist (`engine/farm-security.ts:269-297`, `patrols: Record<siteId, stamp>`) and `theftDeterrenceFactor(state, siteId?)` can credit only the implicated site (`:463-511`). However the only Night loss caller, `theftNight`, calls `theftDeterrenceFactor(next)` with no siteId (`engine/finance/transfers-night.ts:173`), so the fallback still applies the most-recent-patrol 0.9 factor farm-wide. A patrol at site A still protects site B in the settlement path.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Have `theftNight` derive the theft site from the event (`event.siteId` or equivalent) and pass it to `theftDeterrenceFactor(next, siteId)`; fail closed when the event has no site.

**Positive regression (proposed).** Patrol site A; site B's theft loss receives no patrol discount.

**Negative regression (proposed).** Patrol site A and confirm site B still gets the 0.9 factor — current behavior.

### F3

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Theft loss is capped by current cash (`Math.min(next.finance.cashCents, rawLossCents)` at `engine/finance/transfers-night.ts:175`) and the event is consumed once; `lossCents<=0` skips posting entirely (`:176-197`). A zero-cash farm pays nothing and no receivable/payable is created. (The separate CRP fine at `:326-351` now books an `accounts_payable`, but theft does not.)

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Post the uncovered theft portion to `receivables`/`obligations` with a single ledger entry so `scoreFarmRun` liabilities include it; keep the immediate cash debit capped.

**Positive regression (proposed).** Theft with cash=0 creates a payable and a later cash sweep collects it.

**Negative regression (proposed).** Theft with cash=0 posts nothing and no liability appears.

### F2

**Severity:** Low · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Powered controls (`lighting`, `alarm`) can still be installed during a grid outage: `installSecurityControl` (`engine/farm-security.ts:188-250`) has no `powerAvailable` check; power is consulted only at deterrence (`:484`) and status (`:450`).

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Either reject install with `POWER_UNAVAILABLE` + `enablingTool:'get_power_status'` when `profile.powerRequired && !powerAvailable(state)`, or document install-as-prepositioning in `tools/registry/farm-security.ts`.

**Positive regression (proposed).** Outage install returns a specific code and no cash debit.

**Negative regression (proposed).** Install during outage succeeds; deterrence skips the control until power returns.

### F5

**Severity:** Low · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Uninvestigated-alarm alerts still carry no `enablingTool` (`engine/farm-security.ts:563-581` returns only `id/kind/message/severity`), although the failed-perimeter alert embeds `use repair_infrastructure_asset` in its message (`:583-589`). The agent must infer `investigate_security_alarm`.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Add an `enablingTool` field to `securityAlerts` and set `enablingTool:'investigate_security_alarm'` on alarm alerts (mirroring the notice→tool map in `engine/observe-alerts.ts`).

**Positive regression (proposed).** A high-severity alarm alert names the response tool.

**Negative regression (proposed).** Alert lists only `Uninvestigated alarm at <site>` with no enabling tool.

Severity tally (open): Medium 2, Low 2.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- **F4 (High) — RESOLVED.** The 12-alarm cap now frees: `raiseSecurityAlarm` prunes investigated records above `MAX_SECURITY_ALARMS` and ids use `nextSequenceAfter('ALARM', alarms, security.alarmSequence)` (`engine/farm-security.ts:312-360`). The prior 'cap never frees / no further alarm can be raised' claim no longer reproduces. **Evidence: source-verified** against `b170effb`; runtime not re-pro

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/events.ts#activeHazardCount`, `src/farmbench/engine/events.ts#compoundLossFactor`.
Changed files: `src/farmbench/engine/farm-security.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/farm-security.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — farm-security farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding (current source) | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|
| F1 | Medium | OPEN (partially mitigated, source-verified) | Per-site patrol stamps now exist (`engine/farm-security.ts:269-297`, `patrols: Record<siteId, stamp>`) and `theftDeterrenceFactor(state, siteId?)` can credit only the implicated site (`:463-511`). However the only Night loss caller, `theftNight`, calls `theftDeterrenceFactor(next)` with no siteId (`engine/finance/transfers-night.ts:173`), so the fallback still applies the most-recent-patrol 0.9 factor farm-wide. A patrol at site A still protects site B in the settlement path. | Have `theftNight` derive the theft site from the event (`event.siteId` or equivalent) and pass it to `theftDeterrenceFactor(next, siteId)`; fail closed when the event has no site. | Patrol site A; site B's theft loss receives no patrol discount. | Patrol site A and confirm site B still gets the 0.9 factor — current behavior. |
| F3 | Medium | OPEN (source-verified) | Theft loss is capped by current cash (`Math.min(next.finance.cashCents, rawLossCents)` at `engine/finance/transfers-night.ts:175`) and the event is consumed once; `lossCents<=0` skips posting entirely (`:176-197`). A zero-cash farm pays nothing and no receivable/payable is created. (The separate CRP fine at `:326-351` now books an `accounts_payable`, but theft does not.) | Post the uncovered theft portion to `receivables`/`obligations` with a single ledger entry so `scoreFarmRun` liabilities include it; keep the immediate cash debit capped. | Theft with cash=0 creates a payable and a later cash sweep collects it. | Theft with cash=0 posts nothing and no liability appears. |
| F2 | Low | OPEN (source-verified) | Powered controls (`lighting`, `alarm`) can still be installed during a grid outage: `installSecurityControl` (`engine/farm-security.ts:188-250`) has no `powerAvailable` check; power is consulted only at deterrence (`:484`) and status (`:450`). | Either reject install with `POWER_UNAVAILABLE` + `enablingTool:'get_power_status'` when `profile.powerRequired && !powerAvailable(state)`, or document install-as-prepositioning in `tools/registry/farm-security.ts`. | Outage install returns a specific code and no cash debit. | Install during outage succeeds; deterrence skips the control until power returns. |
| F5 | Low | OPEN (source-verified) | Uninvestigated-alarm alerts still carry no `enablingTool` (`engine/farm-security.ts:563-581` returns only `id/kind/message/severity`), although the failed-perimeter alert embeds `use repair_infrastructure_asset` in its message (`:583-589`). The agent must infer `investigate_security_alarm`. | Add an `enablingTool` field to `securityAlerts` and set `enablingTool:'investigate_security_alarm'` on alarm alerts (mirroring the notice→tool map in `engine/observe-alerts.ts`). | A high-severity alarm alert names the response tool. | Alert lists only `Uninvestigated alarm at <site>` with no enabling tool. |

## Now-fixed / resolved since the 2026-11-28 snapshot
- **F4 (High) — RESOLVED.** The 12-alarm cap now frees: `raiseSecurityAlarm` prunes investigated records above `MAX_SECURITY_ALARMS` and ids use `nextSequenceAfter('ALARM', alarms, security.alarmSequence)` (`engine/farm-security.ts:312-360`). The prior 'cap never frees / no further alarm can be raised' claim no longer reproduces. **Evidence: source-verified** against `b170effb`; runtime not re-probed.

## Re-verification note
Every carried finding was re-checked by direct `src/` reads on 2026-11-29 at `b170effb`. Row line numbers and symbol owners were refreshed against current source. Findings that no longer reproduce are removed from the open set and listed under Now-fixed; partial mitigations are called out in the Status column. No runtime probe was authorized, so no dispatcher success, 365-day terminal state, or persona profitability is claimed. Committed artifacts (`b22a8a34` reports) are dated leads only.
