# Determinism and comparability guard audit — index

Read-only audit of the seeded reproducibility contract. Role: benchmark engineer auditing reproducibility, using deterministic drivers and fixed seeds only; no live provider invoked. Nothing was edited.

## Evidence legend

- **source-verified** — checked against current code/docs.
- **runtime-probed** — command actually run; command and output quoted.
- **not run** — no claim made.

## Steps

1. [Stream inventory](step-1-stream-inventory.md) — `RNG_STREAMS` and bypasses.
2. [Draw addressing](step-2-draw-addressing.md) — seed/stream/day/phase/index framing.
3. [Dated occurrences](step-3-dated-occurrences.md) — **two-run comparison table** (weather, buyers/bids, events).
4. [Order stability](step-4-order-stability.md) — canonical order, night finance, code-unit sorting.
5. [Ruleset isolation](step-5-ruleset-isolation.md) — standard-vs-realism hash isolation.
6. [Validation](step-6-validation.md) — repeated seed, reference,golden, determinism tests.

[Findings and exact fixes](findings-and-fixes.md).

## Verdict

**PARTIAL / core contract holds with two seams**: repeated seed-1 probes produced byte-identical weather, market prices, event draws and canonical hashes (runtime-probed). Two gaps remain: a locale-dependent `localeCompare` tie-break in a function named `rankVarietiesCanonical` that feeds agent-visible tool payloads, and a non-deterministic default CLI seed (`randomUUID`). `bun run check` is red for unrelated file-size/cycle reasons.

## Safety note

All probes used seed `1` and in-process engine functions; no `ai` driver and no live model provider was invoked. Probe data directories were directed to `/tmp/opencode/farmbench-probe-data`, never the repository.
