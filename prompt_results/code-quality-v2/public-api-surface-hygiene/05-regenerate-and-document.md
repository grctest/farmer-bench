# Step 5 — Regenerate and document (proposed, not applied)

Evidence: **[SRC]** + **[RT]**.

Because this is a read-only audit, the generator was **not** run (it writes `src/farmbench/api-manifest.json`). Proposed authorized follow-up:

1. Run `bun run api:manifest` to regenerate the manifest from the current 1,011-export root surface; commit the new `fingerprint`. [SRC]
2. Update `lat.md/code-quality-improvements.md:41` from 1,008 to the verified new count. [SRC]
3. Update `lat.md/api-barrels.md:13,31` from "fourteen" to "eleven" root facets. [SRC]
4. Reword `lat.md/public-api.md:7` "the two routers" to "the root, engine-only and operational entry points" (plus the `public/ops.ts` aggregate), matching `:15`. [SRC]
5. Remove the stale claim at `lat.md/api-barrels.md:31` that "`api:check` passes on the root" — it currently fails [RT].
6. Re-run `lat check`, `api:check`, `api:barrels`, and `release-check`; all must pass.

No export is added or removed deliberately; the regeneration only records the current surface.
