# Findings and fixes — locks, deadlines, dry run

Source-verified audit of the current checkout. **No tests were run and no fixed-seed dispatcher
probe was executed** (operator constraint); every finding cites a file/symbol pair with its live
caller chain or a committed artifact. Evidence labels: source-verified / committed-artifact /
historical. Verdict **READY-WITH-GAPS**: 3 Medium, 5 Low.

## Severity-ranked findings

### F1 [Medium] Active locks are not in the provider prompt observation

- **Where:** `src/farmbench/providers/prompt.ts#buildProviderPrompt` (`:523–543`) builds the round
  observation with `cachedObservation(...)` and a `rounds` slice but never calls
  `withObservationRounds` and never passes `phaseLocks`. `src/farmbench/engine/observe.ts#buildObservation`
  / `#cachedObservation` have no lock field (grep for `phaseLocks|lockedUntilPhase` in `observe.ts`
  returns none). Locks reach the agent only on an explicit `get_observation` tool call:
  `src/farmbench/runner/dispatcher.ts:1644–1649` → `src/farmbench/tools/tool-codes.ts#withObservationRounds`
  (`:110–132`), sourced from `sessionOperatorTelemetry#phaseLocks` (`dispatcher.ts:611–663`).
- **Live caller chain:** `providers/session.ts` → `prompt.ts#buildProviderPrompt` → `cachedObservation`
  → provider prompt (deadlines/rounds only); separately `invokeTool` → `invokeToolCore` →
  `get_observation` handler (`tools/registry/observe.ts:321–359`) → `withObservationRounds` → agent.
- **Why:** stage 1 requires deadlines **and active locks** before the agent acts. Deadlines are in
  the prompt; locks require a tool call, so an agent that does not probe `get_observation` first is
  unaware of an active/impending lock and can trip it blindly. `lat.md/tools.md#Observations`
  implies the observation carries lock state.
- **Exact fix:** thread `sessionOperatorTelemetry(session).phaseLocks` into the prompt observation
  — e.g. call `withObservationRounds(rawObservation, { roundsUsed, roundsLeft, phaseLocks }, phase)`
  in `providers/prompt.ts` around `:523–540` — or add a typed `phaseLocks: PhaseLockView[]` field to
  `Observation`/`buildObservation` and include it in `observationCacheKey`. Keep `applyObservability`
  spreading it (it already does, `runner/observability.ts:185–275`).

### F2 [Medium] `lockedUntilPhase` is a literal; `LIMIT_REACHED` is overloaded with horizon refusals

- **Where:** `src/farmbench/runner/dispatcher.ts:1159` and `:1337` set
  `lockedUntilPhase: 'next phase'`, while the concrete `clearingPhase: Phase` and
  `expectedRecoveryTick: number` are returned by `phaseLockRecovery` (`:145–155`) under separate
  keys. Horizon refusals at `:1400–1425` (`end_phase`) and `:1453–1475` (`advance_one_day`) emit the
  same `LIMIT_REACHED` code with no lock metadata.
- **Live caller chain:** `invokeTool` → `invokeToolDispatch` → `invokeToolCore` (`:944–1054`, `:1084`);
  lock sites at `:1149–1166`/`:1328–1344`; tests `tests/unit/runner/m6-hardening.test.ts:20–26`,
  `dispatcher.test.ts:899–914`; dashboard fixture `src/_astro/tests/outcome-banner.test.ts:126`
  uses `lockedUntilPhase: 'morning'`, showing cross-surface inconsistency.
- **Why:** the field name promises a phase; `lat.md/tools.md#Observations` says it tells the agent
  when a lock clears. A consumer trusting it gets a non-phase string. Code-only branching on
  `LIMIT_REACHED` cannot distinguish a lock from a horizon refusal.
- **Exact fix:** set `lockedUntilPhase: recovery.clearingPhase` (keep `expectedRecoveryTick`, or
  rename to `clearingPhase` and drop the literal), and give horizon refusals a distinct code or a
  discriminant such as `reason: 'attempt horizon reached'` already present — gate agent logic on
  that discriminant. Update the assertion in `tests/unit/runner/m6-hardening.test.ts:26`.

### F3 [Medium] Boundary rejections do not feed the three-strike counter

- **Where:** `src/farmbench/runner/dispatcher.ts#rejectedToolEnvelope` (`:763–773`) only charges a
  round and builds the envelope; it never touches `session.failureCounts`. The only increments are
  the unknown-tool branch (`:1167`) and the post-handler tally (`:1699–1707`). All other guards
  return early without counting: phase/night (`:1178–1189`, `:1242–1262`), external-labor/prereq/bankrupt
  (`:1264–1325`), dry-run/undefined/shape/schema (`:1208–1239`, `:1346–1380`), horizon (`:1412–1474`).
