# Stage 6 — Seed disclosure

Are `assertSeedDisclosure` and `promptParityGate` invoked by any release path?

**Source-verified [S]: no.** `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:38-60` verifies the season-seed commitment and scans public artifacts; `#promptParityGate:89-100` compares two adapters' transcripts. Caller grep found only `tests/unit/validity/scoring-validity.test.ts:302-317` and the `ops-validity`/index barrels. No caller in `scripts/validity-gates.ts`, `scripts/release.ts`, `src/farmbench/validity/publish-gate.ts` or `src/farmbench/cli.ts`.

**Runtime probe [R]:** `promptParityGate([],[])` returned `{compared:0, parityHeld:true, pass:true}` with equal transcript hashes — an empty set cannot fail parity. `assertSeedDisclosure` was not invoked by any probed command.

**What works [S].** `assertSeedDisclosure` is strict in isolation: it calls `verifySeasonSeed(seed, commitment, salt)`, throws on a mismatch (`disclosure.ts:46-48`), calls `assertPublicArtifactDisclosesNoSeed(artifact, [input.seed])` (`:51`) and checks `containsSeasonSeed` (`:52`). `buildSeedDisclosure:63-78` creates the commitment and public statement.

**Fix.** Invoke `assertSeedDisclosure` and `promptParityGate` from `evaluatePublicationGate` (`publish-gate.ts:26-65`) when a season seed and two adapters' transcripts are supplied, and make `promptParityGate` fail when `compared === 0`.
