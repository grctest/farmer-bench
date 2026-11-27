# Stage 7 — Comparability

Confirm a pivot run stays deterministic and comparable under the same ruleset with the enlarged domain set.

## What the design promises

`lat.md/architecture.md#Rulesets and comparability` says standard runs share code and never share leaderboards with realism runs; `lat.md/simulation.md#Determinism` says seed-addressed draws make replays bit-identical. `lat.md/season-workflows.md#Planning` gives all attempts a common seed set. The lens asks whether adding domains mid-season breaks comparability.

## Probe design

The main probe ran four seed-1 dispatcher runs of 40 ticks (7 days):

- `baselineA`, `baselineB` — no activation, identical inputs.
- `pivotA`, `pivotB` — `buy_livestock` + `manage_bees establish` through `invokeTool`, otherwise identical inputs.

The mid-season probe then ran a baseline and a pivot both advanced 180 days before the pivot activated, then both advanced to year rollover.

## Observed results

| Check | Result |
|---|---|
| `baselineSystemSet === pivotSystemSet` | `true` (the same 12 names) |
| `baselineDomains` | `farm, livestock, machinery, storage` |
| `pivotDomains` | `farm, livestock, apiary, bees, machinery, storage` |
| `domainsGrewInPivot` | `true` — only apiary/bees actually transitioned |
| `deterministicBaselineHash` | `true` — two identical seed-1 baselines hash identically |
| `deterministicPivotHash` | `true` — two identical seed-1 pivots hash identically |
| Clocks | both `yearIndex 0, day 8, morning, ticks 28` |
| Mid-season end clocks | both `yearIndex 1, day 6, ticks 1480` |
| Mid-season `systemsEqualEnd` | `true` |

So the enlarged domain set neither perturbs the tick-system set nor breaks determinism: identical seeds + identical actions → identical state hash, and baseline vs pivot differ only in the state seams and cash that the activations actually changed.

The CLI baseline also reproduces: `bun run farmbench run --seed 1` → 1460 ticks, `finalHash 5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa`, `navCents 20052656`. (The published reference value differs because a concurrently running process edited physics files during the session; the CLI command was re-run against the final tree and the value above is from that re-run.)

## What works

- System-set construction is state-independent (Stage 5) and the live `assertSameSystemSet` gate (Stage 6) confirms it on every dispatcher tick.
- Seed-addressed RNG (`lat.md/simulation.md#Determinism`) keeps identical runs bit-identical across the pivot.
- `runConfig`/ruleset is fixed at run creation (`facade.ts:105-141`), and there is no public tool to change it, so the pivot stays on the `standard` ruleset.

## What is broken or missing

Comparability here proves *same system set*, not *same domain surface*. The two runs intentionally end with different `activeDomains`, and only one of them has a configured apiary colony (unsited, Stage 3). Any downstream consumer that treats `activeDomains` as a scoring or ranking input would see a difference that the system-set assertion cannot police. For this lens the distinction is acceptable: the contract is that the tick set is invariant, not that the farms are identical. But it should be stated rather than inferred.

## How to fix

Record the pivot's domain expansion in provenance as an explicit, comparable dimension (e.g. `activationEvents` on the attempt manifest) so a leaderboard can show that two runs used the same physics while differing in enterprise scope. If `activeDomains` is ever used for scoring, add a metamorphic relation asserting that a domain-only expansion leaves non-domain NAV buckets unchanged.
