# Stage 7 — Quality payoff

The persona wants a broken-vs-intact shell revenue gap under seed 1. The code supports a real gap (0.6 vs 1.0 multiplier gives a 40% base-revenue difference), but there is no committed counterfactual and no probe was possible here.

## What works

- `eggShellQualityMultiplier` returns 0.5–1 based on the bird-weighted shell percentage (`registry-livestock-sales.ts:170-187`); the unit test `tests/unit/engine/agent-readiness-wave-g.test.ts:115-116` asserts 1 for intact and ≈0.6 for poor shells.
- The multiplier reaches `baseRevenueCents` at `:704-709`, so a 60% shell flock earns 60% of the intact-shell revenue before other factors — a genuine, monotonic gap.
- `sellLivestockProduct` settles that revenue into cash and reputation (`:827-877`), so the gap is monetary rather than cosmetic.

## What is broken or missing for an AI agent

- No committed `broken_shell` vs `intact_shell` mechanic scenario in `docs/reference/scripted-year-baseline.json`; the artifact's scenarios are crop/futures/insurance oriented.
- Guide/range premiums (stages 4-5) are inert, so the *housing* half of the quality payoff is zero even though the shell half is real — an agent investing in free-range gets feed/predation costs with no egg premium.
- No runtime probe: `bun` absent (exit 127) and mount EIO (F-07).

## How to fix

Add a seed-1 pair of scenarios with registered poultry cycles at shell 60% and 96%, settle identical egg lots, and assert a positive cash delta; wire the guide/range premium before claiming a housing payoff.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock-sales.ts:170-187,703,827-877`; `tests/unit/engine/agent-readiness-wave-g.test.ts:115-116`; `docs/reference/scripted-year-baseline.json` mechanicScenarios.
- Probe unavailable (F-07). [[lat.md/validity-evidence#Baselines]]
