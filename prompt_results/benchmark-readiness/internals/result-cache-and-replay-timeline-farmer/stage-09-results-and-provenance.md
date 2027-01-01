# Stage 09 — Results and provenance

## Promise

`createRunResultRecord` stays seed-free, and `assertPublicArtifactDisclosesNoSeed` fails closed without a derived seed set.

## Observed

`src/farmbench/runner/results.ts#RunResultRecordSchema` has `additionalProperties: false` and accepts only optional `baseSeed` (documented as a public commitment), never a raw effective seed; `createRunResultRecord` spreads a typed `RunResultIdentity` (provider/modelKey/runId/seasonId/runNumber/baseSeed).

`assertPublicArtifactDisclosesNoSeed`:
- rejected a leaked seed: `public artifact discloses 1 operator seed(s)`;
- passed a clean artifact;
- accepted `{ ok: 1 }` with an empty seed array `[]` (no throw).

Probe:
```
seed leak rejected public artifact discloses 1 operator seed(s)
empty seed set ACCEPTED
clean artifact PASS
```

Live publication path: `committedPublicationSeeds` derives the seed set from the season manifest by value shape and passes it to the check.

## Verdict

**Mostly works; empty-set gap.** The function fails closed when `seeds` is not an array, but an empty array (no derived seeds) is accepted. The publication path normally derives a non-empty manifest seed set, so this is a low-severity hardening gap.

## Fix

In `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed`, reject `seeds.length === 0` when called on publication artifacts (or add a separate `{requireNonEmpty:true}` mode so small unit fixtures still work).
