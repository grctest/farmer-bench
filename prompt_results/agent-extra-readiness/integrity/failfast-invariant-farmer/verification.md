# Verification

## What was verified

- Hub entry point and full delegation order: `invariants.ts:117-203`.
- Live callers of `assertStateInvariants`: `dispatcher.ts:1520`,
  `facade.ts:218,278,337`, `tick.ts:117`, `snapshot-storage.ts:344`,
  `run-manifest.ts:84`, `verify-run.ts:28`, `effects.ts:115`,
  `scheduler/index.ts:1460`, `scenario.ts:826`.
- `assertSummaryInvariants` caller: `tick.ts:109-115`, gated by
  `FARMBENCH_VALIDATE_SUMMARY`.
- Canonical envelope helpers: no production caller (grep over
  `src/farmbench` matches only `model-canonical.ts` and `authority-map.ts`).
- Persisted read path: `parsePersistedState` → digest → hub
  (`snapshot-storage.ts:328-349`).
- Fail-fast conversion to a tool rejection: `dispatcher.ts:1518-1535`.

## What was not verified

- A fixed-seed 365-day run and any dispatcher probe: **not re-probed** (no
  execution authorized).
- Whether every one of the ~70 delegated validators is individually correct.
- Economic profitability of a season.

## rg / grep queries used

- `assertStateInvariants|assertSummaryInvariants` over `src/farmbench/**/*.ts`.
- `toCanonical|parseCanonicalEnvelope|roundTripCanonical|encodeCanonical|hashCanonical`.
- `assertLedgerBalanced|accountBalanceCents`.
- `uniqueNoticeId|stableNoticeId|nextSequenceNumber|uniquePrefixedId|nextSequenceAfter`.
- `assertSafeInteger|assertNonNegativeInteger`.
- `length \+ 1|length\+1|\.length \+ 1`.

## Evidence summary

| Claim | Evidence | Class |
| --- | --- | --- |
| Hub gates tool commits | `dispatcher.ts:1518-1535` | source-verified |
| Hub gates Night close | `facade.ts:333-338` | source-verified |
| Hub gates persisted reads | `snapshot-storage.ts:343-348` | source-verified |
| Summary tier dormant by default | `tick.ts:17-18,109-115` | source-verified |
| Typed envelope unwired | grep + `canonical.ts` | source-verified |
| 365-day runtime behaviour | not run | not re-probed |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Enhancement pass

- **Re-verified against current source**: hub entry and delegation (`invariants.ts:117-203`, summary tier `:206-219`); tool boundary (`dispatcher.ts:1518-1535`); Night cadence (`facade.ts:333-339`, `tick.ts:116-118`); summary gate (`tick.ts:17-18,109-115`); persisted read (`snapshot-storage.ts:328-350`); canonical codec and its internal-only callers (`canonical.ts:17-67`, `model-canonical.ts:49-77`); authority classification (`authority-map.ts:119-126`).
- **Could not re-verify**: no fixed-seed 365-day run, no dispatcher probe, no `bun test`, no provider, no lat CLI. Runtime **not re-probed**.
- **Queries used**: grep `toCanonical|parseCanonicalEnvelope`, `roundTripCanonical|encodeCanonical|hashCanonical`, `toModelCanonical|encodeModel|hashModel|roundTripModel`, `clock.day|DAYS_PER_CROP_YEAR`; reads of `tick.ts`, `facade.ts` (runTick region), `dispatcher.ts:1500-1535`, `snapshot-storage.ts:315-350`, `canonical.ts`, `model-canonical.ts`, `authority-map.ts:110-139`.
- **Evidence classes**: all enhancement claims source-verified; no new committed-artifact or runtime-probed claims.
