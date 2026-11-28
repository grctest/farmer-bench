# Findings and fixes — public API surface hygiene (current source)

Severity-ranked; every fix is a prose proposal, none applied. **[SRC]** source-verified, **[RT]** runtime-probed, **[ART]** committed-artifact.

## Previously reported — now resolved
### RESOLVED (was F1, Medium): ops-surface deletion could ship unnoticed
`scripts/check-api-barrels.ts:44,65-70` now computes `opsMissing` (root ops-facing names absent from `ops-surface.ts`) and fails on it; `api:barrels` passes. [SRC] + [RT]. No fix remains.

### RESOLVED (was F2, Medium): provider/dispatch schema mismatch
`src/farmbench/tools/registry.ts:614,622` now call `validationSchemaFor(wrapped.domain, true)`, so generated tools validate against a closed schema at dispatch as well as in the provider projection; the `:824` comment is now accurate. [SRC] + [RT] (`tool-schema-parity` 4/4). No fix remains.

## Current findings

### F1 — Medium **[RT][ART]** Manifest drift: api:check fails
**Locations**: `src/farmbench/api-manifest.json` (`exports.length = 1008`, fingerprint `f26148c9…`) [ART] vs live root surface **1011** exports (`api:barrels`) [RT]; `bun run api:check` exits 1 with `public API manifest is out of date`.
**Fix**: in an authorized change, regenerate the manifest via `bun run api:manifest` and commit the new fingerprint; update the count in `lat.md/code-quality-improvements.md:41` in the same change. Then require `api:check`, `api:barrels`, `release-check`, and `lat check` to pass. Do not manually hand-edit the JSON or loosen the gate.

### F2 — Low **[SRC]** Stale documentation counts and descriptions
**Locations**: `lat.md/api-barrels.md:13,31` ("fourteen public facets"; "`api:check` passes"); `lat.md/code-quality-improvements.md:41` (1,008 runtime exports); `lat.md/public-api.md:7` ("two routers").
`index.ts:4-14` re-exports eleven facets; `api:check` currently fails. `lat.md/public-api.md:15` already says eleven (partially fixed earlier). [SRC]
**Fix**: reword prose only to eleven facets / root+engine+ops entry points / the regenerated export count; remove the "api:check passes" claim; preserve all `[[...]]` links; re-run `lat check`.

### F3 — Info **[RT]** No internal leak; discriminated envelope intact
0 matches for internal primitives in the manifest; `dispatcher.ts` envelope and predicates correct; `tool-schema-parity` 4/4. No fix.

### F4 — Info **[RT]** Gate blockers outside scope
`file-size` (four grown source files), `arch`/`orphans` (`engine/livestock/call-vet.ts`), `unused-exports` (3 new), `cycles`, `reference:check` (seed-2 profit drift), and golden `catalogHash` drift are current but unrelated to API hygiene. Full `bun run check` does not complete.

## Verification posture
Surface consistency is **not** currently asserted (`api:check` fails). No source, test, config, `lat.md/`, README, golden, or manifest file was edited.
