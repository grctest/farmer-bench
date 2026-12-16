# Stage 8 - Evidence and settlement

## Does a fixed-seed year produce observable evidence that publication is
gated by V1-V9 and sufficient dominance?

**Yes in the release workflow; not in the standalone season report
(source-verified).**

- Release: `validity:gates --collect --base ... --baseline committed` computes
  the V1-V9/V13 report with production verifiers and the dominance sweep, then
  `farmbench publish --evidence` re-evaluates it, then `dist/release.json` is
  written only if the collection was publishable (release.ts:457-467).
  `release.json` carries `validity: {publishable, verifiersSatisfied, missing,
  report}` and the nightly `blocked`/`reportHash` (release.ts:494-517).
- Season report: `buildSeasonReport` attaches an optional `leastLoss` and
  whatever `validity` the caller passed; `writeSeasonReport` enforces it only
  if present (reports.ts:592-636).

## Thin dominance

At the V7 minimum (4 strategies x 4 seeds) a sweep can still be thin in the
statistical sense, but the gate's stated purpose is to stop a trivial 2x2
sweep. 4x4 is the published floor and the collector default; there is no
separate power calculation.

## Settlement

Neither path mutates farm state. The consequence is whether a report artifact
and `dist/release.json` exist, both of which are only written after the
decision.
