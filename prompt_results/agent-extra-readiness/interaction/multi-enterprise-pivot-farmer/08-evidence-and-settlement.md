# 08 — Evidence and settlement

**Question:** does the fixed-seed probe show domain growth, a fixed system set and a clean
re-baseline at settlement, or is the pivot cosmetic?

## What works (runtime-probed, seed `"1"`)

- Single deterministic run (`/tmp/probe-pivot-full.seed1.ts`) performs: pre-pivot observation →
  baseline `record_farm_plan` → four concrete pivot tools → post-pivot observation → amended
  `record_farm_plan` → 9 `end_phase` + 3 reflection `end_day` calls (day 1 morning → day 4
  afternoon, tick 13).
- Observed at the end:
  - `domains` grew from `farm, livestock, machinery, storage` to
    `farm, livestock, apiary, bees, machinery, storage`;
  - `systems` stayed the identical 13 names throughout (fixed system set);
  - `get_farm_plan_status.current` is `FARMPLAN-0-2` (revision 1, supersedes `FARMPLAN-0-1`);
  - `assertStateInvariants` PASS;
  - final state hash `d86dd27bb3219023726edc9db674bbadc77005c435cf1fef0bec988a462a4a46`.
- A second run of the same script produced the same hash, confirming determinism.
- The `record_farm_plan` amendment is a real state settlement (hash changed `cf912c57…` →
  `2e907dab…`), not a notice-only result.

## Year-scale evidence and settlement caveat

A full 365-day live dispatcher year was **not** run — the committed tick bench
(`realism/bench/bench.json`, seed `1`) reports 1,460 ticks at 2,407,857.72 ms (~40 min), so a live
365-day dispatcher season with a mid-season pivot is impractical in this environment. Year-scale
evidence comes from the committed seed-1 artifacts:

- `docs/reference/scripted-year-baseline.json` seed `1`: `days: 365`, `outcome: "completed"`,
  `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`,
  `finalHash: "362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b"`.

That establishes a fixed-seed year is deterministic but does **not** exercise mid-season domain
activation; the pivot evidence is therefore live but shorter-horizon (four simulated days). The
probe advanced through night closes (which run the full invariant gate), so the settlement path
for the pivot state was exercised, not spoofed.

## Is the pivot cosmetic?

No. The pivot is live in state, domain derivation, capability reporting, tick invariance, and
plan re-baselining. The only gaps are observability (F1) and the absent land domain (F2).

## Evidence

- `runtime-probed`: `/tmp/probe-pivot-full.seed1.ts`,
  `/tmp/probe-pivot-availability.seed1.ts`, `/tmp/probe-pivot-rebaseline.seed1.ts` (seed `"1"`).
- `reference-artifact`: `docs/reference/scripted-year-baseline.json`,
  `realism/bench/bench.json`.
- Commands and observed outputs: [verification.md](verification.md).

