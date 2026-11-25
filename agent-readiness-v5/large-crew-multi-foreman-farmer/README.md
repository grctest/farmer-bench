# Large-crew multi-foreman farmer — v5 readiness audit

## Verdict

**Not fully functional.** The public crew-management loop is broadly exposed and many actions mutate real state, but the strategy still has two critical crash/gating defects, eight high-severity hierarchy, settlement, compliance, and economics defects, and a completed seed-1 ten-worker season loses **17,135,041 cents**. A profitable 365-day crew result was not achieved.

This is a fresh current-tree analysis. The post-v4 W1–W4 fixes are credited where they hold; v4 was consulted only after current source analysis and seed-1 dispatcher/engine probes.

## Scope and method

- Read every non-test Markdown file directly under `lat.md/`, plus root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, and `deferred/`.
- Adopted the requested persona: many hired hands, at least two foremen, specialties/certifications, authority and autonomy policies, delegated work, review, payroll, and compliance.
- Used fixed seed `1` and the public `createRun` → `createSession` → `invokeTool` surface, advancing with `end_phase`, `end_day`, or `advance_one_day` where practical. A few controlled engine probes are labeled separately.
- No live provider was invoked. Probe scripts exist only under `/tmp/opencode/`.
- Evidence labels: **[R]** runtime-probed through the current public dispatcher; **[E]** runtime engine probe; **[S]** source-verified; **[T]** existing test executed through the compatibility harness; **[B]** verification blocked.

## Runtime and verification summary

| Check | Result |
|---|---|
| Public registry | **[R]** 447 tools, no duplicate names; all requested crew tools present. |
| Org/capacity | **[R]** Ten workers formed two four-hand foreman teams; owner had two direct reports; status readers agreed. |
| Delegated till order | **[R]** Proposed → queued → active → complete, with a hired operator and `WORK_ORDER_COMPLETE`. |
| Critical review | **[R]** Threshold `0` auto-verified; threshold `0.9` failed closed and withheld 4,000 cents. |
| Reflection reads | **[R]** Three informational reads left all three reflection rounds available. |
| Relevant existing tests | **[T-compat]** 103/103 selected tests passed through a Node `node:test` shim. |
| Managed 365-day run | **[R]** Reached year 1 day 1 at tick 1460; outcome `completed`; profit `-17,135,041` cents. |
| Canonical Bun tests | **[B]** `bun` is not installed on PATH; the temporary Bun binaries found under `/tmp/opencode` are empty/non-runnable. |
| Typecheck | **[B]** `npm run types` failed on 12 inaccessible/missing test files (`TS6053`). |
| Lint | **[B]** `npm run lint` failed with Biome internal EIO errors. |
| Lat validation | **[B]** `lat` is not installed on PATH; supplied Lat lookup tools returned no section matches. No `lat.md/` files were changed. |

The Node compatibility harness is useful regression evidence but is not a substitute for the pinned Bun 1.3.14 runner.

## Severity counts

| Severity | Count |
|---|---:|
| Critical | 2 |
| High | 8 |
| Medium | 8 |
| Low | 3 |
| **Total** | **21** |

## Top open issues

1. **Critical:** re-delegating one work order duplicates `NOTICE-DELEGATED-WO-*`; the next phase tick throws `state contains duplicate notice IDs` outside the tool-error boundary.
2. **Critical:** scheduler auto-dispatch binds machines without the capability/header gates used by `activate_work_order`; a delegated `roll` ran on a chisel plow whose only capability is `till`.
3. **High:** an owner-issued task for a foreman's direct report cannot be reviewed by that foreman (`NOT_TASK_MANAGER`).
4. **High:** failed critical work withholds pay, but the failed ticket is terminal and no path releases the withheld wages.
5. **High:** never-filed employment obligations produce no Night penalty; only filings that are already late receive a follow-up charge.
6. **High:** automatic standing duties complete care with no care cost, wages, or fatigue, and a no-show still advances `lastDoneDay`.
7. **High:** `train_worker` grants arbitrary named certifications for a flat fee, bypassing the seeded certification exam.
8. **High:** the managed ten-worker, two-foreman seed-1 year completed but lost 17,135,041 cents and ended with 3,091,126 cents of unpaid wages.

