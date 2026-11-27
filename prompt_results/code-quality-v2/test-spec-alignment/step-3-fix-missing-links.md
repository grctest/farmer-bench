# Step 3 — Fix missing links (proposed, not applied)

Every change below is **text only**. No spec, test, or comment was edited.

## 3.1 The 3 dangling refs — additive spec sections (preferred fix)

The `@lat:` comments are already in the right place (immediately above their describes) and their
targets are already correctly spelled. The clean fix is to **add the three missing leaf sections**
to the corresponding enforced spec files. This resolves the dangling refs and preserves the
"exactly one ref per leaf" invariant (each new leaf is claimed by exactly the existing comment);
retargeting the comments to existing leaves would instead create three duplicates.

### F-01a — `lat.md/tests/unit-core.md` (under `# Core unit tests`, e.g. append after the last leaf)

```markdown
## canonical state invariants

Verifies P0 canonical state invariants: session mutation changes the state hash, provenance stays out of it, cellM-10 standard matches the default, embedded catalog objects are rejected, ids are not reused, negative/fractional quantities fail.

Covers [[tests/unit/p0-canonical-persistence.test.ts]] with 7 tests.
```

- Source symbol: `describe('canonical state invariants', …)` at `tests/unit/p0-canonical-persistence.test.ts:42` (tests at `:43,50,73,83,101,109,121` = 7).
- Existing comment to preserve verbatim: `tests/unit/p0-canonical-persistence.test.ts:41` → `// @lat: [[unit-core#Core unit tests#canonical state invariants]]`.
- Leading paragraph length: **243** chars (≤250).

### F-01b — `lat.md/tests/unit-persistence.md` (under `# Persistence unit tests`)

```markdown
## P0 persistence invariants

Verifies P0 persistence invariants: retried phase commits dedup snapshot and timeline ids while keeping the final tick row, and tampered ledger rows fail their stored digest when read back.

Covers [[tests/unit/p0-canonical-persistence.test.ts]] with 2 tests.
```

- Source symbol: `describe('P0 persistence invariants', …)` at `tests/unit/p0-canonical-persistence.test.ts:138` (tests at `:139,193` = 2).
- Existing comment to preserve verbatim: `:137` → `// @lat: [[unit-persistence#Persistence unit tests#P0 persistence invariants]]`.
- Leading paragraph length: **189** chars.

### F-01c — `lat.md/tests/unit-validity.md` (under `# Validity unit tests`)

```markdown
## release verifiers

Verifies release verifiers: validityReleaseReport publishes only with real verifiers, a single ranked attempt blocks publication, and the publish CLI refuses a one-run board.

Covers [[tests/unit/validity/release-verifiers.test.ts]] with 3 tests.
```

- Source symbol: `describe('release verifiers and rankability', …)` at `tests/unit/validity/release-verifiers.test.ts:80` (tests at `:81,94,100` = 3).
- Existing comment to preserve verbatim: `:79` → `// @lat: [[unit-validity#Validity unit tests#release verifiers]]`.
- Leading paragraph length: **174** chars.

After this additive fix: 788 enforced leaves, 788 leaf-resolving refs (exactly one each), 0 dangling refs. No test assertion, seed, or fixture changes.

## 3.2 Reverse-direction gaps — triage policy, not a bulk edit (F-02)

132 test files / 365 describe groups have no `@lat:`. Proposed handling, in priority order:

1. **New dedicated spec file** `lat.md/tests/unit-agent-readiness.md` (frontmatter `require-code-mention: true`, H1 `# Agent-readiness unit tests`), registered as a leaf link in `lat.md/tests/tests.md`. This is preferable to growing the 3,095-line `unit-engine.md`. Seed it with the largest unlinked groups, e.g.:
   - `tests/unit/agent-readiness-v2-crossfile.test.ts` (`describe` at `:56`,formerly red, now 13 pass / 0 fail) → `// @lat: [[unit-agent-readiness#Agent-readiness unit tests#<leaf>]]` immediately above the describe, with a leaf paragraph describing what it verifies and a `Covers … with N tests.` line.
   - `tests/unit/agent-readiness-crossfile.test.ts`, `tests/unit/agent-readiness-wave-h.test.ts`, `tests/unit/agent-readiness-v2-p2-crossfile.test.ts` similarly (one leaf per describe, 11/10/9 groups respectively).
2. **Group the v3 / w9 / caveat / root-crop / insurance / coop families** under focused H2s with H3 leaves in the matching suite files, one code ref per leaf. Concrete examples: `tests/unit/engine/v3-finance-wiring.test.ts` (7 groups), `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts` (7), `tests/unit/runner/caveat-fixes.test.ts` (6), `tests/unit/tools/root-crop-disease-fixes.test.ts` (6).
3. **Only retarget an existing spec** when the group provably asserts the same behaviour, and never give an already-referenced leaf a second ref.
4. **Add a warn-only CI script** (e.g. `scripts/check-test-backlinks.ts`, wired as a non-blocking check) listing describe blocks without an adjacent `@lat:`, baselined at 365, then ratchet to zero. No test is deleted or weakened.

## 3.3 Short-form refs — optional canonicalization (F-04)

35 valid refs drop the H1 (e.g. `tests/unit/engine/advanced-reproduction.test.ts:36` → `unit-engine#Advanced reproduction`). Proposed text-only rewrite: insert `Engine unit tests#` after the file stem in all 35 comments. Full list in step 2's F-04 enumeration. **Do not** change the 34 cross-document backlinks (`weather#…`, `crops#…`, etc.) — they are different sections. Since no spec file has duplicate heading titles, resolution is currently unambiguous; this is a robustness improvement, not a confirmed gate failure.

## 3.4 Explicitly out of scope (per prompt §5)

- No `tests/golden/**` fixture or comparability note touched.
- No `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, `agent-*` output touched.
- No assertion weakened, no test deleted, no working code removed.
