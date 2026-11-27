# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that scoring identity travels with results and seeds stay out of public artifacts?

**What works [S/R].** The sealed identity is concrete and reproducible: `SCORING_POLICY_HASH` probe value `41502674…`, fingerprint `7e0cde8c…` on a sealed record, and three tamper classes all rejected. `assertPublicArtifactDisclosesNoSeed` is invoked on both published artifacts (`results.ts:1246`, `reports.ts:296`), so key-name hygiene is observable. `lat.md/provenance-integrity.md#Cross-linking:41-47` ties rules/catalog/scoring/engine hashes through `ResultProvenanceSchema`.

**What is broken [S/R].** Evidence completeness is not enforced: (1) no gate compares the sealed `scoringHash` to the current policy (stages 3/6); (2) seed-value scanning is disabled in both publication paths (stage 7); (3) `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:38` and `#promptParityGate:89` have zero production callers (tests only) — caller grep found none in `src/` runtime or `scripts/`; runtime probe `promptParityGate([],[])` returned `pass:true` with `compared:0`, so an empty transcript set cannot fail parity. The hash is therefore binding for tampering but cosmetic for policy currency and seed disclosure.

**Fix.** Wire `assertSeedDisclosure` into `validity publish` with a real commitment and seed set, make `promptParityGate` reject zero comparisons, add a current-policy check to `validityReleaseReport`, and persist all three statuses in the publication decision.
