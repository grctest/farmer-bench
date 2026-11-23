# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the guard holds and that capped calls settle real cash, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/design-decisions.md#Evidence over claims:37-41` requires publication from collected artifacts; `lat.md/validity-evidence.md#Baselines:7-11` treats the fixed-seed scripted year as reproducibility evidence; `lat.md/scoring.md#NAV and outcomes:7-11` says NAV follows the ledger; `lat.md/enterprise-economics.md#Ancillary income:11` promises a cap that cannot be dominated and real cash on capped calls. The audit lens asks for both: observable guard evidence and real settlement.

## Fixed-seed season evidence (probe H1)

Driven entirely through `createRun({seed:'1', rulesetId:'standard'})` → `createSession` → `invokeTool`, with `end_day` used to exit each Reflection window:

| Measure | Observed |
|---|---|
| Final clock | `yearIndex 1, day 2, phase morning, ticks 1464` (full crop year advanced) |
| Successful ancillary calls | morning 366, afternoon 366, evening 366; `failedCodes: {}` |
| `seasonIncomeCents` | `7137000` ($71,370) |
| Per-phase income | morning $21,960; afternoon $32,940; evening $16,470 |
| Cash | `10000000` → `16326876` cents (+$63,268.76 after nightly draws) |
| NAV | `21166000` → `27187892` cents (+$60,218.92) |
| Mid-year checkpoints | day 100 $19,500; day 200 $39,000; day 300 $58,500 (linear $195/day) |
| Night-phase calls | 0 — night executes inside `end_phase`; no agent-visible night tool call across 1464 ticks |
| Ancillary notices | 1464 (≈4/day) |

Comparison: `docs/reference/scripted-year-baseline.json` seed 1 reports `profitCents: 435967` ($4,359.67) for the *full* crop farm. The ancillary-only loop yields ~14–16× that NAV gain with one posted offer and three tool calls per day, and it never plants or harvests. That is direct season-scale evidence that the guard does **not** prevent dominance, even though every individual capped call settles cash correctly.

## What works

- Cash settlement is observable and balanced at the ledger level (stage 5, probe I1: `assertLedgerBalanced: true`, `custom_work:credit:6000` etc.).
- The season accumulator is written every call (`ancillary.incomeCents`, `finance.ts:2034-2045`) and the three per-phase caps are applied on every successful call (H1 per-phase totals equal 366 × each cap, plus the extra first day).
- The cap/rejection distinction is observable in every envelope: capped calls are `OK/ok`, genuine refusals are `rejected` (stage 6).
- The `ANCILLARY_DOMINANCE` notice marks each phase's first capped call, so repeated cap-farming leaves an audit trail (1464 notices).

## What is broken or missing for an AI agent

- **The evidence contradicts the guarantee.** The mechanistic evidence (balanced postings, `OK` codes, per-phase caps) is real, but the *dominance* evidence is negative: no cumulative ceiling reads the season accumulator. `$71,370` of ancillary income against an opening NAV of $211,660 is ~34% of farm value from a single posted offer, and the season probe's NAV gain exceeds the published scripted farm result many times over.
- **`seasonIncomeCents` in the responses is stale**, so an agent auditing its own season from tool `data` would undercount by one call per phase (stage 4).
- **Notices are advisory and noisy.** 1464 ancillary notices in one year (≈4/day) crowd the capped `notices` view in `buildObservation`, while none reports season-level headroom or a threshold crossing.
- **There is no NAV bucket or verification hook for ancillary income.** `src/farmbench/engine/scoring.ts#computeDetailedNav` has no ancillary line; value appears only as cash and a `custom_work` ledger balance. A publication-gate style verifier cannot check "the dominance guard held" from archived artifacts alone.
- **Reproducibility note:** the first attempt of this probe failed because of a concurrent external edit to `events.ts` that made `state.runConfig` dereference unguarded for default-config `createRun` (see README "Probe setup"); the season evidence above comes from the mirrored tree with an explicit `rulesetId`. The shipped CLI `run --seed 1` still completes 1460 steps, so the metric itself is reproducible through the public path.

## Fix

1. Add a season cap to `ancillaryDominanceGuard` and enforce it against `prior.incomeCents` (finding F1); re-run this probe and assert `seasonIncomeCents` plateaus at the published annual ceiling and that NAV gain cannot exceed the scripted baseline by an unbounded margin.
2. Publish `seasonIncomeCents` correctly, phase/season headroom, and strike status in both tool responses and `buildObservation`.
3. Add an `ancillary` NAV/evidence line to `computeDetailedNav` and a validity check that a run's ancillary income never exceeds the declared ceiling, so the guard claim is verifiable from an archive.
4. Dedupe the daily `ANCILLARY_INCOME` notice and emit the high-severity dominance notice only at the season threshold.

## Evidence citations

`src/farmbench/tools/registry/finance.ts:1838-1853`, `:2016-2045`; `src/farmbench/engine/state/types.ts:219-225`; `src/farmbench/engine/scoring.ts#computeDetailedNav:11`; `src/farmbench/engine/observe.ts#buildObservation:667`; probe `H1` (`/tmp/opencode/probe-interaction-05/probe-season-v2.out`); `docs/reference/scripted-year-baseline.json` seed 1; `lat.md/validity-evidence.md#Baselines:7-11`, `lat.md/design-decisions.md#Evidence over claims:37-41`.