- **Live caller chain:** same `invokeTool` → `invokeToolCore` path; `rejectedToolEnvelope` is the
  shared rejection builder for all of the above and is also used by direct calls (`scripted.ts#invokeDirectTool`).
- **Why:** `lat.md/tools.md#Dispatcher sessions` documents a three-strike lock on "identical failing
  calls". Repeated identical `VALIDATION_ERROR`/`PHASE_NOT_ALLOWED`/`TOOL_NOT_AVAILABLE` calls never
  reach the lock, so the protection cannot bound a retry loop on boundary failures.
- **Exact fix:** centralize failure counting in one choke point (call a `recordFailure(session,
  failureKey)` helper from `rejectedToolEnvelope`, passing the failure key via options), keeping the
  special two-strike unknown-tool path consistent; ensure horizon/round-budget refusals remain
  exempt so they do not lock an agent out of a legitimate phase advance.

### F4 [Low] Dry-run admission is domain-coarse, not per-tool

- **Where:** `src/farmbench/tools/registry.ts#toolAcceptsDryRun` (`:251–254`) and `DRY_RUN_DOMAINS`
  (`:235–247`); wrapping `:848–855`; `acceptsDryRun` stamp `:855,871,880,889`;
  `runner/tool-validation.ts#validateToolArgs` (`:259–273`); contract `registry-types.ts:81`.
- **Why:** every tool in eleven domains is previewable regardless of its side-effect profile; a
  tool's own `acceptsDryRun` cannot opt in because only domain members are wrapped. Docs describe
  per-tool safety (`registry-types.ts:81`) while the gate is domain-level.
- **Exact fix:** add an explicit `acceptsDryRun: true` flag to each safe tool definition, have
  `toolAcceptsDryRun`/`withDryRunEntries`/`exportToolSchemas` read that flag, and keep the `observe`
  domain excluded by default.

### F5 [Low] Dry-run does not isolate mutable invocation context

- **Where:** `src/farmbench/tools/dry-run.ts#invokeDryRun` (`:31`, `:34–36`) clones `state` and
  `args` but passes `context` through unchanged; `ToolInvocationContext` carries mutable
  `gridWorld`/`rollupCache` (`tools/registry-types.ts:46–54`). Current wrapped handlers only read
  context; `tools/registry/grid.ts#liveGridSummary` (`:51–62,102`) is read-only and `observe`-domain
  (not wrapped), so no live leak today.
- **Exact fix:** in `invokeDryRun`, construct a preview context with cloned/omitted mutable seams
  (or freeze context for the preview) and add a test asserting a handler writing through
  `context.gridWorld` cannot survive a dry run.

### F6 [Low] `advance_one_day` dry-run preview is non-informative and round-free

- **Where:** dispatcher short-circuit `src/farmbench/runner/dispatcher.ts:1383–1395` returns
  `{ dryRun: true, stateChanged: false, previewChanges: [] }` with current phase only and bypasses
  `chargeSessionRound` (`:1692–1694`); handler `tools/registry/labor.ts:864–879` returns a no-op;
  real cascade `dispatcher.ts:1453–1520`.
- **Why:** the preview cannot show the day advance the action would perform, so it is not a
  faithful preview of the effect; it is also inconsistent with other previews in round accounting.
  Prior gameplay-UX lead flagged "unfaithful and round-free"
  (`ux_playwright/specs/extra-prompts/operations/10-locks-deadlines-dryrun-farmer.e2e.ts:29–32`).
- **Exact fix:** reject `dry_run` for `advance_one_day` like the `clock`-domain tools
  (`tools/registry/clock.ts:15–16,113–114,128–129`, not in `DRY_RUN_DOMAINS`), or compute the
  would-be day in `:1383–1395` and return a real `previewChanges`/`previewDigest`.

### F7 [Low] Stale dry-run doc claims: phantom `rest_until_fit` and Night previews

- **Where:** `lat.md/tool-domains.md:23` ("`rest_until_fit` refuses the flag explicitly") and
  `lat.md/tool-catalog.md:90` (order 47.1) name `rest_until_fit`, which does not exist anywhere in
  `src/**` (repo-wide grep). Current labor tools are `rest_worker` (`tools/registry/labor.ts:814–863`)
  and `advance_one_day` (`:864–879`); `CHANGELOG.md:183` still claims it was added. Separately
  `lat.md/simulation.md:13` says dry-run previews remain callable at Night, but `dispatcher.ts:1242–1262`
  has no dry-run exception and rejects mutation previews with `PHASE_NOT_ALLOWED`.
