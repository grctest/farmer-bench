# Audit index — The maintenance-shop farmer (agent-readiness v6)

Persona: a preventive-maintenance manager whose edge is uptime per dollar — order parts against lead times, schedule service before breakdowns, and run priced repair jobs through a throughput-limited shop. One full 365-day season through the public tool surface. Scope is shop discipline only (no machine trading, crew hiring, custom-work sales or grain marketing except where a maintenance decision directly changes them).

## Overall verdict

**Partially functional.**

- **Technical support:** partially functional. The shop seam is registered, wired to live Night passes, priced, bounded and observable, and most helpers have real callers. Four material source-verified defects block or distort the core loop: a provider-schema gap that hides the arguments needed to open shop jobs, a NAV-minting repair quote basis, a parts lead-time bypass on reorder, and a pivot-fire structure write that bypasses the canonical condition/resale writer. A fifth (shop-job auto-release before condition gain) weakens the downtime gate.
- **Economic viability:** **not verifiable** by this audit. No runtime dispatcher probe was run (operator constraint; no live model/provider), so no claim is made that a fixed-seed 365-day run reaches terminal state profitably for this persona. Source arithmetic does establish a money-mint path (see MSH-16) and shows that neither generic reference profitability nor seed 1 profitability establishes persona profitability. Committed artifacts are dated evidence only.

## Evidence policy and run context

- Evidence labels used in every document: **[S] source-verified** (derived from current source/design docs), **[A] committed-artifact** (dated file; not proof that today's source still behaves identically), **[R] runtime-probed** (none in this audit), **[H] historical** (prior-report/notes lead only).
- Source-first rule followed: findings were derived from `src/` and `lat.md/` before consulting prior results. No prior report file existed in this target folder at audit time; the "Still open" items in the prompt's post-remediation notes were treated as historical leads and re-derived from source.
- Run context recorded for all source-derived evidence: default seed `1` (`src/farmbench/cli/commands/run.ts:262`, `scripts/check-reference-year.ts:28`), ruleset `standard` (`scripts/reference-year.ts:59`), opening scenario `standard` (`src/farmbench/engine/state/opening-scenarios.ts:23` `CANONICAL_OPENING_ID`), horizon `365` days. `--seed 1` is an example, not a claim of persona profitability.
- No tests, full check chain, CI, or live model/provider were invoked. Fixed-seed public-dispatcher probe was **skipped** (no explicit operator authorization); runtime behavior was **not re-probed**. All stage findings are static file/symbol evidence.

## Documents

| File | Contents |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Stage 1 — `get_machinery_status`, `manage_shop action=due\|status`, `get_observation`. |
| [02-parts.md](02-parts.md) | Stage 2 — `manage_shop action=order`, catalog part IDs, lead times, stock caps, arrival gating, duplicate settlement. |
| [03-scheduling.md](03-scheduling.md) | Stage 3 — `schedule_maintenance` (evening), Night execution, cash failure, completion notices, shop-service interaction. |
| [04-repair-jobs.md](04-repair-jobs.md) | Stage 4 — `manage_shop action=open\|complete` vs `repair_machine vendor=dealer\|yard`. |
| [05-breakdown-avoidance.md](05-breakdown-avoidance.md) | Stage 5 — wear, hazard, seeded breakdowns, grounding, ready-tick return, no hidden auto-resume. |
| [06-value-effects.md](06-value-effects.md) | Stage 6 — full-condition basis, recomputed resale, quote consistency, NAV compounding. |
| [07-profit.md](07-profit.md) | Stage 7 — cash/NAV reconciliation, `standard` vs `realism_v1`, persona profitability (not verified). |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact file/symbol fixes, positive/negative regression scenarios, "Resolved since prior audit". |
| [verification.md](verification.md) | Method, gate-by-gate verification, evidence matrix, limitations, resolved/verification ledger. |

## Findings at a glance

| ID | Severity | One-line finding |
| --- | --- | --- |
| MSH-16 | Critical | `repair_machine` charges a condition-scaled full basis without the hours/age haircut that prices restored NAV; low-hour/low-condition repairs mint NAV. |
| MSH-13 | High | `manage_shop` provider schema omits `quantity`, `machineId`/`machine_id`, and `hours`; shop repair jobs and bay upgrades are not expressible from the provider surface. |
| MSH-17 | High | Reordering a part reuses the stale `arrivesDay`, so new quantity is treated as on-hand immediately — lead-time bypass / duplicate-order settlement defect. |
| MSH-18 | High | Pivot-fire structure damage writes `condition` directly instead of `applyStructureConditionWrite`, leaving resale/NAV write-down stale and sale quote divergent. |
| MSH-19 | Medium | `completeReadyRepairs` auto-clears `outOfService` for open shop jobs at `readyTick` before `completeRepairJob` applies the condition gain. |
| MSH-20 | Low | `bookCustomHireReplacement` and `customHireWindowQuoteView` have no live caller; advertised replacement-cover booking is not an implemented loop. |
| MSH-21 | Low | `shopAlerts` used by `get_observation` emits ready/overdue alerts without `enablingTool`, so text-only recovery is not disclosed on the observation surface. |

Counts: Critical 1, High 3, Medium 1, Low 2 (total 7).
