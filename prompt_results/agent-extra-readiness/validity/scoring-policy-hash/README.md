# Scoring-policy-hash farmer — readiness audit index

Scope: **scoring identity is bound into sealed result provenance, and public artifacts must not disclose seeds.** Persona: an agent running a fixed `--seed 1` season, sealing the result, then probing `verifySealedRunResultRecord` with a tampered record and `assertPublicArtifactDisclosesNoSeed` with a public artifact. No source constant was edited and no runtime haircut knob was requested. Verdict: **MOSTLY WORKS — hash binding and tamper detection are live; seed-disclosure enforcement has a real hole in the shipped publication paths.**

Evidence legend: **[S]** source-verified; **[R]** runtime-probed. Probe artifacts: `/tmp/opencode/fb023/probe.out`, `/tmp/opencode/fb023/selfcheck.json`. Bun: `/workspace/.bun/bin/bun`; data dir `/tmp/opencode/fb023/data`.

## Probe results (runtime-probed)

| Probe | Call | Observed |
|---|---|---|
| Policy hash | `SCORING_POLICY_HASH` | `41502674b1aa0926adc624a52011a2cf8e31eedb37ba3f155942cb49bd020c2b`; version `farmbench-scoring-v3`; 19 forced haircut buckets |
| Hash composition | recompute `canonicalHash({version,forcedHaircuts,holdingHaircuts,outcomeBasis,qualityBasis})` | `hashRecomputeMatches: true` — both haircut tables + version bound |
| Seal | `createSealedRunResultRecord` → `verifySealedRunResultRecord` | clean fingerprint `7e0cde8c…`; tampered `scoringHash` → `provenance fingerprint does not match`; tampered `profitCents` → `score profit is inconsistent`; tampered `provider` → `provenance does not belong to this run` |
| Seed leak, private key | `assertPublicArtifactDisclosesNoSeed({seed:'operator-seed'},['operator-seed'])` | throws `public artifact contains private artifact fields` |
| Seed leak, value under benign key | `assertPublicArtifactDisclosesNoSeed({note:'seed s3cr3t-seed-42'})` (default seeds) | **no throw** |
| Disclosure helpers | caller grep | `assertSeedDisclosure`, `promptParityGate` used only in tests; `promptParityGate([],[])` → `pass:true` |

## Stage documents

1. [Orientation](01-orientation.md) — hashing, scoring and verifier docs.
2. [Scoring run](02-scoring-run.md) — NAV/outcomes from `scoreFarmRun`.
3. [Policy identity](03-policy-identity.md) — `SCORING_POLICY_HASH` composition.
4. [Seal](04-seal.md) — `resultProvenanceFingerprint`.
5. [Tamper probe](05-tamper-probe.md) — `verifySealedRunResultRecord`.
6. [Version binding](06-version-binding.md) — version change vs sealed identity.
7. [Seed-disclosure probe](07-seed-disclosure-probe.md) — `assertPublicArtifactDisclosesNoSeed`.
8. [Evidence and settlement](08-evidence-and-settlement.md) — observable identity and seed hygiene.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High [S/R]** — `writeLeaderboard` and `writeSeasonReport` call `assertPublicArtifactDisclosesNoSeed` with no `seeds` argument; a raw seed string under a benign key passes (probe: no throw).
2. **Medium [S]** — no runtime check compares a sealed record's `scoringHash` to the *current* `SCORING_POLICY_HASH`; verification only proves self-consistency, so an older-policy seal still verifies.
3. **Medium [S]** — `assertSeedDisclosure` and `promptParityGate` have zero production callers (tests only), and empty transcripts pass parity.

## Documentation grounding

Read all non-test `lat.md/*.md` plus root `README.md`. Anchors: `lat.md/provenance-integrity.md#Canonical hashing:9-15`, `#Manifest and result sealing:25-31`, `lat.md/scoring.md#NAV and outcomes:9-21`, `lat.md/validity.md#Independent verifiers:43-47`, `lat.md/design-decisions#Hash order:35-41`, `lat.md/public-api.md#Tool envelopes:17-23`.
