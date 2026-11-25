# Stage 1 — Hiring

## Intended behavior

A large crew can discover and hire workers and foremen, understand the seeded hire market and surge pricing, ramp new hires, manage morale/training, fire hands, and carry workers' compensation. Design references: `lat.md/machinery-labor.md#Hiring, morale, and comp`, `lat.md/machinery-labor.md#Labor`, and `lat.md/compliance-trade.md#Employment compliance and PPE`.

## Exposure, reachability, and discovery

- **[R]** `hire_worker`, `fire_worker`, `get_hire_market`, `train_worker`, `pay_bonus`, `set_worker_schedule`, `promote_worker`, `pay_payroll`, and `set_workers_comp` are registered and callable.
- **[R]** Seed-1 day-1 market defaults to the `calving` peak: pool size 9, surge multiplier 1.25, and a foreman hire cost of 6,250 cents versus the 5,000-cent base.
- **[R]** `get_hire_market` publishes candidate index, skill, reliability, and wage ask. Hiring by index binds candidate skill when explicit skill is absent.
- **[R]** `promote_worker` is visible before the first hire and successfully changes an employed field hand to `foreman`.
- **[S]** Generated crew schemas have 416–445 properties, no required fields, and no action enums; see V5-M8 in `findings-and-fixes.md`.

## Prerequisites and guards

- **[R]** Hiring is blocked at ten employed workers with `HEADCOUNT_EXCEEDED`.
- **[R]** Role validation accepts `operator`, `field`, `livestock`, `logistics`, and `foreman`; unknown roles return `VALIDATION_ERROR`.
- **[R]** Wage validation uses the catalog band when available; skill must be within `0.3–2.0`, shift hours within `(0,12]`, and reliability within `0.6–0.98`.
- **[R]** `fire_worker` refuses the owner and marks a hired worker unemployed. Firing a foreman heals reports to the owner through `managerFor` in `src/farmbench/engine/delegation.ts#managerFor`.
- **[S]** `hire_worker` accepts caller-provided certification strings without checking the closed certification vocabulary. This contributes to V5-H5.

## Capacity and state mutation

- **[R]** Each successful hire adds a real `WorkerState`, worker seam, hiring-cost ledger posting, and cash debit.
- **[R]** Capacity rises from owner-only `crew: 1` to `crew: 11` after ten hires; the default reserve reduces ten workers to ten schedulable crew slots.
- **[S]** `capacityResourcesForState` counts every employed worker, not actual availability; injured or approved-leave workers still inflate capacity. See V5-M2.
- **[S]** `src/farmbench/engine/labor.ts#updateWorkerDay` accrues wages and fatigue; `src/farmbench/engine/labor-system.ts#createLaborSystem` gives an idle employed worker one hour per interactive phase (`rawHours = ... ?? 1`). This is the main economic driver in Stage 7.

## Onboarding, morale, training, and resignation

- **[R]** A skill-0.7 hire advertised 14 onboarding days and still showed `rampDaysRemaining: 14` on day 21.
- **[S]** `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` returns a window based only on current skill and phase; it never subtracts elapsed days since `hiredDay`/`hiredYearIndex`. Low-skill workers therefore remain on the ramp permanently.
- **[S]** `src/farmbench/tools/registry/labor.ts#hire_worker` hardcodes `onboardingDays: skill >= 0.8 ? 0 : 14`, ignoring the 16-day peak window.
- **[S]** `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection` passes the phase name (`morning`/`afternoon`/`evening`) rather than the seasonal phase, so the peak extra days are not shown in observations.
- **[R/S]** Training and bonuses mutate skill/certifications, wage, morale, and cash. `train_worker` certification semantics are defective; see V5-H5.
- **[S]** Night quitting now uses `Math.max(QUIT_PROBABILITY, resignationRisk(...))` in `src/farmbench/engine/labor-system.ts#createLaborSystem`, closing CF-5. `get_worker_performance` reports the same risk from `src/farmbench/engine/worker-performance.ts#workerPerformanceReport`.

## Hire-market depth and surge

- **[R]** Off-peak pool size is 12–16 and peak pool size is 6–9; surge affects hiring cost.
- **[R]** The same candidate index could be hired twice on the same day with the same skill. Nothing consumes or reserves pool slots.
- **[R]** A candidate asking 2,070 cents/hour was hired at the caller/default 2,000 cents because `hire_worker` never uses `marketCandidate.wageAskCents`.
- **[S]** Market depth is therefore informational rather than a finite labor market. See V5-M7.

## Workers' compensation and Night settlement

- **[R]** `set_workers_comp` flips a worker seam between covered and uncovered.
- **[R]** Covered payroll adds a 6% insurance premium when `pay_payroll` settles wages.
- **[S]** `src/farmbench/engine/labor-system.ts#createLaborSystem` rolls injury claims at Night and posts either the covered deductible or the full claim schedule to insurance/cash. This path was source-verified, not forced in the seed-1 probe.
- **[S]** Injury, resignation, and wage settlement are Night mutations; quits retain accrued wages as payable.

## Economics and 365-day feasibility

- **[S]** Every employed hand receives at least one paid hour per interactive phase even when no order is bound. A ten-worker crew therefore has a large idle-time wage floor before any field work.
- **[R]** The managed full-year run reached the horizon with ten workers, but labor expense was 14,598,440 cents and unpaid wages remained 3,091,126 cents; see Stage 7.
- Hiring is functional, but the combination of permanent low-skill ramp, non-consuming market pools, ignored wage asks, and idle-time wages makes the hiring layer economically misleading.

## Exact fixes

1. `src/farmbench/engine/labour-ramp.ts#onboardingRampDays`: subtract elapsed absolute days since hire; return zero after the published window; use the seasonal phase consistently in tool data and observations.
2. `src/farmbench/tools/registry/labor.ts#hire_worker`: persist hired market slot/reservation and use `marketCandidate.wageAskCents` unless an explicit wage is supplied.
3. `src/farmbench/engine/labor-system.ts#createLaborSystem`: pay actual worked/rostered hours rather than a default hour for every idle worker; define an explicit salaried/standby policy if idle pay is intended.
4. `src/farmbench/tools/registry/labor-training.ts#trainWorker` and `hire_worker`: validate certification IDs and route earned credentials through the exam/closed vocabulary.

## Verdict

**PARTIAL.** Hiring, firing, market discovery, promotion, morale, and comp are live, but onboarding never expires and labor-market/economic semantics are not yet credible for a full-year large crew.
