# Verification — Livestock worker audit

## Scope of what was done

- Read the prompt `plan-prompt/workers-05-livestock-worker.md` in full.
- Read all non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current implementation map files (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`) were used for orientation only; `plans/` and `deferred/` were not used for status.
- Re-derived every finding from current `src/` (`engine/`, `tools/`, `runner/`, `catalog/`) before consulting prior audits. All material claims are `source-verified` with `file:line`; published catalog/reference values are `committed-artifact`.
- Used `lat locate`/direct reads for design context; did not read or use `agent-readiness*/`, `code-quality*/`, sales or environmental audit folders to establish status.

## Not performed (explicitly out of contract)

- No `bun test`, no `bun run check` / full check chain, no live model provider.
- No dispatcher probe of any kind (authorized or otherwise): **runtime status = not re-probed**.
- No fixed-seed 365-day run, no entity-specific margin measurement, no NAV recomputation.
- No `lat check` modification of project docs; the audit folder is documentation-only output, not `lat.md/` content.

## Seven-gate matrix by stage

Legend: ✓ pass · ~ partial · ✗ fail · ? not verifiable from source.

| Stage | Exposed | Reachable | Executed | Effective | Observable + recoverable | Settled + durable | Repeatable + economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Identity / hire | ✓ | ✓ | ✓ | ~ (LW-01) | ✓ | ✓ | ✓ / ? | Partially functional |
| 2 Assignment / conditions | ✓ | ✓ | ✓ | ~ (LW-02,03,11) | ~ (LW-08) | ✓ | ✓ / ? | Partially functional |
| 3 Skills / certs / training | ✓ | ✓ | ✓ | ~ (LW-02,10) | ~ (LW-08) | ✓ | ✓ / ? | Partially functional |
| 4 Scheduling / capacity / duties | ✓ | ✓ | ✓ | ~ (LW-03,04,09) | ~ (LW-08) | ✓ | ✓ / ? | Partially functional |
| 5 Assignment / review authority | ✓ | ✓ | ✓ | ✓ for chores; ~ for duties | ✓ for chores | ✓ | ✓ / ? | Partially functional |
| 6 Payroll / morale / retention | ✓ | ✓ | ✓ | ~ (LW-04,05,07) | ✓ | ~ (LW-05) | ✓ / ? | Partially functional |
| 7 Safety / PPE / health | ✓ | ✓ | ✓ | ~ (LW-03,06) | ~ (LW-08) | ✓ | ✓ / ? | Partially functional |
| 8 Performance / autonomy | ✓ | ✓ | ✓ | ✓ | ~ (LW-08) | ✓ | ✓ / ? | Partially functional (mechanic wired) |
| 9 Duties ↔ herd/crop/machine | ✓ | ✓ | ✓ | ~ (LW-11) | ~ (LW-08) | ✓ | ✓ / ? | Partially functional |
| 10 Failure modes | ✓ | ✓ | ✓ | ~ (LW-03,06) | ~ (LW-08) | ✓ | ✓ / ? | Partially functional |
| 11 Observation / next tool | ✓ | ✓ | ✓ | ~ | ~ (LW-08) | ~ (LW-05) | ✓ / ? | Partially functional |
| 12 Economics / invariants / repeat | ✓ | ✓ | ✓ | ~ | ~ | ~ (LW-05) | ✓ / **?** | Not verifiable |

## Cross-cutting checks performed

- **Single registration.** Counted `name:` declarations for all 12 persona-relevant tools (`hire_worker`, `assign_task`, `manage_workforce`, `pay_payroll`, `husbandry_task`, `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`, `verify_task`, `delegate_work_order`, `set_workers_comp`): exactly one each. `TOOL_REGISTRY` name index throws on duplicates (`tools/registry.ts:432-441`).
- **Schema parity.** Verified generated closed fallback schemas expose the handler keys for these tools (`input-schema-fallbacks.json`; `fallbackArgKeysFor` at `input-schema-fallbacks.ts:574-590`), dispatch validation is `validationInputSchema`-driven (`runner/tool-validation.ts:39-71`), aliases are mirrored at `dispatcher.ts:1385-1389` via `normalizeToolArgKeys`.
- **Availability predicates.** `hire_worker` → `externalLaborAllowed`; `assign_task` → employed hand; `husbandry_task` → herd + `livestock` domain; delegation writes → employed hand; `manage_workforce`/payroll/performance → no predicate; night mutations blocked (`dispatcher.ts:1014-1035`).
- **Callers of helpers.** `advanceStandingDuties` has exactly one live caller (`delegation.ts:241`) reached from both labor Night paths; `workerSkillFactor` has two live callers (`labor.ts:851`, `crop-completion.ts:1147`); `SPECIALTY_FOR_OPERATION` has one (`scheduler/index.ts:267`) and excludes livestock specialties; `rollInjury` and `runNightDomainPasses` are private to `labor-system.ts`.
- **Rollback / duplicate economics.** All failure branches return the unchanged state; no cash is minted on rejection. `settleWorkerPay` zeroes `payAccruedCents` once; `pay_payroll` caps at `wagesPayableCents`; `payrollPenaltyNight` posts only the incremental delta.
- **Units / integers / IDs / phase / horizon.** Wage and payroll amounts are integer cents with `Number.isSafeInteger` guards; duty interval 1–30 days; `DUTY-*` IDs are task+herd unique (completion-ID weakness LW-12); tool phases `M/A/E` vs night lock; 365-day/1460-tick canonical horizon (`tick.ts:26-43`, `core/calendar.ts`).
- **Tick persistence.** Standing-duty, worker-seam, care-ledger and wage state are all written to `FarmState` and checked by `assertStateInvariants` on every tick (`tick.ts:102-104`, `invariants.ts:89-111`).

## Enforcement boundary

- No source file, test, catalog, configuration or `lat.md/` document was modified by this audit.
- No sibling folder under `entity-readiness/` was read or written (`animals/`, `contractors/`, `crops/`, `equipment/`, and the concurrent `workers/*` folders were left untouched).
- Deliverables written only to `entity-readiness/workers/livestock-worker/`: this `README.md`, 12 `stage-N-*.md`, `findings-and-fixes.md`, `verification.md`.

## Bottom line

Overall **Partially functional**; technical support **partially supported**; economic viability **Not verifiable** from a source-only, runtime-not-probed audit. Counts: 0 Critical, 5 High, 6 Medium, 2 Low. Top material gaps: LW-01, LW-02, LW-03, LW-04, LW-05.
