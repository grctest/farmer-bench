# Validation-boundary audit (v2) — FarmBench

**ANALYSIS ONLY — READ-ONLY AUDIT.** No repository file outside this folder was
created, edited, renamed, or deleted. Every proposed change is recorded as text
in [findings-and-fixes.md](findings-and-fixes.md) for a later, separate
implementation request.

## Method

- Grounded in the non-test `lat.md` docs named by the prompt — `error-model.md`,
  `catalog-loaders.md`, `catalog-domains.md`, `tool-domains.md`,
  `persistence-formats.md`, `runner-internals.md` — plus root `README.md` and
  `CONTRIBUTING.md`. Per prompt, `plans/`, `deferred/`, `lat.md/tests/**` and
  `lat.md/.cache/**` were not read.
- Independently traced the current source at all four trust boundaries
  (catalog loads, tool args, provider payloads, persisted reads) with `Read`,
  `Grep`, `Glob` and read-only `lat_locate`/`lat_refs`/`lat_section`.
- The older `code-quality/validation-boundary-audit/` was consulted only as a
  light cross-check. Its claims were re-verified against current source; several
  are now partially fixed and several remain open (see findings).
- Fixed seeds only; no live model provider was contacted.
- **Command-based validation was intentionally skipped per operator
  instruction.** No `bun`, `bun test`, `bun run catalog`, benchmarks, or
  command-based `lat` validation were executed. See
  [step-6-validation-results.md](step-6-validation-results.md).

## Verdict

**Partial conformance.** The boundary architecture exists and much of it is
solid: strict shared Ajv (`catalog/validate.ts:18`), closed catalog schemas,
typed error classes (`core/errors.ts:18-216`), batch guards with stable codes
(`tools/tool-codes.ts:73-89`, `runner/dispatcher.ts:1557-1648`), full batch
rollback including grid and store watermarks (`runner/session-snapshot.ts:67-160`),
and invariant re-checking on snapshot reads
(`persistence/snapshot-storage.ts:328-350`).

Remaining gaps toward "untrusted input fails explicitly at every boundary":

1. Catalog JSON reads largely bypass the typed `readCatalogJson` wrapper and
   catalog cross-reference failures still throw raw `TypeError`/`RangeError`
   (F-01, High).
2. Provider-native tool calls with a missing/invalid name are **silently
   dropped**, so a malformed provider payload can be partially executed with no
   malformed-response signal (F-02, High).
3. Dispatch-time validation of generated tool args is still open for unknown
   properties, and unknown-key type fragments fall through to `{}` (F-03,
   Medium-High).
4. Persisted reads are inconsistent about typed errors and enum narrowing
   (score `outcome`, season/archive manifests, grid snapshots, transcript rows)
   — F-04/F-05/F-06 (Medium).
5. Two rollback seams remain implicit: `harnessErrors` is not snapshotted and
   single-call invocation has no explicit side-seam rollback (F-07/F-08, Low).

## Document index

| Step | Document | Status |
|---|---|---|
| 1. Entry points | [step-1-entry-points.md](step-1-entry-points.md) | Four boundaries inventoried with file/symbol/line. |
| 2. Schema enforcement | [step-2-schema-enforcement.md](step-2-schema-enforcement.md) | Catalog closed; tool dispatch partially open; provider native calls structurally normalized only; persisted reads shallow + hash. |
| 3. Transactional behavior | [step-3-transactional-behavior.md](step-3-transactional-behavior.md) | Batch rollback complete except `harnessErrors`; validation rejects are pre-mutation; single-call rollback implicit. |
| 4. Error codes | [step-4-error-codes.md](step-4-error-codes.md) | Stable codes exist but catalog, manifest, archive and grid seams leak generic errors. |
| 5. Malformed inputs | [step-5-malformed-input-tests.md](step-5-malformed-input-tests.md) | Existing fixed-seed coverage mapped; gaps listed as proposed (text only). |
| 6. Validation | [step-6-validation-results.md](step-6-validation-results.md) | Command-based validation intentionally skipped per operator instruction. |
| Matrix | [boundary-acceptance-rejection-matrix.md](boundary-acceptance-rejection-matrix.md) | Boundary-by-boundary accept/reject matrix derived from source. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-11 with concrete before/after proposals. |
