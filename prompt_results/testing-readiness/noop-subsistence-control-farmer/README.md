# No-op / subsistence control farmer - testing-readiness record

Prompt: `prompts/testing_prompts/10-noop-subsistence-control-farmer.md` (file 10 of 15).

## Scenario

- Fixed seed: `1`; one crop year; the agent only calls `end_phase`, `end_day`, `reflect` or sleeps.
- Two forms: `farmbench run --seed 1` (default `noop_loop` driver) and a manual public-tool no-op session.
- Evidence labels: **source-verified** (read this session), **committed-artifact** (reference JSON), **historical** (`CHANGELOG.md`). No **runtime probe**: FarmBench requires Bun and this environment has only Node, so the no-op year was not executed.

## Documents

| Document | Covers |
|---|---|
| [phase-clock-and-night.md](phase-clock-and-night.md) | phase commits, tick order/invariants, Night settlement, upkeep debt |
| [score-floor-and-bankruptcy.md](score-floor-and-bankruptcy.md) | bankruptcy consistency, dual-basis score floor, persistence, idle observation |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

The no-op path is a genuine determinism baseline: it advances through the same tick and invariant machinery as an active run, settles Night obligations with once-keyed postings, and scores on both NAV bases with bankruptcy authoritative. The only soft spot is that the published no-op band allows a terminal NAV up to 1.5x opening, so it is not a strict score floor.
