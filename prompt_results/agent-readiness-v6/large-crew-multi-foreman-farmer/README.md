# The large-crew farmer with multiple foremen — agent-readiness v6 audit

Audit of `prompts/scenario-prompts/05-large-crew-multi-foreman-farmer.md`, re-derived from the current
source tree on 2026-12-28. Every claim is labelled with its evidence class:

- **source-verified** — read/derived from the current `src/` tree in this pass.
- **committed-artifact** — committed report, baseline or test artifact; not re-executed.
- **runtime-probed** — a fixed-seed dispatcher run was executed. **None in this pass.**
- **historical** — an earlier audit's lead, used only to locate code.

## Persona setup (recorded for any follow-up probe)

| Field | Value |
|---|---|
| Fixed seed | `crew-foreman-v6` (chosen; the hire-market draw is keyed on `context.seed`, which the dispatcher sets to `session.run.seed`) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, default difficulty `standard`) |
| Opening scenario | canonical `createRun` opening (10,000,000c cash, owner-only, no `labour` seam) |
| Horizon | 365 days / 1,460 ticks, 4 phases/day (`morning`,`afternoon`,`evening`,`night`) |
| Runtime probe | **not run** — source-only (no operator authorization for a live dispatcher probe) |

## Overall verdict

**Partially functional** (source-verified).

- **Technical support: partially functional.** Every stage tool is registered once, provider-visible and
  reachable after the first hire, and the handler → engine → Night → observation → ledger/scoring chain is
  present and traceable. Two **High** gaps break advertised behaviour (a refused critical ticket is not
  held — it fails closed at the next Night and can no longer be re-instructed; labour-filing enforcement
  only engages once the optional `labourCompliance` seam exists), plus several Medium/Low defects.
- **Economic result: not verifiable source-only.** No fixed-seed 365-day crew run was executed, so the
  open CRE-01 question ("do added hands pay for their wages?") is *not* resolved here. Source arithmetic
  shows hands do add real schedulable hours (`phaseCapacity.crewHours`), but that is capacity, not margin.

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| CRE6-01 | High | `refuse_task` does not hold: an overdue `refused` critical task is rewritten to `failed` at the next Night and `reinstruct_task` then refuses it (`TASK_NOT_REINSTRUCTABLE`) |
| CRE6-02 | High | Labour filing enforcement is gated on the optional `labourCompliance` seam; an untouched crew pays only a flat 2-day follow-up (3,000/4,000/4,000c) instead of the capped penalty (up to 144,000c/yr), and a later late filing can exceed the published cap |
| CRE6-03 | Medium | `delegate_work_order` (and the `assign_task` manager path) never checks `supervisorAvailable(managerId)`, so an exhausted/injured/on-leave foreman can still delegate |
| CRE6-04 | Medium | `delegate_work_order` advertises `activate_work_order` for any non-queued order, including `paused_*` orders whose real recovery is `resume_work_order` |
| CRE6-05 | Low | `set_worker_schedule` defaults `timeOffDays` to 0 and silently cancels an active `rest_worker` booking |
| CRE6-06 | Low | `get_worker_performance` returns `OK` for an unknown worker id (null report) instead of `UNKNOWN_WORKER` |
| CRE6-07 | Low | `delegationQualityPct` is measured over the unretired task window (80 of 120 tickets), so the conduct metric can move when history retires |
| CRE6-08 | Low | The `LABOUR_FILING_UNFILED` notice from the finance Night carries no `enablingTool` |

Details, exact file/symbol fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Previously reported items — current status

| ID | Previously reported | Status this pass |
|---|---|---|
| CRE-02 | `OPERATOR_EXHAUSTED` recovery was a dead end for hired hands | **Resolved (source-verified)**: `delegate_work_order` returns `enablingTool: rest_worker`; `rest_worker` books `timeOffDays`, Night recovers 12/night |
| CRE-03 | `spanLimit` / `foremanAllowlist` not published | **Resolved**: observation carries `foremanAllowlist`, `foremanBlockedOperations`, owner `spanUsed`/`spanLimit`, per-worker `spanUsed`/`spanLimit` |
| CRE-04 | `get_labour_compliance_status` hid unfiled penalties | **Resolved** (`unfiledMarkers`, `chargedUnfiledPenaltyCents`, observation `unfiledForms` with `enablingTool`); see CRE6-02 for the hollow detail |
| CRE-05 | withheld pay not disclosed | **Resolved**: `failedReviewWithholdingCents` + `pay_payroll.reviewWithheldCents` |
| — | `verify_task` defaulted reviewer to the task's foreman | **Resolved**: reviewer defaults to `ORG_OWNER_ID`; outcome is a closed `ok`/`bad` enum both in the schema and in `verifyTask` |
| CRE-01 | crew economics unproven | **Still open / not verifiable** — source-only pass, no fixed-seed crew margin |

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Hiring | [01-hiring.md](01-hiring.md) | functional (source-verified) with Low schema friction |
| 2. Org design | [02-org-design.md](02-org-design.md) | functional (source-verified) |
| 3. Crew configuration | [03-crew-configuration.md](03-crew-configuration.md) | partially functional (CRE6-05) |
| 4. Delegation | [04-delegation.md](04-delegation.md) | partially functional (CRE6-03, CRE6-04) |
| 5. Task lifecycle | [05-task-lifecycle.md](05-task-lifecycle.md) | partially functional (CRE6-01) |
| 6. Payroll and compliance | [06-payroll-and-compliance.md](06-payroll-and-compliance.md) | partially functional (CRE6-02, CRE6-08) |
| 7. Outcome | [07-outcome.md](07-outcome.md) | not verifiable (no probe) |

## Method

- Read the required `lat.md/` docs and root `README.md`/`CHANGELOG.md` first, then `TOOL_REGISTRY` →
  `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `normalizeToolArgKeys` /
  `validateToolArgs` → `invokeTool` → handler → engine mutation → scheduler/Night → observation →
  ledger/scoring → invariants.
- The generated provider schemas for the audited tools were materialised directly from
  `TOOL_REGISTRY` (import the registry, print each tool's `inputSchema.properties`) — a deterministic
  source derivation, not a dispatcher probe.
- No `bun test`, no full check chain, no live model provider, no file outside this folder was modified.
