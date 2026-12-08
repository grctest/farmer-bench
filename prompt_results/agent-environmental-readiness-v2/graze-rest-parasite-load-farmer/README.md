# Graze-rest parasite-load farmer — agentic readiness audit

Narrow environmental lens: graze days build paddock parasite load, rest days decay it,
and the tracked load must reach herd health to be a real force.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime "not re-probed" (no dispatcher probe authorized).

## Overall verdict

**Partially functional.** The central loop is live: paddock parasite load is persisted by
grazing, validated, published in observation, and consumed each Night by the herd tick as
an intake/yield/gain haircut, a health penalty and a small mortality share. The prompt's
"suspected dead seam" (load never read by the herd tick) is **not** current: it is read at
`src/farmbench/engine/livestock-tick.ts:840` and priced at `:862-941`.

Two gaps keep the farmer's control loop from being effective: a drench does not reduce the
persisted paddock load that drives the consequence, and the Night rest clock does not decay
parasite load (only the explicit rotation-rest path does). So an agent can graze load up
and see real cost, but cannot manage it down through the drench it is told to use.

## Enhancement pass (enh-006)

Verdict: **Partially functional -> Partially functional** (unchanged). Re-derivation
in current source confirmed the drench, Night-rest and readout gaps and found one
further Medium gap: cover-crop grazing accumulates `coverGrazingPaddock.parasiteLoad`
but `parasiteLoadForHerd` never reads it, so that graze path has no health reach.
Counts: 4 confirmed, 1 corrected, 0 invalidated, 3 new findings. Runtime not
re-probed (seed 42, current ruleset, "standard diversified farm", 365 days).

## Technical vs economic result

- Technical: accumulation, persistence, readout and health reach are source-verified.
  Decay is only reachable through `rotate_pasture`/`restPaddockGrowth`, not Night rest.
- Economic: load does move intake, gain, health and a (tiny) mortality term, so a
  fixed-seed season would price heavy grazing. The drench leg does not relieve it, so the
  "rest plus drench" counterfactual is weaker than documented. Not runtime-probed.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2. Accumulation | [stage-2-accumulation.md](stage-2-accumulation.md) | Functional |
| 3. Decay | [stage-3-decay.md](stage-3-decay.md) | Partially functional |
| 4. Health reach | [stage-4-health-reach.md](stage-4-health-reach.md) | Functional |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Partially functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High, 2 Medium, 3 Low
(original) -> 0 Critical, 0 High, 3 Medium, 5 Low (enhanced).

## Verification

See [verification.md](verification.md) for queries, evidence and what was not verified.
