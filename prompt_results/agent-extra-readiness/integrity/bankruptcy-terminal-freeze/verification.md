# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
using source tracing plus fixed-seed `seed: "1"` runtime probes.

## Evidence classes

| Class | Meaning |
|---|---|
| `docs-cited` | contract read in `lat.md` |
| `source-verified` | file/symbol present with a live caller chain |
| `runtime-probed` | fixed-seed `seed: "1"` script executed in this pass |
| `test-verified` | repository test executed in this pass |
| `artifact-cited` | committed reference artifact read |

## Source symbol anchors (prompt-named)

| Anchor | File present | Symbol present | Live callers in `src/` |
|---|---|---|---|
| `src/farmbench/engine/scoring.ts#bankruptcyReason` | yes | yes | 33 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | 26 |
| `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` | yes | yes | 2 call sites (`dispatcher.ts#invokeToolDispatch`, `dispatcher.ts#availableTools`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 42 |

Other documentation-named helpers checked:

| Symbol | Occurrences beyond declaration |
|---|---|
| `isBankrupt` | 16 |
| `forcedLiquidationNav` | 5 |
| `forcedWindowDeadline` | 2 |
| `terminalSettlementPayout` | 5 |
| `reconcileNavBreakdown` | 7 |
| `navBasisLabels` | 3 |
| `classifyProviderFailure` | 0 (exported alias) |
| `failureClassForAttempt` | 0 (exported alias) |

Zero-caller aliases are recorded as F7 in
[findings-and-fixes.md](findings-and-fixes.md).

## Source files cited

- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/facade.ts`
- `src/farmbench/engine/state/nav.ts`
- `src/farmbench/runner/invoke-guards.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/rankability.ts`
- `src/farmbench/providers/session.ts`
- `src/farmbench/season/attempt.ts`
- `src/farmbench/persistence/run-store.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry/finance.ts`
- `src/farmbench/tools/registry/observability.ts`

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/runner-internals.md#Failure classification` | yes |
| `lat.md/runner-internals.md#Guards, limits, and validation` | yes |
| `lat.md/finance.md#Obligations, tax, and bankruptcy` | yes |
| `lat.md/state-model.md` (`navFor`, `terminalNavCents`) | yes |
| `lat.md/design-decisions.md` (`snapshot`, `navSnapshot`) | yes |
| `lat.md/architecture.md` (`scoreFarmRun`, `endPhase`) | yes |
| `lat.md/validity-evidence.md` (`scripted-year-baseline.json`) | yes |
| `lat.md/tools.md` (`invokeToolCore` guard order) | yes |

## Commands executed

```text
bun test tests/unit/runner/invoke-guards.test.ts tests/unit/scoring/nav-basis.test.ts
# 6 pass, 1 fail — nav-basis "snapshot reports forced NAV ...":
# expected 17398468, received 17385550

bun test tests/unit/runner/bankruptcy-gate.test.ts
# 3 pass

bun prompt_results/.../probes/probe-bankruptcy-freeze.seed1.ts
bun prompt_results/.../probes/probe-provider-day-bankruptcy.seed1.ts
# both exit 0; JSON outputs stored beside the scripts
```

## Probe summaries

`probes/probe-bankruptcy-freeze.seed1.out` (`seed: "1"`):

- opening: day 1 morning, cash 10,000,000c, debt 0c, `bankruptcyReason: null`
- all four reason branches resolve in documented order
- 8 dispatcher calls: 7 blocked (`BANKRUPT`) or phase-gated
  (`PHASE_NOT_ALLOWED`), all with `cashDeltaCents: 0`, `postingDelta: 0`,
  state identity unchanged
- terminal-safe reads (`get_observation`, `get_insolvency_status`,
  `get_credit_status`, `get_lender_status`, `get_nav_breakdown`, `get_finance`)
  all `OK` and non-mutating
- `scoreFarmRun(..., 'completed')` → `outcome: "bankrupt"` (forced basis)
- persisted `scoreRunAtStop(..., 'completed')` → `outcome: "bankrupt"`,
  terminal 17,398,468c
- `snapshot().navCents` = 17,385,550c, `navBasis: "forced"` (mismatch)
- `navFor(..., 'forced')` / `get_nav_breakdown.forced` = 17,357,733c (mismatch)
- `get_insolvency_status.payoutCents` = 17,385,550c (mismatch)
- `availableTools` = 182 (terminal-safe reads only)

`probes/probe-provider-day-bankruptcy.seed1.out` (`seed: "1"`):

- `bankruptcyReason: "insolvent"`
- `runProviderDay` → `outcome: "round_budget"`, `failureClass: "round_budget"`
- scored outcome `"bankrupt"`, but `excludedFromRanking: true`; rankable only
  when `failureClass` is `null`

## Committed artifact check

`docs/reference/scripted-year-baseline.json`, seed 1 attempt:
`outcome: "completed"`, `openingNavCents: 35110638`,
`terminalNavCents: 12064668`, `profitCents: -23045970`, `profitable: false`.
No `"outcome": "bankrupt"` entry exists under `docs/`, `realism/` or
`prompt_results/`.

## Limitations

- **No live 365-day dispatcher run.** One simulated day costs roughly 7 s in
  this environment; a full year is not practical. Year-scale statements rest on
  the committed seed-1 reference artifact and source review.
- **Bankruptcy is state-seeded, not organically farmed.** The probe sets the
  documented, invariant-valid `finance.insolventDays = 3` on a real seed-1 run
  (`bankruptcyReason` → `'insolvent'`) rather than spending multiple simulated
  days driving cash/NAV negative. The `loan_default` branch requires a matching
  persisted term loan to satisfy `assertStateInvariants`, so the probe verifies
  that branch only through `bankruptcyReason` on a constructed state.
- **Omitted:** live model-provider calls (not authorized); `plans/`,
  `deferred/`, `lat.md/tests/` and `lat.md/.cache/` were not read.

