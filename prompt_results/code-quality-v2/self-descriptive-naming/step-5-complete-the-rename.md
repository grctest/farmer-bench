# Step 5 — Complete the rename

No rename was applied, so no completion work was required. For any later implementation pass, the full-rename checklist is: [source-verified]

1. Update every call site within the owning module and any cross-module importers (`coopOpportunityRelevance` is exported — use a whole-tree search).
2. Keep emitted wire/observation keys unchanged (`ok`, `active`) — these are contracts, not identifiers.
3. Update any `// @lat:` backlinks only if the symbol name itself changes; parameter/local renames do not affect backlinks.
4. Leave `src/farmbench/api-manifest.json` untouched unless a public export is deliberately renamed; no such rename is proposed.
5. Leave `lat.md/` wiki links untouched — all named symbols still exist at the same paths.

`lat check` passes today; it would continue to pass after the proposed parameter-only renames. [runtime-probed]
