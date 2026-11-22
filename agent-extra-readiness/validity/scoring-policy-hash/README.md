# Audit index — the scoring-policy-hash farmer

Scope: whether scoring identity is live, observable and correctly bound into sealed result provenance, and whether public artifacts keep seeds out. This audits that narrow systems slice of FarmBench, not general farm profitability or the farmer's home life.

Persona: an AI agent playing a fixed `--seed 1` season through the public tool surface (CLI dispatcher run, scripted driver run, `farmbench season`), then an operator/harness that calls `verifySealedRunResultRecord` on a deliberately tampered sealed record and `assertPublicArtifactDisclosesNoSeed` on a public artifact. No model provider was invoked.

## Grounding

Design docs read (non-test `lat.md/**` plus root `README.md`), with emphasis on `lat.md/provenance-integrity.md#Canonical hashing` and `#Manifest and result sealing`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/validity.md#Independent verifiers`, plus `lat.md/validity-evidence.md`, `lat.md/runner-internals.md`, `lat.md/runner-scripts.md`, `lat.md/season-workflows.md`, `lat.md/persistence-formats.md`, `lat.md/architecture.md`, `lat.md/simulation.md`, `lat.md/cli-and-operations.md`, `lat.md/public-api.md`, `lat.md/design-decisions.md`, `lat.md/tools.md`.

## Method and reproducibility

The workspace filesystem intermittently returned `EIO`; probes were executed against a byte-identical isolated snapshot at `/var/tmp/fbscoringaudit/repo` built from the repository files with retrying I/O. Commands:

```
bun src/farmbench/cli.ts --help
bun src/farmbench/cli.ts run --seed 1
bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1
bun src/farmbench/cli.ts season --season audit-season --provider mock --model mock-model --seed 1 --days 365 --report <path>
bun src/farmbench/cli.ts verify-run <run-dir>
bun .audit-harness.ts        # tamper + seed-disclosure probes via public runner/results API
bun .audit-harness2.ts       # policy-hash composition/version/haircut binding + validator-side tamper
```

Harness code is retained at `/var/tmp/fbscoringaudit/repo/.audit-harness.ts` and `.audit-harness2.ts`; raw outputs at `/var/tmp/fbscoringaudit/harness.out`, `harness2.out`, `probe-scripted.json`.

## Verdict in one line

Scoring identity is **live and observable** (the `--seed 1` season writes a sealed v2 record whose `scoringHash` equals the authoritative `SCORING_POLICY_HASH`), but the seal is **self-consistent rather than anchored**: verification accepts a record whose scoring hash was swapped and whose fingerprint was recomputed, and seed-disclosure enforcement is not wired into the production release path.

## Documents

1. [01-orientation.md](01-orientation.md) — stage 1: what the agent can see about scoring identity.
2. [02-scoring-run.md](02-scoring-run.md) — stage 2: `--seed 1` seasons and authoritative scoring.
3. [03-policy-identity.md](03-policy-identity.md) — stage 3: hash composition of version + both haircut tables.
4. [04-seal.md](04-seal.md) — stage 4: provenance → fingerprint → sealed result, with live caller chains.
5. [05-tamper-probe.md](05-tamper-probe.md) — stage 5: tamper-detection probe results.
6. [06-version-binding.md](06-version-binding.md) — stage 6: version change propagation without a runtime knob.
7. [07-seed-disclosure-probe.md](07-seed-disclosure-probe.md) — stage 7: public-artifact seed leak probes.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — stage 8: 365-day evidence and whether the hash is cosmetic.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Headline probe results

| Probe | Observed |
|---|---|
| `run --seed 1` | 1460 steps, `finalHash=718082a3…`, `navCents=21175513` |
| `run --driver scripted_farm_year --seed 1` | `finalHash=d10cbf01…`, `navCents=18909506`, `profitCents=-7676494`, `outcome=completed`, 1 harvested/sold lot, 364 egg lots |
| `season … --seed 1 --days 365` | sealed v2 result with `scoringHash=0931dc2f…`, `provenanceFingerprint=eac9926…` |
| `VERIFY_TAMPER_SCORING_HASH` | REJECTED (fingerprint mismatch) |
| `VERIFY_RECOMPUTED_FINGERPRINT_SCORING_TAMPER` | **ACCEPTED** |
| `VALIDATE_RECOMPUTED_HASH_TAMPER` | **ACCEPTED** |
| `SEED_DISCLOSURE_PRIVATE_KEY` / `..._VALUE_UNDER_PUBLIC_KEY` | REJECTED |
| `SEED_DISCLOSURE_SHORT_SEED_1` (`schemaVersion: 1`) | **REJECTED — false positive** |
| `SEED_LEAK_NO_SEED_LIST` | **ACCEPTED — seed value not scanned** |
