# 08 — Validation, errors, types & crypto unification

Sources: PRAC-1, PRAC-2, PRAC-5, PRAC-6, PRAC-7, PRAC-8, PRAC-9.

## Goal

One validation story, typed errors with stable codes, sound casts, one crypto vendor,
and a documented error-kind convention — with Bun firmly the runtime throughout.

## Background (as-is)

- `core/errors.ts:96-129` defines `FarmBenchError`/`FarmBenchValidationError` (42 codes) but
  production has 0 constructions (tests only) vs ~620 `TypeError` + ~1341 `RangeError` + bare `Error`
  (`cli.ts:717`, `invariants.ts:621`).
- ~30 loaders do `new Ajv(...).compile(Schema)` then `value as CropCatalog` (`catalog/crops.ts:50-56`);
  worse chains: `zone-fanout.ts:35` (`as unknown`), `market-system.ts:53` (`state as unknown as Record`),
  `providers/ollama.ts:42` / `openrouter.ts:45`, `dry-run.ts:28` (redundant `structuredClone as`).
  Only `settings.ts:47` uses `strict:true`.
- Dual crypto: `Bun.CryptoHasher('sha256')` (`core/canonical.ts:13`, `engine/season-seed.ts:11-12`,
  `cli.ts:354`) + `blake2b` from `@noble/hashes` (`core/rng.ts:2`). Policy: Bun stays the runtime;
  hashing converges on `@noble/hashes`.
- `TypeError` vs `RangeError` vs `Error` interchangeable (`ids.ts:76-96`, `numerics.ts:4`,
  `invariants.ts:620-1066`); `noUncheckedIndexedAccess` honored in `cli.ts:715-718` but absorbed
  elsewhere (`economics.ts:71,108`, `varieties.ts:123-127`, `water.ts:120`); Biome is
  `recommended`-only (`biome.json:7-18`; 379 `import type` vs 1263 value imports, mixed styles).

## End state

1. `FarmBenchError` thrown at domain boundaries with stable codes; `TypeError` = wrong shape,
   `RangeError` = right type/out-of-domain, `Error` = internal invariant (documented in `errors.ts`
   header and enforced by review, not just folklore).
2. Checked decodes replace casts: `Value.Check/Decode` (or shared-Ajv guard returning a type predicate)
   at every trust boundary (catalog JSON, tool args, SDK responses, DB reads). Zero `as unknown as`
   in `src/` (grep-clean, with per-site justification for any remaining `as`).
3. Single validator: shared `validateCatalog` helper (one `Ajv({allErrors:true, strict:true})`) or
   TypeBox `Value` — one choice, applied in all ~30 loaders + settings.
4. Crypto: `sha256`/`bytesToHex` from `@noble/hashes` everywhere (`canonical.ts`, `season-seed.ts`,
   `cli.ts`); `blake2b` stays in `rng.ts`. No `Bun.CryptoHasher` remaining (grep-clean).
   SDKs (`ollama`, `@openrouter/sdk`) kept as full deps only if adapters genuinely use their types;
   otherwise narrowed behind local `OllamaClient`/`OpenRouterClient` interfaces (demote to optional peers
   only if the seam allows — no behavior change either way).
5. `firstOrThrow`/`first` helper for indexed access; interpolated regexes escaped; Biome tightened
   (`useImportType`, `noExplicitAny`, complexity) without breaking the build.

## Step plan

1. Document the error-kind convention in `errors.ts`; migrate domain-boundary throws to `FarmBenchError`
   starting with tools + engine validation paths (keep programmer-bug `TypeError`/`RangeError` where apt).
   Add catch-on-code tests.
2. Introduce `validateCatalog` (or `decodeChecked`) + `firstOrThrow`; migrate loaders + index-access sites;
   replace `as` chains with guards + tests (each replaced cast gets a negative test with malformed input).
3. Swap `Bun.CryptoHasher` → `@noble/hashes/sha256` call-site by call-site with hash-equality tests
   (old vs new digest on fixtures, including the `cli.ts:354` stateHash and `season-seed.ts` derivation).
   Remove the `Bun.CryptoHasher` import surface only after all three sites prove identical digests.
4. Tighten `biome.json` incrementally (import-type first, then `noExplicitAny`, then complexity), fixing
   violations as they surface. Normalize `import type` style in touched files.
5. Type the provider seam: `assertOllamaClient`/`assertOpenRouterClient` guards; remove `as unknown as`
   casts; no adapter behavior change.

## Acceptance criteria

- [ ] `grep "new FarmBench" src/` non-empty (domain throws use stable codes); catch-on-code tests green.
- [ ] Zero `as unknown as` in `src/`; every trust boundary has a negative test.
- [ ] One validator helper used by all catalog loaders (grep shows single Ajv instance or `Value.Check` path).
- [ ] Zero `Bun.CryptoHasher` in `src/`; digest-equality fixtures green (canonical/seed/CLI hashes unchanged).
- [ ] `firstOrThrow` used at previously-unguarded index sites; Biome gates tightened and green.
- [ ] `bun run check` + `bun test` green.

## Fidelity guardrails

- Hash swap must be digest-identical (same hex for same input, including domain-separation prefixes).
  Any digest change is a comparability break — halt and trailer it, do not smuggle it through.
- Error-type migration must preserve messages/exit codes at CLI boundaries (snapshot tests).

## Risks / notes

- Touches many files; land after structural tasks (05–07) to minimize rebase pain.
- Security stays parked: no redaction/SSRF/path changes here even though adjacent code is touched.
