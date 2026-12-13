# Stage 5 - Hash binding

Question: does the catalog bundle hash actually bind the tagged constants used by the run?

## What works

Yes for the registers. `hashCatalogProvenance` hashes `SOURCE_REGISTER`, `PROVISIONAL_REGISTER` and `REQUIRED_SOURCE_CONSTANT_IDS` (`src/farmbench/catalog/loader.ts:331-337`); `hashCatalogBundle` embeds that digest next to all bundle sections (`loader.ts:421-455`); `buildCatalogBundle` stamps both on the loaded bundle (`loader.ts:415-416`). The hash reaches the run (`src/farmbench/engine/facade.ts:223`) and the snapshot guard (`facade.ts:262-265`). Season reports record `catalogProvenance: hashCatalogProvenance()` (`src/farmbench/season/reports.ts:363`) and `writeSeasonReport` refuses a report whose stored provenance differs from the live registers (`reports.ts:619-623`).

## What is broken

The binding is register-to-run, not constant-to-register. A constant that is not in either register is not hashed *as a provenance input*; it is only hashed as opaque catalog payload. There is no digest of "the set of constants requiring tags" beyond the 88-id required list, so adding an untagged price to a catalog changes `hashCatalogBundle` but leaves `hashCatalogProvenance` byte-identical - and the season-report check compares only the latter (`reports.ts:619`).

`hashCatalogProvenance` also has no comparator against a vetted baseline: nothing stores an approved provenance digest independent of the live code, so a register edit that *adds* a bogus row would be accepted as long as report and register agree.

## Fix

Bind provenance to the catalog contents: include the resolved `constant -> register row` map for every settling catalog field in `hashCatalogProvenance`, or add a `provenanceCoverage` assertion that the map is total. Compare the digest against a checked-in expected value in the publication gate.

Runtime: not re-probed.
