# Step 5 — Update documentation

No new architectural anchor is created by the proposals: `SPRAY_DRIFT_REENTRY_DAYS`, `MAX_SEED_CHARS`, `MAX_OWNER_OPERATOR_HOURS_PER_DAY` and `OPENING_LEASE_ACRES` are module-private thresholds, so no `// @lat:` backlink or new `lat.md/` section is required. [source-verified]

The already-landed `catalog/crops.ts` extraction is covered by existing documentation: `lat.md/core-primitives.md` records `DAYS_PER_CROP_YEAR` as frozen, and `lat.md/architecture.md` links `[[src/farmbench/engine/run-config.ts#...]]` constants narrowly. If a later pass promotes one of the four proposed constants to an architectural anchor, add a narrow `[[src/farmbench/<module>.ts#CONSTANT]]` link at that time. [source-verified]

`lat check` passes today and would continue to pass; no dangling link is introduced. [runtime-probed]
