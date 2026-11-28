# Stage 8 — Evidence and settlement

A fixed-seed 365-day year must produce observable evidence that publication is gated.

## What works

`scripts/validity-gates.ts#runCollection` writes a complete evidence report (`--out`) including `report`, `verifierResults`, `publishable`, `missing` and `baselineGate`; `RELEASE_COMMANDS` runs validity gates before golden tests and stops on the first nonzero step (`release.ts:176-185`), recording `blockedBy` in `dist/release.json`.

## What is broken or missing for an AI agent

The self-check exit bit omits `release.publishable` (stage 4), and the collector output cannot be fed directly to `publish` (stage 2). A season run therefore does not by itself produce a publishable decision an agent can act on.

## How to fix it

Wire both fixes and add an end-to-end test: run a seeded season, collect evidence, publish with verifiers → allowed; null one verifier → refused with exit 2.

## Evidence

[source-verified] `validity-gates.ts:581-607`; `release.ts:170-198`. [runtime-probed] CLI probes.
