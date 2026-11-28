# Step 4 — Apply and re-export (plan only)

No code was moved. The plan for a later pass: [source-verified]

1. Create sibling modules under `engine/observe-views/`, `tools/registry/`, and `crop-completion-harvest.ts` with the symbols listed in [step-3-planned-split-map.md](step-3-planned-split-map.md).
2. Add re-exports from each original module so every caller and the curated barrels (`public/engine.ts`, `public-engine.ts`, `index.ts`) resolve the same names.
3. Update `lat.md/` wiki links to the new narrow symbol locations only where a section names the moved symbol; keep `[[src/…#symbol]]` links resolving.
4. Preserve tool registry order, observation key order, draw address and posting order; no public API shape change.
5. Re-run the baseline with `--update` **only after** the splits shrink the files, then confirm `bun run file-size` is green. Do not raise `MAX_LINES` and do not delete audit artifacts from other folders.
