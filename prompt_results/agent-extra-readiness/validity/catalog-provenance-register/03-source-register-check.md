# Stage 3 - Source register check

**Stage question:** tracing `assertSourceRegister`, does it reject untagged
constants?

## Stage contract

`lat.md/catalog-domains.md` says `src/farmbench/catalog/source-register.ts#assertSourceRegister`
"validates those rows" and that coverage fails closed. The prompt's suspicion is
that the register is advisory.

## What works

- `assertSourceRegister` is asserted on every catalog load
  (`src/farmbench/catalog/loader.ts:358`) and in `scripts/catalog_lint.ts:16`.
- `assertSourceRegisterRequired` (`src/farmbench/catalog/source-register.ts:1656-1688`)
  is also called at load (loader.ts:359). It enforces a three-way consistency:
  every register row is in `REQUIRED_SOURCE_CONSTANT_IDS` or
  `NON_REQUIRED_SOURCE_CONSTANTS`, every required/non-required id exists in the
  register, and no id is both.
- Row-level validation is real for what it covers: non-empty id/source/citation,
  finite non-negative tolerance, parseable retrieval date, `http(s)` URL when
  present, non-empty unit and test id (`assertSourceRecord`, lines 1691-1725),
  plus duplicate-id rejection (1728-1737).
- `aggregateCoverage` (`src/farmbench/catalog/source-register.ts:1748-1762`) is
  checked at load and throws when a required id is missing
  (`src/farmbench/catalog/loader.ts:361-369`).

## What is broken or missing for an AI agent

1. **The check cannot reject an untagged constant because it never sees one.**
   `assertSourceRegister(records)` takes only register rows. There is no argument,
   caller or companion function that derives constant ids from the catalog tables
   or engine literals. The coverage check is equally closed: because
   `assertSourceRegisterRequired` already proved
   `REQUIRED_SOURCE_CONSTANT_IDS ⊆ SOURCE_REGISTER`, `aggregateCoverage`'s
   `missing` array is structurally always empty at that point. The load-time
   "coverage" check is a tautology over two hand-maintained lists.
2. **The reverse direction is unchecked: phantom rows.** Nothing verifies that a
   `constantId` names a real constant anywhere in `src/`. A row can be added to
   both `SOURCE_REGISTER` and `REQUIRED_SOURCE_CONSTANT_IDS` and coverage reports
   100% while nothing in the engine uses it.
3. **The required list is static, not derived.** `REQUIRED_SOURCE_CONSTANT_IDS`
   (88 ids, `src/farmbench/catalog/source-register.ts:1520-1609`) is hand-written.
   Adding a new engine or catalog constant does not add a required id, so the
   register can only grow by human discipline.

## Evidence chain

`buildCatalogBundle` (`src/farmbench/catalog/loader.ts:358-369`) → `assertSourceRegister`
→ `assertSourceRecord` (shape only) → `assertSourceRegisterRequired` (register vs
static lists) → `aggregateCoverage` (static required list vs register).
No branch reads `bundle`/`loaded` tables. `scripts/catalog_lint.ts:16` repeats the
same shape assert.

## Fixes

- Add a typed constant inventory, e.g.
  `src/farmbench/catalog/constant-inventory.ts#CATALOG_CONSTANT_BINDINGS`
  (`constantId → { file, symbol, unit, read(): number }`), and derive
  `REQUIRED_SOURCE_CONSTANT_IDS` from it.
- In `buildCatalogBundle`, assert that every inventory id has a source row and
  every register id exists in the inventory (no phantoms).
- For catalog JSON constants, extend `validateCrossReferences`
  (`src/farmbench/catalog/loader.ts:473`) to walk each table for tagged values
  (or an accompanying `constantId` field) and reject unknown ids.
