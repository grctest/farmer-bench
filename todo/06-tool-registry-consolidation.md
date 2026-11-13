# 06 — Tool-registry consolidation

Sources: SMELL-6, SMELL-9, SMELL-11.

## Goal

One domain layout for tools with one-way dependencies, one key convention, and one
placeholder system — so the agent tool surface is defined once and the file-size gate
stops being satisfied by mechanical splits.

## Background (as-is)

- Two competing split strategies coexist: top-level `registry-livestock*.ts`
  (1162 + 1346 + 595 + 953 + 1118 + 325 + 723 lines) and `registry/*.ts` (37 files, e.g.
  `finance.ts:1496`, `markets.ts:1281`). `tools/registry/livestock.ts:2` is a 50-line shim
  re-exporting `../registry-livestock.ts`; `registry-work-orders.ts:46-51` ↔
  `registry-work-order-{harvest,lime,planting,terminate,zones}.ts:12-26` imports are
  parent↔child circular-ish. File headers admit mechanical splits
  (`registry-livestock-bees.ts:1`: "split from registry-livestock for file-size limits").
- `tools/registry.ts:220` (`dry_run`) vs `engine/commands.ts:25` (`dryRun`) vs
  `tools/dry-run.ts:47`; `logging.ts:13` (`run_id`) vs `runId`; CLI aliases `verify_bundle` /
  `human_baseline`; `--cellM`; `tools/registry/foundation.ts:297,340,367`
  (`stringArgAny(input,'herdId','herd_id')`) bakes dual-key acceptance into every livestock/apiary tool.
- `tools/registry.ts:61-102` (`FOUNDATION_PLACEHOLDER_TOOL_SCHEMAS`, zero importers) vs
  `tools/registry/foundation.ts:45-126` (`PLACEHOLDER_TOOLS` returning `NOT_IMPLEMENTED`);
  `tools/dry-run.ts:54-61` (`withDryRunEntries` never called); `index.ts:361`
  (`export * from './public-engine.ts'` over a 1079-line barrel, ~256 symbols).

## End state

1. `tools/<domain>/index.ts` layout (e.g. `tools/livestock/{herd,bees,sales,husbandry}/index.ts`,
   `tools/work-orders/{activation,harvest,lime,planting}/index.ts`) with one-way deps
   (children never import parents). The top-level `registry-livestock*.ts` files and the
   `registry/livestock.ts` shim converge: the shim becomes the sole entry or is deleted (not both).
2. Key normalization at the dispatcher boundary: `normalizeKeys({dry_run→dryRun, herd_id→herdId, ...})`
   once; tools see one spelling (`dryRun`, `herdId`). Snake aliases deprecated with a documented
   single canonical form (CLI aliases unchanged in task 05 stay valid; tool JSON canonicalizes here).
3. One placeholder system: `foundation.ts` is truth; `FOUNDATION_PLACEHOLDER_TOOL_SCHEMAS` deleted;
   `withDryRunEntries` wired or deleted; barrel `export *` replaced with an explicit allow-list
   (task 07 owns the `index.ts`/`public-engine.ts` side — coordinate so the allow-list matches the facade).

## Step plan

1. Inventory the tool surface: generate the full tool-name list from both registry trees; assert the
   union (this becomes the regression test — no tool appears/disappears silently).
2. Pick one domain (livestock) as the pilot: create `tools/livestock/*`, move verbatim, flip imports to
   one-way, delete or promote the shim; run tool tests. Repeat per domain (work-orders, finance, markets…).
3. Introduce `normalizeKeys` at `invokeToolCore`/`invokeDirectTool` boundary (single choke point from task 02 —
   build on it, don't fork it); replace `stringArgAny` call sites with single-key `stringArg` post-normalization.
   Add dual-key deprecation tests (snake accepted with warning now, canonical documented).
4. Delete the dead placeholder schema const (verify zero importers first); decide `withDryRunEntries`
   fate (wire with test, or delete with grep-proof).
5. Update tool `README.md` with the canonical layout + key convention + "no parent imports" rule.

## Acceptance criteria

- [ ] Tool inventory test green (exact tool-name set, no silent add/drop).
- [ ] No parent↔child circular imports in tools (`madge`/grep check or `arch` script passes).
- [ ] `stringArgAny` eliminated from livestock/apiary paths (single-key reads post-normalization).
- [ ] Dead placeholder const deleted; `withDryRunEntries` either tested or deleted.
- [ ] `bun run check` (incl. `arch`, `orphans`, file-size) + `bun test` green.

## Fidelity guardrails

- Move code verbatim; tool semantics (validation, effects, error codes) byte-identical until task 08
  (which hardens validation). No tool behavior "improvements" smuggled into the move.
- Key normalization must be observable-equivalent: add tests proving `herd_id` and `herdId` produce
  identical post-normalization behavior during the deprecation window.

## Risks / notes

- Largest mechanical churn in the sequence; land after CLI split (task 05) and before state-model work (task 07).
- Coordinate barrel allow-list with task 07's facade curation.
