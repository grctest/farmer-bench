# Stage 7 — Profit and repeatability

**Stage verdict: Not functional (economic).** Technical cycles repeat safely (guards fail closed, ids do not recycle, caps free, state persists), but the persona cannot pay back the security tree within one season at published costs and theft magnitudes. The result is **source-derived arithmetic**, not a runtime measurement; no fixed-seed dispatcher run was performed.

## Evidence matrix

| Claim | Source symbol / arithmetic | Evidence class | Result |
|---|---|---|---|
| Loss path repeats once per year with once-only keys | `theftNight` once keys `settlement:theft:<event>:<year>` and `uncoveredObligationOnceKey`; `raiseSecurityAlarm` prunes at cap with `nextSequenceAfter` | source-verified | pass |
| Guard paths fail safely and non-destructively | `installSecurityControl`, `runSecurityPatrol`, `investigateSecurityAlarm` return original state with registered codes on rejection | source-verified | pass |
| State survives tick/year boundary | Optional `extendedSystems.security` seam persisted; `assertSecurityState` runs on validated ticks and persisted reads; `nextSequenceAfter` uses persisted high-water `alarmSequence` | source-verified | pass |
| One theft event per season, low severity, 2,500c base | `events.json#theft` severity `low`; `createEventSystem` unconditional-once gate; `theftNight` severity table | source-verified | pass |
| Maximum loss avoidable in a season | `2,500 × (1 − 0.05) = 2,375c` at the 0.05 floor; with camera + all controls + fresh patrol `≈ 2,500 × (1 − 0.089) ≈ 2,278c` | source-verified arithmetic | pass |
| Cheapest durable control | `SECURITY_CONTROLS.lock.costCents = 45,000c`; lighting 180,000c, alarm 260,000c, gps 120,000c | source-verified | pass |
| Full tree cost | Controls 605,000c + camera 400,000c capital + 30,000c/yr maintenance + patrols (1,200c each) + investigations (800c each) | source-verified | pass |
| Payback within 365 days | Best case saves ≤ ~2,278c against ≥ 45,000c for the cheapest single control (≥ ~19.8 seasons), and ~2,278c against ~1,005,000c for the full tree (≥ ~441 seasons) | source-verified arithmetic | **fail — FS-2** |
| Protected vs unprotected fixed-seed season margin | No runtime probe performed; no committed paired protected/unprotected artifact exists in the repository | historical / not probed | **not verifiable at runtime** |
| Committed reference-year profitability | `docs/reference/scripted-year-baseline.json` records all three seeds unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents) | committed-artifact (seeds 1/2/3) | context only — generic reference path, not this persona |

## Complete trace

- **Public tool / action and exact schema.** The repeatable cycle uses `install_security_control`, `run_security_patrol`, `raise_security_alarm`, `investigate_security_alarm`, `get_security_status`; schemas and aliases are recorded in stages 1–4 and confirmed by a static `exportToolSchemas()` read. **source-verified.**
- **Registration and availability predicate.** All five tools registered once, operations domain, mutations `M/A/E`, status `*`; no hidden prerequisites. **source-verified.**
- **Handler.** Handlers are deterministic wrappers around the engine functions; rejections are non-destructive. **source-verified.**
- **Engine mutation.** Repeated patrols and investigations each post their price; repeated patrol stamps overwrite deterministically; alarm ids advance through `nextSequenceAfter`; control installs reject duplicates per site and kind. **source-verified.**
- **Scheduler / Night caller.** `theftNight` inside `createFinanceSystem` is the only settlement consumer of deterrence; it runs once per Night for the one annual theft event. **source-verified.**
- **Persisted state and invariants.** `state.extendedSystems.security` is optional and canonical; `assertSecurityState` validates caps, ids, control id, condition and day; `assertStateInvariants` runs at Night close and on snapshot reads. **source-verified.**
- **Observation / alert.** `securityStatusView` and `securityAlerts` disclose the state the agent needs to repeat the cycle. No realized-loss history is published, so post-season attribution must be reconstructed from the ledger. **source-verified.**
- **Ledger / NAV settlement.** Controls, patrols and investigations debit `repairs` and credit `cash`; theft debits `losses` and credits `cash` (or `accounts_payable` for the uncovered remainder). `scoring.ts#scoreFarmRun` reads cash and obligations through `computeNav`; `stewardshipSignals`/`environmentalQualityBreakdown` carry no security bucket, so deterrence earns no scored credit beyond avoided cash loss. **source-verified.**
- **Exact source symbols.** `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `#PATROL_COST_CENTS`, `#INVESTIGATION_COST_CENTS`, `#installSecurityControl`, `#runSecurityPatrol`, `#raiseSecurityAlarm`, `#investigateSecurityAlarm`; `src/farmbench/engine/automation-profiles.ts#security_camera`; `src/farmbench/engine/finance/transfers-night.ts#theftNight`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`; `docs/reference/scripted-year-baseline.json` (committed-artifact).

## What a runtime verification would need (not performed)

A fixed-seed paired run (protected vs unprotected) over 365 days through `createRun` → dispatcher → `invokeTool` → `endPhase`, reading opening/terminal NAV from `scoreFarmRun`, with the protected arm installing controls, patrolling on a seven-day cadence and answering every alarm. Per operator instruction this was **not** run. The economic finding does not depend on it: even a *single* maximum-severity theft (25,000c) at the 0.05 floor saves at most 23,750c, still below the cheapest control's 45,000c — and the catalog theft event is `low`, not `high`.
