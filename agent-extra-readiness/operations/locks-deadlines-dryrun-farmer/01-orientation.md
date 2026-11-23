# Stage 1 — Orientation

## Question

Do observations surface deadlines and any active three-strike locks before the agent acts?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 25) promises that "Deadlines also include state-backed contract, insurance, certification, lease and compliance dates on a 60-day horizon, while obligations and scheduled items stay within three days" and that "Phase-lock rejections report `lockedUntilPhase`". `lat.md/testing-readiness.md#Guard coverage` (line 11) lists "3-strike phase locks with `lockedUntilPhase`" among guards that hold. `lat.md/tool-domains.md#Schema fallbacks` (line 35) says fallback schemas expose handler arguments so a native tool caller can act before it calls.

## What works

- `invokeTool(session, 'get_observation', {})` returns `ok:true` with a populated view. The `--seed 1` probe found 5 deadlines at the opening: `lease_rent` (due day 1, 54,000 cents, enabling tool `get_upcoming_obligations`), `filing:insurance_sales_closing` (day 15), `filing:property_tax_installment_1` (day 31), `labour_filing:minimum_wage_report:0` (day 60), and `insurance:rma:dec10_cutoff` (day 344). Every entry carries `id`, `kind`, `dueYearIndex`, `dueDay`, `daysUntil`, `amountCents` and an `enablingTool` — the agent can see both the date and the tool that acts on it.
- `buildObservation` is live: it is called from the `get_observation` handler (`src/farmbench/tools/registry/observe.ts#observeToolEntries:261-278`), from `cachedObservation` (`observe.ts:102`), human play, and delegation (`src/farmbench/runner/delegation.ts:126`). A direct `--seed 1` call produced the same 5 deadline kinds as the dispatcher view.
- The horizon constants are real: `NAMED_DEADLINE_HORIZON_DAYS = 60` and `NEAR_TERM_DEADLINE_DAYS = 3` (`observe.ts:48,51`), applied at `observe.ts:1731-1761`.

## What is broken or missing for an AI agent

- **No lock state in the observation.** `lockFieldsInObservation: []` — none of the 37 observation keys carries a lock, strike count, or `lockedUntilPhase`. The agent can only discover a lock *after* it burns a call and receives a rejection. This is a real gap: `lat.md/tools.md#Observations` describes lock metadata as part of the agent's view but it exists only in the failure envelope.
- **Locked tools stay advertised.** After `scout_field` was locked, `availableTools(session).includes('scout_field')` was still `true` (lock probe). The agent is offered a tool it will refuse for the rest of the phase.
- **Deadline visibility has a per-day blind spot.** During the reflection window that follows each evening→morning cascade, `get_observation` returns `PHASE_NOT_ALLOWED` (`availableToolsForSession` explicitly filters it out at `dispatcher.ts:494`). In the year probe, both reflection samples (ticks 4 and 1460) had `obsOk:false`, `deadlineCount:0`.

## Fix

1. Add a compact `locks` view to `src/farmbench/engine/observe.ts#Observation` (or a session-context overlay in `dispatcher-transcript.ts#observationWithSessionContext`) carrying `lockedUntilPhase`, the failure key/tool, and remaining attempts, so the agent can plan before calling.
2. Filter `availableToolsForSession` (`dispatcher.ts:482-497`) against `session.lockedCalls` / `failureCounts` once those are made authoritative (see finding F4), or mark locked entries with a `lockedUntilPhase` field in the provider schema.
3. Either allow `get_observation` in reflection (it is read-only and budget-exempt there already) or state the reflection blind spot in `lat.md/tools.md#Observations`.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:895`, `#DeadlineObservation:456-466`, `#namedDeadlines:2446`, `:1731-1761`, `:2098`; `src/farmbench/tools/registry/observe.ts:256-278`; `src/farmbench/runner/dispatcher.ts#availableToolsForSession:481-497`; probes `probe-orientation.out` (`lockFieldsInObservation`, `deadlines`), `probe-locks.final.out` (`lockedRealToolAdvertised`), `probe-year.final.out` (`reflection`, `obsCode`).
