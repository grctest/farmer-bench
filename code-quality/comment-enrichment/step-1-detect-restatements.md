# Step 1 — Detect restatements

**Goal:** find comments that paraphrase only the symbol name and carry no
Purpose / Owner / Sync information, without deleting any comment.

## Method

Read-only grep over `src/farmbench/**/*.ts` (no files modified):

```sh
grep -rEn "/\*\* Named .* used across"  src/farmbench --include=*.ts   # 135
grep -rEn "/\*\* Shared .* used across" src/farmbench --include=*.ts   # 245
grep -rEn "/\*\* Structured .* exchanged between" src/farmbench --include=*.ts # 578
grep -rEn "/\*\* (Provides|Converts|Checks|Parses|Builds|Validates|Adds|Returns|Computes|Applies|Formats) " src/farmbench --include=*.ts # 718
```

These four generated families total ~1,676 comments — roughly a ninth of the
~18,095 JSDoc/`@lat:` lines in `src/`. The verb one-liners are often acceptable
("Converts acres to the canonical internal area unit, square metres."), but the
three templated families are pure restatements and are the primary audit target.

Distribution of the templated families: `engine/` 150 files, `tools/` 55,
`runner/` 29, `validity/` 17, `season/` 7, `providers/` 7, `catalog/` 7,
`core/` 6, `persistence/` 5. Volume is largest in the engine, but the highest
*risk* is in `core/` and the other vocabulary-owner modules because the design
docs point readers there as the authority.

## Section-4 offenders (source-verified)

These are the symbols the spec explicitly requires verifying. Symbol, current
comment, and why it fails:

| Symbol | File:line | Current comment | Fail reason |
|---|---|---|---|
| `Money` | `core/money.ts:5` | "Named money variant used across money." | Pure restatement. Does not say it is integer cents, safe-integer bounded, half-even rounded, or that the brand keeps it distinct from quantities. |
| `DAYS_PER_CROP_YEAR` | `core/calendar.ts:3` | "Frozen crop-year length in days. Owner: core/calendar.ts." | Partial: Owner only; no Purpose and no Sync (ties to `TICKS_PER_CROP_YEAR`, clock phases, golden hashes). |
| `PHASES_PER_DAY` | `core/calendar.ts:5` | "Simulation phases in one day; the clock phase list owns the canonical four." | Has a hint of authority but no structured Purpose/Owner/Sync. |
| `TICKS_PER_CROP_YEAR` | `core/calendar.ts:7` | "Ticks (phase ends) in one crop year." | Pure restatement of the arithmetic at `:8`. |
| calendar type aliases | `core/calendar.ts:25,27,29` | "Named calendar month/season/weekday variant used across calendar." | Generated restatements. |
| `CANONICAL_SYSTEM_ORDER` | `engine/tick.ts:15-17` | "Shared canonical system order constant used across tick calculations ..." | Opens with restatement; the meaningful nuance (clock advanced directly; scoring/observation are reporting passes) is present but no explicit Purpose/Owner/Sync; the comparability contract is only in the file header `:1-7`. |
| tick type aliases | `engine/tick.ts:37,47` | "Named tick system name/system variant used across tick." | Generated restatements. |
| `parseRulesetId` | `engine/run-config.ts:67` | "Parses a ruleset id, failing closed on unknown values." | Restatement + one intent word. No Purpose (ruleset decides realism allocation / leaderboard comparability) or Sync (`VALID_RULESETS`, `--ruleset` flag). |
| `parseSpatialCellM`, `parseLivestockDetail` | `engine/run-config.ts:75,84` | "Parses a grid cell size in metres." / "Parses a livestock fidelity level." | Pure restatements of trust-boundary gates. |
| `createFinanceSystem` | `engine/finance-system.ts:74` | "Finance system: nightly household draw, interest, insurance, leases, tax, and upkeep." | Flat restatement ~66 lines below the golden module header (`:1-9`) that actually holds the hash-order Sync; backlinks at `:72-73` sit above the weak comment. |
| `buildObservation` | `engine/observe.ts:1065` | "Builds an agent-visible summary without exposing internal or operator-only state." | Partial intent, but no hash-order Sync even though its backlink (`:1064`) is to `design-decisions#Hash order` and sorting is delegated (see step 4/5). |
| `CANONICAL_TOOL_ERROR_CODES` | `tools/tool-codes.ts:22` | "Canonical tool-error taxonomy (branch on these, not on legacy codes)." | Has branch-on intent but no Sync to alias table / TOOL_RESULT_CODES / boundary inventory test. |
| `CanonicalToolErrorCode` | `tools/tool-codes.ts:36` | "Named canonical tool-error code variant used across the runner/tools boundary." | Generated restatement. |
| `ERROR_CODES` | `core/errors.ts:14` | (no symbol-level comment; the module doc at `:2-13` is the throw-kind convention) | Code set's Purpose ("branch on stable code, never message") and Sync (`ERROR_MESSAGES` parity, `ToolResultCode`) are not stated at the definition. |
| `ErrorCode` | `core/errors.ts:56` | "Named error code variant used across errors." | Generated restatement. |

Also flagged, but lower priority because their @lat link and name already carry
most of the domain: `ERROR_MESSAGES` (`core/errors.ts:59`, "Shared error
messages constant used across errors calculations") and `CropIdSchema`
(`catalog/schemas.ts:69`).

## What is NOT a restatement (leave it alone)

Step 3 of the spec says: if a comment already carries intent, leave it. The
following were inspected and judged already-enriched; they are models for the
rewrites, not targets:

- `core/units.ts:6-12` `CANONICAL_UNITS` — Purpose / Owner / Sync.
- `core/units.ts:21-27` `BUSHEL_WEIGHT_POUNDS` — Purpose / Owner / Sync + value
  authority ("values follow standard test weights").
- `core/units.ts:38-43` `BushelCrop` — key-set Sync.
- `engine/finance-system.ts:1-9` — Night subsystem composition + hash-order
  Sync with "golden-hash review".
- `tools/tool-codes.ts:10-18` module header and `:40-46` `ToolResultCode` —
  Purpose / Owner / Sync.
- `core/errors.ts:2-13` — throw-kind convention.
- `core/canonical.ts:174-186` `compareCodeUnits` — explicit "never
  `localeCompare`" rule.
- `catalog/schemas.ts:61-66` `CropId` — the CONTRIBUTING worked example.

## Output of this step

The offender list above becomes the proposed-fix set in
[findings-and-fixes.md](findings-and-fixes.md). No repository file was changed.