## Prior-status summary

| Prior ID | v5 status | Fresh evidence |
|---|---|---|
| CF-1 capacity wiring | FIXED | Headcount feeds session, scheduler, and `get_action_capacity`; separate availability/machine-capability residuals are V5-M2/V5-C2. |
| CF-2 foreman discovery | FIXED | `promote_worker` and direct foreman hiring work through the dispatcher. |
| CF-3 review floor | FIXED | Seed-1 thresholds `0` and `0.9` produced verified vs failed critical work. |
| CF-4 hire market | PARTIAL | Pool and skill binding work; pool reuse and ignored `wageAskCents` remain V5-M7. |
| CF-5 resignation risk | FIXED | Night quit probability uses `resignationRisk`; source/test verified. |
| CF-6 org reaches grading/review | PARTIAL | Standing foreman improves work grading, but owner-issued tasks retain the owner as reviewer (`V5-H1`). |
| CF-7 reflection reads | FIXED | Three reflection reads consumed zero rounds; W3 regression passed. |
| CF-8 status dedupe/shared view | FIXED | One registration; `get_task_queue` and `get_delegation_status` supervisors matched. |
| CF-9 conduct separation | FIXED | Performance `0.92`, reliability `0.98`, and delegation quality `0.67` remained distinct. |
| CF-10 payroll clearing/robustness | FIXED | Full payment clears due state; selected payroll tests passed. Withheld-pay release is separate V5-H2. |
| CF-11 crew profitability | PARTIAL | Publication flags are honest, but the crew-specific seed-1 year is materially unprofitable. |
| NEW-V3-1 `base.crew` semantics | FIXED | Current capacity derives `crew: 1 + employed` and documents base crew as fallback. |
| NEW-V3-2 reflection read budget | FIXED | Runtime and W3 test confirm reads no longer consume reflection rounds. |
| v2 NEW-1 coaching → quality | FIXED | Source and selected task tests preserve propagation. |
| v2 NEW-2 allowlist discovery | FIXED | Descriptions publish the foreman chore allowlist. |
| v2 NEW-3 hire-first discovery | FIXED | Pre-hire `assign_report` returns `NO_CREW`; post-hire it is available. |

No prior finding is marked REGRESSED. The critical crash, machine-capability bypass, and other residual defects are newly identified in v5.

## Document map

| Document | Stage |
|---|---|
| [stage-1-hiring.md](stage-1-hiring.md) | Hiring, market, onboarding, morale, resignation, comp |
| [stage-2-org-design.md](stage-2-org-design.md) | Promotion, reports, spans, cycles, status readers |
| [stage-3-crew-configuration.md](stage-3-crew-configuration.md) | Rosters, specialties, certifications, autonomy, coaching, PPE |
| [stage-4-delegation.md](stage-4-delegation.md) | Work-order handoff, approvals, allowlists, dispatch |
| [stage-5-task-lifecycle.md](stage-5-task-lifecycle.md) | Review, two-way messages, Night fail-closed, terminal state |
| [stage-6-payroll-compliance.md](stage-6-payroll-compliance.md) | Payroll, penalties, comp claims, filings, PPE |
| [stage-7-outcome.md](stage-7-outcome.md) | Conduct, capacity actuals, worked fields, 365-day economics |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact source/symbol fixes |

## Probe artifacts

- `/tmp/opencode/large-crew-current-orientation.ts`
- `/tmp/opencode/large-crew-current-core-probe.ts`
- `/tmp/opencode/large-crew-current-targeted-probe.ts`
- `/tmp/opencode/large-crew-current-workorder-probe.ts`
- `/tmp/opencode/large-crew-current-edge-probe.ts`
- `/tmp/opencode/large-crew-current-year.ts`
