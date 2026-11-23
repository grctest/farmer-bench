# Stage 6 — Caller override probe

## Question

Can a caller-supplied `completed` outcome (or any caller-supplied NAV) select the holding basis for a bankrupt terminal state?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes:9-11` says bankruptcy forces the liquidation basis and `scoreFarmRun` always returns both bases. `lat.md/design-decisions.md#Gameability resistance:45-47` says forced-liquidation haircuts and dual-basis scoring remove free wins; `tests/unit/scoring/nav-basis.test.ts:43-55` is the named harness for "explicit completed outcome cannot select holding NAV when bankrupt."

## Live-caller chain

`src/farmbench/engine/scoring.ts#scoreFarmRun:436-471` line 444 recomputes `bankruptcyReason(terminalState)` and line 445 sets `resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed')`; line 460 selects `terminalHolding` only when `resolvedOutcome === 'completed'`. Callers that pass an `outcome`:

- `src/farmbench/persistence/run-store.ts:426` (persisted score; stores `score.outcome`, not the caller's value, and marks status `completed` for `bankrupt`).
- `src/farmbench/season/attempt.ts:521` (`farmOutcome` from `DAY_OUTCOME_TO_FARM_OUTCOME`; manifest uses `score.outcome` at `:527`).
- `src/farmbench/runner/personas.ts:388`, `src/farmbench/runner/scripted.ts:768`, `src/farmbench/runner/lifecycle-drivers.ts:1124/1198`.
- `src/farmbench/engine/state/nav.ts#assessNavAcrossStates:48-60` → `#terminalNavCents:65-69` → `buildObservation` (`observe.ts:1245`).

## Observed on `--seed 1`

| Call | Result |
|---|---|
| `scoreFarmRun(opening, bankrupt, 'completed')` | `outcome: bankrupt`, `terminal: 16268100`, `holdingBasis: 21166000`, `forcedBasis: 16268100` |
| `scoreFarmRun(opening, bankrupt, 'bankrupt')` | `outcome: bankrupt`, `terminal: 16268100` |
| `scoreFarmRun(opening, bankrupt)` (default) | `outcome: bankrupt`, `terminal: 16268100` |
| `buildObservation(bankrupt.state, {navCents: 123456789})` | `finance.navCents: 123456789` — caller-supplied number accepted verbatim |
| `get_lender_status` on bankrupt state | `navCents: 21166000` — computed holding basis, ignoring the terminal rule |

`bun test tests/unit/runner/invoke-guards.test.ts tests/unit/scoring/nav-basis.test.ts` → 6 pass, 0 fail, including the explicit-`completed` override test and the snapshot/observation forced-basis tests.

## What works

The caller-supplied `completed` override is definitively defeated at the scoring choke point: all three calls returned the forced basis and `outcome: bankrupt`, so any of the six live callers above inherits the rule. Because `run-store.ts:426` persists `score.outcome`, a caller cannot write a `completed` outcome to the score row either. `terminalNavCents(state,'completed')` is safe because it delegates to `scoreFarmRun(state,state,'completed')`, which re-checks bankruptcy.

## What is broken or missing for an AI agent

- **`get_lender_status` is a second, unguarded NAV computation.** `src/farmbench/tools/registry/finance.ts:980` calls `computeNav(state).total` and clamps at zero; unlike every other surface it does not consult `bankruptcyReason`/`isBankrupt`. It is a `get_*` tool, so the dispatcher deliberately keeps it callable after termination (`invoke-guards.ts:24-28`), and the probe observed `OK` with the holding NAV. An agent comparing the envelope's 16,268,100¢ with this tool's 21,166,000¢ sees two different answers for one terminal state.
- **`buildObservation`'s `navCents` option is an unchecked override.** `src/farmbench/engine/observe.ts:620`, `:1245` trusts `options.navCents` for `finance.navCents` without a basis tag. Live callers pass a basis-correct snapshot (`providers/prompt.ts:221`, `dispatcher-transcript.ts`), but the public API permits a caller to present a holding mark as terminal NAV. The prompt's `cachedObservation` path thus has a seam if a future caller supplies an untrusted value.

## Fix

1. At `src/farmbench/tools/registry/finance.ts:980`, replace `computeNav(state).total` with `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`; keep the zero clamp for lender-borrowing math but report the forced value. Add a test that `get_lender_status.navCents === snapshot({...run}).navCents` on a bankrupt seed-1 run.
2. At `src/farmbench/engine/observe.ts:1245`, ignore `options.navCents` when `isBankrupt(state)` is true (or require a `{cents, basis}` pair that must match `navSnapshot`), so no caller can override the frozen basis.
3. Keep the `scoreFarmRun` override at `scoring.ts:442-445` as-is; add a comment in `state/nav.ts#terminalNavCents` that bankruptcy overrides *all* outcome arguments, not just `'completed'`.

## Evidence citations

`src/farmbench/engine/scoring.ts#scoreFarmRun:436-471`; `src/farmbench/persistence/run-store.ts:426`; `src/farmbench/season/attempt.ts:521`, `:527`; `src/farmbench/engine/state/nav.ts#assessNavAcrossStates:48-60`, `#terminalNavCents:65-69`; `src/farmbench/engine/observe.ts:620`, `:1245`; `src/farmbench/tools/registry/finance.ts:980`; `tests/unit/scoring/nav-basis.test.ts:43-77`; probes probe2.json:113-127, 162-178; probe3.json (`callerOverriddenObservationNavCents`).
