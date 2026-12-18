# Stage 2: Purchase and scale gate

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | `buy_automation` is registered once at order 76 (`M/A/E`), but its exported schema admits `assetKind` and not `linkedId` (AS-F03). |
| Reachable | PASS | No availability predicate or prerequisite; the opening 60-head layer herd meets the 60-head minimum and the 10,000,000c opening cash exceeds the 4,000,000c capital (`scenario.ts` 82, 223-237). |
| Executed | PASS | Handler calls `buyAutomationAsset`; the engine validates and returns the replacement state. |
| Effective | PASS | Duplicate, scale, record-cap and cash gates run before any posting, then one balanced equipment/cash entry is posted. |
| Observable and recoverable | PASS | Refusals carry `reason`, `minScale`, `scaleBasis`, `currentScale`, `capitalCents`, and `enablingTool: get_automation_status` for a duplicate. |
| Settled and durable | PASS | Asset appended to persisted state; sequence persists in `programsState.funds.automation_asset_seq`; ledger cash is re-derived from the posting. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Trace

| Field | Value |
|---|---|
| Public tool / action | `buy_automation` (`operations.ts` lines 703-765). |
| Exported schema | Generated from `src/farmbench/tools/input-schema-fallbacks.json` keys `action, assetKind, kind, linkedId` plus `COMMON_TOOL_ARG_KEYS`, filtered by `registry.ts#mutationToolArgKeys` against the description. Committed artifact `docs/reference/tools/operations-5.json` shows `assetKind` and `assetId` but no `linkedId` and no `kind`. |
| Registration / availability | `operationsToolEntries` order 76; `availableToolsForState` applies no predicate; phase `M/A/E`. |
| Handler | `buy_automation.invoke` reads `assetKind`/`kind` and `linkedId`, rejects an unknown kind with `UNKNOWN_PRODUCT`, and calls the engine. |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (147-240). |
| Gates, in order | Duplicate same kind/link -> `ALREADY_INSTALLED` (162-169); `scaleForAsset < profile.minScale` -> `SCALE_NOT_MET` (170-172); `assets.length >= MAX_AUTOMATION_ASSETS` -> `RECORD_CAP_EXCEEDED` (173-175); `cashCents < capitalCents` -> `INSUFFICIENT_FUNDS` (176-178). |
| Id | `AUTO-ASSET-<n>` from `nextSequenceAfter('AUTO-ASSET', assets, programsState.funds['automation_asset_seq'])` (179-191); the new sequence is persisted (216-222). |
| Posting | One `postLedgerEntry` with `equipment` debit and `cash` credit of exactly `profile.capitalCents` (192-208); `finance.cashCents = accountBalanceCents(ledger,'cash')` (212-215). |
| Night caller | None for purchase; the annual maintenance and labour charges are separate Night passes (stages 6 and 12). |
| Observation / NAV | Status tool (stage 1); NAV bucket `automationCapitalCents` (`scoring.ts` 349-359). |
| Evidence class | source-verified for handler and engine; committed-artifact for the exported schema. |

## Entity-specific checks

- The brief numbers are read only from the profile: the handler never reads a caller cost, and the generated provider schema drops price-like keys because the description does not name them.
- A failed purchase returns the original `state` reference from the engine and the handler returns `state` unchanged in every refusal branch, so no failed purchase posts cash or mints an asset.
- `SCALE_NOT_MET` is computed from persisted herds (`scaleFor`), not from a caller-supplied count. `currentScale` in the tool data is the same derived value.
- `RECORD_CAP_EXCEEDED` is enforced both here and by the `MAX_AUTOMATION_ASSETS` invariant in `assertLeverageState`.
- `installGenerator` is called only for `generator_auto_transfer` (232-238), so it is not applicable to `auto_scraper`.
- Scope note: `auto_scraper` has no `targetSpeciesIds`, so 60 head of any species - including the opening layer flock - satisfies the gate. The effect in stage 5 is likewise farm-wide unless `linkedId` scopes it.

## Findings

- [AS-F03](findings-and-fixes.md#as-f03-medium-buy_automation-does-not-export-linkedid) - `buy_automation`'s exported schema omits `linkedId`, so herd-scoped purchase and scale are not expressible by a schema-conforming caller.
- [AS-F15](findings-and-fixes.md#as-f15-low-refusals-omit-actionable-enabling-tools) - an `INSUFFICIENT_FUNDS` refusal names no borrowing path.

Back to the [pack index](README.md).
