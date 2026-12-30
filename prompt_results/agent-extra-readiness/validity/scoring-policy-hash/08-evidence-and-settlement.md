# 08 — Evidence and settlement: does identity travel with real results?

## Contract

[[lat.md/provenance-integrity.md#Provenance and integrity]] and [[lat.md/scoring.md#NAV and outcomes]] promise that a 365-day scored run carries both NAV bases, a provenance fingerprint over the scoring policy, and that public artifacts cannot leak the seed. [[lat.md/validity.md#Independent verifiers]] requires V1/V3/V9/V13 to fail closed without recomputation.

## End-to-end evidence

| Element | Seed-1 result | Evidence class |
|---|---|---|
| 365-day year completes | scripted farm year: 1,460 ticks, outcome `completed`, terminal 9,068,938c | runtime-probed (CLI) |
| Both bases exist | terminal holding 9,068,938c / forced 6,447,502c | runtime-probed |
| Policy identity is recomputable | hash `17d63881...` reconstructs exactly, version v4, both haircuts bound | runtime-probed (probe-01/04) |
| Sealed record binds identity | verified once schema-valid | runtime-probed (probe-03) |
| Tampering detected | all 7 mutations throw | runtime-probed (probe-03) |
| Seed leak rejected and V12 blocks | yes, V12 `pass:false` | runtime-probed (probe-05) |
| Production attempt produces a sealed card | **no** — `executeAttempt` throws `AttemptHarnessFailure` on `createRunResultRecord` | runtime-probed (probe-06) |
| Agent can see scoring identity | **no** — tools omit hash/version/haircuts | runtime-probed (probe-01) |
| Agent NAV matches scored NAV | **no** — 22,102,280c vs 22,143,014c | runtime-probed (probe-01) |

## Verdict

The hash is **not cosmetic** — it is a real policy identity, bound into provenance, tamper-evident, and version-sensitive, and the seed-disclosure assertion is live and blocking. But the loop is **blocked at the seam that matters**: a real seeded attempt cannot be sealed because `NavBreakdownSchema` rejects two NAV buckets that `scoreFarmRun` emits. Until that is fixed, no provenance-fingerprinted result exists to verify, so the scoring-identity guarantee cannot be observed end-to-end; the agent also cannot see the identity through its tools.

## Settlement and evidence status

- `verifySealedRunResultRecord` works in isolation.
- `assertPublicArtifactDisclosesNoSeed` works in isolation and via V12.
- `finishManagedRun` / `failManagedRun` / `persistManagedRunResult` all route through `createRunResultRecord` and therefore fail on real scores.
- The deterministic `farmbench run --driver scripted_farm_year` path writes manifest + archive but does not create a result record at all; `persistScoredRun` (`src/farmbench/cli/commands/run.ts`) has no provenance step. A `--driver ai` season uses `executeAttempt` and hits the schema failure.

## Fix priority

1. Add `fieldTileNavCents` and `npcCapacityAdjustmentCents` to `NavBreakdownSchema` (blocker).
2. Surface scoring identity + authoritative NAV through public tools.
3. Reject stale `provenance.scoringHash` at card ingest.

