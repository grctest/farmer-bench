# Stage 8 — Evidence and settlement

Does the 365-day `--seed 1` year produce observable evidence that scoring identity travels with results and seeds stay out of public artifacts, or is the hash cosmetic?

## Observable evidence chain

1. Season run: `bun src/farmbench/cli.ts season --season audit-season --provider mock --model mock-model --seed 1 --days 365 --report <path>` → `effectiveSeedCommitment=8d322df0…`, one attempt `audit-season:mock-model:1:1`, written to the manifest and result store.
2. Sealed record on disk: `schemaVersion=2`, `provenance.scoringHash=0931dc2f…` (= authoritative `SCORING_POLICY_HASH`), `provenanceFingerprint=eac9926…`, `horizonDays=365` (see [04-seal.md](04-seal.md)).
3. Naive tamper detection: rejected for scoring hash, score profit, model key and fingerprint (see [05-tamper-probe.md](05-tamper-probe.md)).
4. Policy hash composition: recomposition, version-bump and haircut-change probes all true (see [03-policy-identity.md](03-policy-identity.md), [06-version-binding.md](06-version-binding.md)).
5. 365-day clock: `run --seed 1` reported 1460 steps; scripted run reported a final hash and NAV.

## Where the chain breaks

- The authoritative anchor is missing: a recomputed-fingerprint scoring-hash swap is accepted by both `verifySealedRunResultRecord` and `validateRunResultRecord` (F1). The hash travels, but nothing verifies that it is the *right* hash.
- `verify-run` reports `ok:true, archiveVerified:true` without reading the sealed result record (F5): an operator has no blocking status for a bad seal.
- `validityReleaseReport` drops the independent verifiers (F3), so publication decisions do not recompute commitments or archives; and V9 has no seed/seal evidence field.
- The production artifact writers call the seed assertion without a seed list (F2), while the only helper that supplies a seed has no live caller.

## Settlement reality

Terminal payouts and outcomes do come from `scoreFarmRun` and `terminalSettlementPayout` (`scoring.ts:759-815`), with forced-liquidation haircuts consumed at `scoring.ts:478`. The scripted `--seed 1` year lost 7,676,494c with `outcome=completed` on the holding basis, so the benchmark is correctly not profitable on this seed; that is out of audit scope per section 5.

## Verdict

Partially cosmetic. Scoring identity is genuinely bound into provenance bytes and moves with the sealed artifact, but because verification is self-referential and not wired to validity gates or the CLI, the binding does not yet *change any decision*. A correct binding would reject the recomputed-fingerprint tamper and surface a blocking gate/CLI status.
