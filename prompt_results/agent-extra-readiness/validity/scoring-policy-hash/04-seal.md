# 04 — Seal: does the sealed result carry the scoring identity?

## Contract

[[lat.md/provenance-integrity.md#Manifest and result sealing]] says a sealed card carries `sealVersion: 2`; its fingerprint binds provenance plus runId, seasonId, score, usage, failure class and ranking exclusion, so a provenance-only seal fails closed. `src/farmbench/runner/results.ts#resultProvenanceFingerprint` hashes validated provenance; `src/farmbench/runner/results.ts#createSealedRunResultRecord` computes `sealedResultFingerprint` under `farmbench-sealed-result-v2`.

## Source trace

- `buildResultProvenance` accepts `scoringHash` (required `Type.String({minLength: 1})`) and `buildAttemptProvenance` fills it from `SCORING_POLICY_HASH`.
- `resultProvenanceFingerprint` calls `canonicalHash(validateResultProvenance(provenance))`, so `scoringHash` is inside the provenance-only digest.
- `createSealedRunResultRecord` stores the full validated provenance and sets `provenanceFingerprint = sealedResultFingerprint(sealedCore)`; altering `provenance.scoringHash` invalidates the seal.
- `portableProvenanceFields` adds live `SCORING_POLICY_HASH` outside the scored core, so the portable digest also binds identity.

## Runtime evidence (`probe-03-seal-and-tamper.seed1.ts`)

With a schema-valid score (see the blocker below), `createSealedRunResultRecord` produces:

- `schemaVersion: 2`, `sealVersion: 2`
- `provenance.scoringHash == SCORING_POLICY_HASH` (`scoringHashEqualsLivePolicy = true`)
- `provenanceFingerprint = 09672e70b1ce992785337e0ae54a088b1f39adea69ab7befb26997fd3defda01`
- sealed fingerprint differs from the provenance-only fingerprint (`sealedFingerprintDiffersFromProvenanceOnly = true`)
- the untouched record passes `verifySealedRunResultRecord`

## BLOCKING defect — real seeded runs cannot be sealed

`scoreFarmRun` returns `NavBreakdown` objects that include two audit fields:

- `fieldTileNavCents` (always emitted, inside `structures`)
- `npcCapacityAdjustmentCents` (emitted by `computeNav` and set non-zero by `scoreFarmRun`'s terminal occupancy adjustment)

`NavBreakdownSchema` in `src/farmbench/runner/results.ts` (with `additionalProperties: false`) declares neither. Every real seeded score therefore fails `createRunResultRecord`:

```
Invalid run result record: /score/opening must NOT have additional properties;
/score/opening must NOT have additional properties; ... (both fields in opening, terminal and all four basis views)
```

Observed:

- `probe-03` `rawScoreSealable`: throws the above when sealing the raw `scoreFarmRun` output.
- `probe-06-production-attempt.seed1.ts`: one real `executeAttempt` with `MockProvider` and seed 1 throws `AttemptHarnessFailure` with the same cause. Because `finishManagedRun` → `persistManagedRunResult` → `createRunResultRecord` throws, the production attempt path cannot write a sealed card.
- `bun -e` check: `createManagedRun` + `finishManagedRun` with seed 1 throws the same TypeError.

The probe then strips only the unschema'd buckets (leaving `npc` when non-zero, so totals reconcile) to continue exercising the seal and tamper checks.

## What works

- The sealing functions correctly bind provenance and scoring identity once given a schema-valid score.
- `verifySealedRunResultRecord` and `resultProvenanceFingerprint` are live and correct.

## Fix

Add the two missing optional buckets to `NavBreakdownSchema` in `src/farmbench/runner/results.ts`:

```ts
fieldTileNavCents: Type.Optional(MoneySchema),
npcCapacityAdjustmentCents: Type.Optional(MoneySchema),
```

`npcCapacityAdjustmentCents` must remain included in NAV reconciliation (it is in `navAssetTotalCents`); `fieldTileNavCents` is an audit alias inside `structures` and must not be double-counted. Add a regression test that seals a raw `scoreFarmRun` output on seed 1 through `finishManagedRun`.

