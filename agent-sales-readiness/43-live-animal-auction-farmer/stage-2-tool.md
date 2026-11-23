# Stage 2 — Tool

`manageLivestockDepth` action=auction is genuinely exposed: one registry entry, a permissive generated schema, a live dispatcher route and a seed-1 probe that returned `OK` with a real cash and herd mutation. The only defect at this stage is discoverability — the action string is absent from the advertised tool description and the provider argument hint.

## What works

- Single registration: `livestockToolEntries` declares `manage_livestock` (domain livestock, phase M/A/E, `available: state.livestock.length > 0`, `invoke → manageLivestock`) at `src/farmbench/tools/livestock/livestock.ts:8-21`; the assembled registry is exposed by `listTools`/`availableToolsForState` (`tools/registry.ts:452-454,474-491`). `LIVESTOCK_ONLY_TOOLS` at `:461-471` does not need to special-case it because the entry's own availability predicate and `prerequisite:'livestock'` gate it. [[lat.md/tool-domains#Registry groups]]
- Dispatch chain: `manageLivestock` resolves `herdId`, then falls through `LIVESTOCK_ACTION_HANDLERS`, followups and husbandry to `manageLivestockDepth(state, args, herd, index, context)` at `registry-livestock.ts:172-184`; the depth handler's auction branch begins at `registry-livestock-depth.ts:204`. There is no dead-code gap between tool and helper.
- Schema accepts the action and arguments: `action` is `{type:'string'}` with no enum (`src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema:559`), the closed fallback schema is built from the per-tool keys plus `COMMON_TOOL_ARG_KEYS` (`registry.ts#fallbackInputSchema:233-247`; `input-schema-fallbacks.ts:376-383`), and the auction argument keys are in the shared set (`:221-228,251-260`). `herd_id`/`head_count` aliases normalize to `herdId`/`headCount` (`registry-types.ts:207,237,247`). [[lat.md/tool-domains#Schema fallbacks]]
- Dispatcher routing is real: `invokeTool` (`src/farmbench/runner/dispatcher.ts:803-825`) validates, applies phase/budget/idempotency and commits the result state. **Seed-1 probe:** `invokeTool(session,'manage_livestock',{action:'auction',herdId:'H-001',headCount:1})` returned `code:'OK'`, `sold:true`, `netCents:341`, with `finance.cashCents` increasing and herd head 60→59.
- Sale eligibility gates are enforced before the mutation: arrival standstill, quarantine and withdrawal blocks (`registry-livestock-depth.ts:220-257`), plus `head` integer/ownership validation (`:205-219`).

## What is broken or missing for an AI agent

- **Action undiscoverable (F-04).** The tool description at `livestock.ts:16-17` enumerates actions but omits `auction`; the depth handler's other reachable actions (`processor_delivery`, `genetics`, `age_class`) are omitted too. A provider that trusts the advertised string list will never emit `action:'auction'`.
- **Argument hint incomplete (F-04).** `providers/prompt.ts:128` advertises only `action` and `herd_id`; `headCount` is required by the handler (`registry-livestock-depth.ts:205-212`) but is absent from the text hint, so a text-only agent may call action=auction with no head count and receive `VALIDATION_ERROR`.
- **No enabling-tool guidance on failure.** Eligibility refusals return codes (`STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `INSUFFICIENT_INVENTORY`) without an `enablingTool` or a recovery action (`registry-livestock-depth.ts:213-257`), unlike the wider registry convention documented at [[lat.md/tool-catalog#Field and animals]]. An agent cannot tell which chore clears the block.

## How to fix

1. Append `auction (headCount, transport, premiumChannel)` and `processor_delivery` to the `manage_livestock` description in `livestock.ts:16-17`, and extend `providers/prompt.ts:128` with `headCount` so hint and native schema agree.
2. Attach `enablingTool`/`clearanceAction` to each auction eligibility rejection (e.g. `manage_livestock action=report_disease`/`treat`, `wait N days`) in `registry-livestock-depth.ts:220-257`, so a blocked agent can recover without source reading.
3. Keep the single registration and permissive schema as-is; add a regression test asserting `listTools()` contains exactly one `manage_livestock` whose description advertises `auction`, so this cannot regress silently.

## Evidence

Source-verified: `src/farmbench/tools/livestock/livestock.ts:8-21`; `src/farmbench/tools/livestock/registry-livestock.ts:84-187`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:204-257`; `src/farmbench/tools/registry.ts:452-491`; `src/farmbench/tools/input-schema-fallbacks.ts:221-228,251-260,376-383,555-571`; `src/farmbench/tools/registry-types.ts:207,237,247`; `src/farmbench/runner/dispatcher.ts:803-825`; `src/farmbench/providers/prompt.ts:128`. Seed-1 probe (real): `{"code":"OK","sold":true,"netCents":341,...,"appliedFees":{"commissionCents":11,"shrinkCents":13,"yardageCents":150}}`. [[lat.md/tools#Dispatcher sessions]]
