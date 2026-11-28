# Step 2 — Generated determinism

Evidence: **[SRC]** + **[RT]** + **[ART]**.

- `scripts/generate-api-manifest.ts#manifest` derives from `src/farmbench/index.ts` and writes a sorted export list plus fingerprint; re-running with `--check` is deterministic in method. [SRC]
- `bun run api:check` → `public API manifest is out of date` (exit 1). Committed `exports.length = 1008`, fingerprint `f26148c9…` [ART]; live `api:barrels` reports 1,011 root exports [RT]. The drift is therefore a real three-export delta, not formatting noise.
- `scripts/check-api-barrels.ts:44,65-70` now fails on ops omissions as well as extras; `api:barrels` passes (1011/671/163). [SRC] + [RT]
- `bun run release-check` passes. [RT]

**Fix (finding 3)**: regenerate the manifest in an authorized change and commit the new fingerprint; then require `api:check` green. Do not hand-edit JSON or relax the gate. The generator itself needs no change — the previously reported gate gap (F3) is resolved.