- **Why:** an operator/agent following the docs hunts a recovery tool that cannot be discovered,
  and expects a Night preview the dispatcher refuses. Historical lead:
  `core_plans/_work/digests/C28-operations-clock.md:160`; independent prior finding
  `prompt_results/agent-readiness-v6/solo-diy-farmer/findings-and-fixes.md` F-14.
- **Exact fix:** register a dispatcher-owned `rest_until_fit` (or document `rest_worker` as its
  replacement) and correct both lat.md pages plus the changelog; add a `dry_run` exception to the
  night gate or delete the "callable at Night" sentence.

### F8 [Low] No lock-visibility / deadline-diff test coverage; test pins the literal

- **Where:** grep of `tests/**/*.ts` for `phaseLocks`, `clearingPhase`, `expectedRecoveryTick`
  returns only `tests/unit/runner/m6-hardening.test.ts:26` (`lockedUntilPhase: 'next phase'`).
  `tests/unit/runner/dispatcher.test.ts:899–914` checks lock firing/lockedCalls. No test diffs
  observation deadlines or asserts `get_observation` carries `phaseLocks`.
- **Exact fix:** add a dispatcher test that provokes the lock and asserts the `get_observation`
  envelope data carries `phaseLocks` with `clearingPhase`/`expectedRecoveryTick`; add an
  observation delta test across a phase boundary for `deadlines`; add a horizon-vs-lock
  distinction assertion; update `m6-hardening.test.ts:26` when F2 lands.

## Verified working (source-verified unless noted)

- Three-strike lock fires on the third identical failing call and clears at phase advance:
  `dispatcher.ts:1145–1166,1328–1344,824–825,1504–1505,1660–1661,1687–1688`; tests
  `m6-hardening.test.ts:16–28`, `dispatcher.test.ts:899–914` (committed-artifact).
- Lock metadata includes real `clearingPhase`/`expectedRecoveryTick` via `phaseLockRecovery`
  (`dispatcher.ts:145–155`) and a `PhaseLockView` (`tool-codes.ts:102–108`).
- `get_observation` tool results surface `phaseLocks` and `rounds` through
  `withObservationRounds` (`dispatcher.ts:1644–1649`, `tool-codes.ts:110–132`); observability
  projection spreads them (`runner/observability.ts:185–275`).
- Deadlines are typed, state-derived, settlement-backed observations with validated enabling
  tools and per-observation rebuild (`observe.ts:2071–2093,4287–4310,4688,4693–4699,4776`).
- `dry_run` is gated at dispatcher and validation seams with `VALIDATION_ERROR` at `/dry_run`
  (`dispatcher.ts:1208–1225`, `tool-validation.ts:259–273`).
- `invokeDryRun`/`withDryRun` clone state and args and return the original state with a digest
  preview (`dry-run.ts:27–78`); test `tests/unit/runner/dry-run-safety.test.ts:14–37`.
- The 365-day fixed-seed settlement and artifact chain exists (`calendar.ts`, `settings.ts#resolveSeed`,
  `docs/reference/scripted-year-baseline.json`, `scripts/check-reference-year.ts`).

## Resolved since prior audit

Historical lead: the prior `findings-and-fixes.md` in this folder (F1–F5) and the gameplay-UX e2e
spec lead (F1–F4). Current source re-check:

- **Prior F1 "Active locks not observable before they bite" — partially resolved.** The
  `get_observation` tool result now carries `phaseLocks` (`dispatcher.ts:1644–1649`,
  `tool-codes.ts:110–132`). It is still absent from the provider prompt, so the orientation gap
  survives as this audit's **F1**.
- **Prior F5 "No lock/deadline tests" — resolved for lock firing.** `tests/unit/runner/m6-hardening.test.ts`
  and `tests/unit/runner/dispatcher.test.ts:899–914` now drive the three-strike lock. The
  deadline/phaseLocks-visibility assertions remain missing (**F8**).
- **Prior F3 "domain-coarse dry-run allowlist" — still open** as **F4**.
- **Prior F4 "shared dry-run context" — still open** as **F5** (no live leak found today).
- **Prior gameplay-UX F2 "rest_until_fit unregistered" — still open** as part of **F7**.
- **Prior gameplay-UX F1 "advance_one_day preview unfaithful/round-free" — still open** as **F6**.
- **Prior gameplay-UX F3 "boundary rejections do not feed the lock" — still open** as **F3**,
  now pinned to the exact `rejectedToolEnvelope` / `failureCounts` seams.

## Evidence discipline

No tests, CI checks, or fixed-seed dispatcher probe were executed. No source, test, catalog,
config or lat.md file was modified. All deliverables are markdown in this folder only.
