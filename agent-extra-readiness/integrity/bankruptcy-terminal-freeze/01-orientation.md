# Stage 1 — Orientation

## Question

Does an agent playing a fixed-seed season see a terminal/bankrupt status and a labelled valuation basis before it tries to act again?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes` says NAV is the single source of truth and bankruptcy forces the liquidation basis, with `scoreFarmRun`, `computeNav`, `forcedLiquidationNav` and `isBankrupt` sharing one policy; both bases are always carried so "snapshots, drivers, and leaderboards cannot silently disagree." `lat.md/finance.md#Obligations, tax, and bankruptcy` calls `bankruptcyReason` "the authoritative terminal failure check that snapshots, dispatcher, and scoring all share." `lat.md/runner-internals.md#Guards, limits, and validation` says `isTerminatedCallBlocked` blocks post-bankruptcy calls. `lat.md/tools.md#Observations` promises a compact truthful view; `lat.md/tools.md#Dispatcher sessions` says `invokeTool` enforces round budgets, bankruptcy gates, validation and idempotency per call.

## What works

- `get_observation` is reachable and live after termination: with the seed-1 bankrupt fixture the probe returned `code: OK`, `navCents: 16268100` on every envelope, and `stateUnchanged: true`. The observation's `finance.navCents` is the forced mark (16,268,100¢) rather than the solvent holding mark (21,166,000¢ from `navSnapshot(base)`).
- The dispatcher envelope carries the forced `navCents` and an explicit `availableTools` list (`src/farmbench/runner/dispatcher.ts#envelope:588-617`); both reflected the bankrupt state (16268100¢, `availableTools: []`).
- `get_lender_status` does expose one piece of terminal truth: `defaultedLoanId: state.finance.defaultedLoanId ?? null` (`src/farmbench/tools/registry/finance.ts:1092`), so the `loan_default` reason is visible to an agent that asks for lender status.

## What is broken or missing for an AI agent

- **No terminal status in the observation.** The seed-1 probe enumerated the 31 keys of `buildObservation` (`yearIndex … activity`); none is `outcome`, `terminal`, `navBasis`, `bankrupt` or `bankruptcyReason`. `JSON.stringify(observation)` contains neither the string "bankrupt" nor "forced" (`probe2.json:125-131`).
- **No bankruptcy hint in the prompt.** `bun probe4.ts` built the day prompt on an evening-phase bankrupt session: 6,881 characters, `mentionsBankrupt: false`. The agent has no way to know it is terminated until it tries a mutation and receives `BANKRUPT`.
- **All tools vanish from the advertised surface.** `availableTools(session)` returned `[]`, `providerToolsForSession(session)` returned 0 tools, and the envelope's `availableTools` is empty — including the two `get_*` reads the guard still permits (`probe2.json:98`, `probe4.json:32-33`). `src/farmbench/providers/prompt.ts:167`, `:285`, `:474` all consume `availableTools`, so the empty list reaches both text and native tool-call channels.
- **The lender read is only partial.** It publishes `defaultedLoanId` but not `mandatoryPaymentFailure`, `insolventDays` or `negativeCashDays`, i.e. three of the four `bankruptcyReason` triggers are invisible there.

## Fix

1. Add a `terminal` view to `src/farmbench/engine/observe.ts#buildObservation:667` carrying `outcome` (`bankrupt`/`completed`), `reason: bankruptcyReason(state)`, `navBasis` (`forced`/`holding`) and `callBlocked: isTerminatedCallBlocked(...)` semantics, so a text-only agent can see the freeze without burning a round on a rejected call.
2. Add those fields to the provider prompt (`src/farmbench/providers/prompt.ts#buildDayPrompt`) and to `ToolEnvelope` next to `navCents` (`src/farmbench/runner/dispatcher.ts#envelope:588-617`), which currently carries an unlabelled number.
3. Keep `get_lender_status` as a read but have it report all four reasons through the same `terminal` view, not just `defaultedLoanId`.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:667`, `:1241-1245`; `src/farmbench/runner/dispatcher.ts#envelope:588-617`, `#availableTools:1453-1456`; `src/farmbench/providers/prompt.ts:167`, `:221`, `:285`, `:474`; `src/farmbench/tools/registry/finance.ts:969`, `:1092`; probes `probe2.json:125-137`, `probe4.json:32-40`.
