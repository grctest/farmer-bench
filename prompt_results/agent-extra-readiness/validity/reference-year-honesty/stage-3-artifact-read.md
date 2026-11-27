# Stage 3 — Artifact read

**Verdict: FAIL.** The committed artifact is read, but not validated as a typed/hashed record.

**Doc intent.** Prompt: "is the committed artifact parsed and validated rather than trusted?"

**Source-verified.** `readReferenceArtifact` (`scripts/reference-year-common.ts:62-67`) is exactly `JSON.parse(readFileSync(REFERENCE_OUTPUT, 'utf8')) as Record<string, unknown>` — a cast, no schema check, no hash check, no enum narrowing. `check-reference-year.ts:28` calls it and `:32-45` checks `kind`, `years`, and that `attempts` is an array of expected length. Downstream comparisons (`:74-95,122-218`) catch drift in consumed fields, but a field the checker never reads could be tampered with silently, and a wrong type produces a generic `"drift"` message rather than a typed validation error. The repository has a suitable validator (`decodeJsonArtifact` / `PersistedDataError` in `src/farmbench/persistence/persisted-json.ts`), but it is not used here.

**Runtime-probed.** Not run (bun absent). This finding is source-verified.

**Agent impact.** Trust boundary is weaker than documented: honesty relies on the checker's field coverage, not on artifact integrity.

**Fix.** Validate the parsed object (kind, attempts shape, numeric types, `profitable` boolean) and verify a canonical artifact hash before comparisons (F-03-03).
