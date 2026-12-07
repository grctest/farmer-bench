# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime
**not re-probed** (no dispatcher probe authorized; `bun test`, the check chain, a model provider and the `lat` CLI
were not run).

## What was verified (source-verified)

- Event-time eligibility: `evaluateDisasterAid` checks the event at `lossDay`, not the claim day
  ([[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]] line 365).
- Filing-backed truth: caller lossDay/acres/documents are replaced by the filing and mismatches are `INVALID_LOSS`
  (lines 403-432; [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]] line 136).
- Dedupe: persisted key in `programsState.applications`, second claim -> `ALREADY_FILED`
  ([[src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey]]).
- Settlement: scheduled `grant_payment` settled by
  [[src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight]].
- Canonical hashing has no mutable global cache in the default path
  ([[src/farmbench/core/canonical.ts#canonicalHash]]).
- Both tools are registered in [[src/farmbench/tools/registry.ts]].

## What was NOT verified

- No live run: no claim/disaster event was executed end-to-end, so "reachable/executed/effective" beyond source
  reading is unproven.
- Exact pool arithmetic and payment amounts under a real seed.
- Whether the standard diversified farm opening actually rolls a forage-disaster event in the first year (needs a
  run).

## rg / grep queries used

- `file_disaster_aid_documents|recordAidFiling|aidFilings` over `src/farmbench` (`*.ts`) -> 13 matches.
- `grant_payment` over `src/farmbench` -> 4 matches.
- `disasterAidToolEntries` over `src/farmbench` -> registry import/spread + definition.
- `disaster_aid|disaster_recovery` in `src/farmbench/engine/insurance-engine.ts` -> none (no stacking reconciliation).
- `export function claimNoticeMet` -> [[src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet]].

## Evidence summary

| Claim | Class | Location |
|---|---|---|
| Event-time eligibility | source-verified | disaster-aid.ts:365 |
| Filing overrides caller hints | source-verified | disaster-aid.ts:403-432 |
| Dedupe persists | source-verified | registry/disaster-aid.ts:242 |
| Insurance settles day 365 | source-verified | insurance-night.ts:140 |
| No `aidFilings` invariant | source-verified | invariants.ts:117-203 (grep) |
| Notice clock caller-controlled | source-verified | registry/disaster-aid.ts:112 |

No committed-artifact or runtime-probed evidence was available for this prompt.
