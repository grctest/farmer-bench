# Stage 7 - Profitability-floor probe

Try an unprofitable reference year; confirm no floor rejects it, and that publication is a script, not a public tool.

## Probe

The committed reference year is already the unprofitable case: seeds 1-3 have `profitCents` of -23,045,970 / -27,508,202 / -16,597,981 with `profitable: false` (`docs/reference/scripted-year-baseline.json`). The checker has no aggregate-profit condition; the only floor is `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`check-reference-year.ts:26`) applied per attempt as a *claim-consistency* rule (`:159-173`):

- `profitable: true` with `profitCents < 1` -> problem.
- `profitable: false` with `profitCents >= 1` -> problem (under-reported profitability).
- `profitable: false` with negative profit -> accepted.

So an unprofitable year passes; a year claiming a profit below one cent fails; a profitable year published as unprofitable fails. There is no floor that requires profit.

## Publication surface

- `reference:check` is a package script (`package.json:34`) and a `RELEASE_COMMANDS` step (`scripts/release.ts:186-190`, after validity/publish/nightly). It gates release by exit code, and is also in the aggregate `check` chain (`package.json:15`).
- `farmbench` exposes no reference or publish-artifact command; `publish` is a dry run (`src/farmbench/cli.ts:287-299`).

## What works

The floor semantics match the docs exactly: it polices honesty of the `profitable` flag, not profitability. An unprofitable 365-day reference is accepted and the release step can pass.

## What is broken or missing for an agent

1. There is no public tool for regenerating or checking the reference year; an agent must shell out to `bun run` scripts, which are not part of the tool surface.
2. `PUBLISHED_PROFITABILITY_FLOOR_CENTS` is duplicated in a test (`tests/unit/consequence-economics-calibration.test.ts:47`) rather than imported (importing the script would execute it), so the two can drift.
3. The reference-year verdict is a separate release step, not part of the V-gate report (stage 8).

## How to fix

- Move the check logic into an importable module (e.g. `scripts/reference-year-check.ts` with a `main()` guard) so the floor constant is shared with the test.
- Optionally expose `farmbench reference check|emit` as CLI commands.

## Evidence class

Source-verified + committed artifact. Runtime not re-probed.
