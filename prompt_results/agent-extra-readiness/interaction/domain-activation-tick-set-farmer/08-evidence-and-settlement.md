# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that domains grow while the tick-system set never changes, or is the capability check cosmetic?

## Full-year probe (from opening activation)

`probes/probe.ts` created a seed-1 session, drove the three activations at day 1, then called `advance_one_day` 365 times through the dispatcher. The year completed cleanly (`advanceNote:null`, no bankruptcy stop):

| Field | Observed |
|---|---|
| Clock | `yearIndex 1, day 1, morning, ticks 1460` |
| Domains at start / mid (day 180) / end | `farm, livestock, apiary, bees, machinery, storage` at all three |
| System set at start / end | identical 12-name set; `systemsIdentical:true` |
| `assertSameSystemSet` at end | no throw |
| `assertDomainCapabilities` at end | no throw |
| Cash | 9,165,000 → 8,404,435 (real settlement of the purchases and the year's obligations) |
| State hash | `fdaf3ffd…` at start → `5bcb4534…` at end (state genuinely advanced) |

## Mid-season probe (the persona's actual sequence)

`probes/probe-midseason.ts` advanced two seed-1 runs 180 days, established an apiary in the pivot at day 181, added a second enterprise, and advanced both through year rollover:

| Checkpoint | Domains | System set vs baseline |
|---|---|---|
| Day 181, before activation | `farm, livestock, machinery, storage` (both runs) | equal |
| Day 181, after `manage_bees establish` | `farm, livestock, apiary, bees, machinery, storage` | equal, no assertion throw |
| Day 181, after second enterprise (`buy_machine` OK) | unchanged from previous row | equal, no assertion throw |
| Year end (ticks 1480) | pivot keeps `apiary, bees`; baseline does not | equal, no assertion throw |

This is the observable evidence the lens asks for: **the domain set grew by exactly the seams the tools wrote, and the tick-system set never changed.** The cash difference at year end (pivot 8,944,590 vs baseline 9,182,820) is the settled cost of the hive and machine, confirming the activations were economic events rather than flags.

## Is the capability check cosmetic?

Yes, in its current form. The evidence chain:

- `assertDomainCapabilities` is called at `createRun` (`facade.ts:155`), `restoreRun` (`:211`) and Night/validate `endPhase` (`:271`) — real boundaries — but never throws in opening, after any activation, mid-season, or at year end (`gateThrows:false` at every checkpoint). Stage 3 shows why: the failure condition is unsatisfiable because `enabled` and `present` derive from the same state predicates.
- The new apiary colony is reported as a present capability while `placementConfigured:false` (`results-midseason.json`), so the "capability" map does not describe a configured domain.
- `buildObservation` repeats the same dead predicate for its `domain:X is not configured` alert (`observe.ts:1987-1995`), so the agent is never warned either.

Consequently the guarantee that actually holds — fixed tick set — is carried entirely by `systems.ts` / `tick.ts` construction and assertion (Stages 5–6), not by capability validation. The capability gate contributes no enforcement to the season.

## What works

- A full 1460-tick seed-1 year completes through the public dispatcher after mid-season activation.
- Domain growth and system-set invariance are both observable in state and in the probe JSON; determinism holds (Stage 7).
- Activations settle real cash and create real entities (Stage 4).

## What is broken or missing

1. The capability gate is cosmetic; see Stage 3 and finding H1.
2. Domain expansion is visible only as a category-list diff, with no activation event for already-active categories; see Stages 2 and 4 and finding M2.
3. The agent's opportunity guidance omits the only category-growing activation until after it has happened; see Stage 1 and finding M1.

## How to fix

Implement the Stage 3 fix (independent activation stamp + per-domain configuration predicate + negative test), then re-run these two probes and assert that a deliberately misconfigured activated domain throws at the Night `endPhase` boundary and emits the observation alert. That converts the capability check from cosmetic to load-bearing without touching the already-correct system-set construction path.
