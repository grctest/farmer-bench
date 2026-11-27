# Step 4 — Apply and re-export

Procedural plan only — no file was moved, created or edited.

## Ordered implementation steps for each split

1. Create the sibling module(s) listed in [step-3-planned-split-map.md](step-3-planned-split-map.md); move code verbatim (comments and `@lat:` included).
2. Add re-exports from the original module for every moved symbol callers already import from it. Keep the original module's public export set unchanged (`lat.md/api-barrels.md`).
3. Update internal imports only where a caller can use the narrower path without changing behavior; leaving re-exports in place is acceptable and preferred for the first pass.
4. Update `lat.md/` wiki links that name a moved symbol: e.g. `[[src/farmbench/engine/observe-views.ts#buildSalesObservationSlices]]` → `[[src/farmbench/engine/observe-views/sales.ts#buildSalesObservationSlices]]`. Keep `// @lat:` comments adjacent to their declarations.
5. Do not change any value, ordering, draw address, error code, tool schema or key insertion order.
6. Re-run the file-size gate and the full chain (see [step-6-validation.md](step-6-validation.md)).

## Cycle avoidance

A moved helper must not import its original parent for a symbol the parent imports from it. If a genuine two-way dependency appears, move the shared primitive into an existing leaf (`engine/lease-shared.ts`, `engine/livestock-constants.ts`, `tools/registry/info-common.ts`, `engine/system-seed.ts#systemSeed`) instead of adding a back-edge. `scripts/check-import-cycles.ts` rejects runtime SCCs larger than one module.

## Audit-output caveat

The two NEW oversized files are other agents' audit evidence under `prompt_results/agent-extra-readiness/...`. Do not move, delete or truncate them. The correct fix is to extend `AUDIT_OUTPUT_PREFIXES` in `scripts/check-file-length.ts` so generated audit evidence is excluded from the shippable-source cap — a later, separately authorized change.
