# Findings and fixes — advanced-reproduction-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### AR-01

**Severity:** High · **Stage:** 2,4

**Finding (source-verified; re-confirmed against current source).** Provider-facing closed schemas omit `protocolId`, `donorHerdId`/`recipientHerdId`; only dispatch-side `stringArgAny` admits them

**Current symbol.** `tools/registry/advanced-reproduction.ts:30,57-74` (handler reads); `input-schema-fallbacks.ts:493-495` (V4 list, donorId/recipientId only), `COMMON_TOOL_ARG_KEYS:704` (no canonical ids); `registry.ts#fallbackInputSchema:256` uses `additionalProperties:false` (source-verified)

**Fix (exact symbol).** Add a per-tool entry in `TOOL_ARG_KEYS_BY_NAME:232` with `protocolId`, `protocol_id`, `donorHerdId`, `recipientHerdId`, `recipient_id`

**Positive regression (proposed).** `exportToolSchemas():807` admits all handler identifier spellings

**Negative regression (proposed).** An unknown key is still rejected; `herdId` remains admitted

### AR-02

**Severity:** High · **Stage:** 2,3

**Finding (source-verified; re-confirmed against current source).** `aiDay: Math.min(365, clock.day+profile.daysToAi)` clamps year-end protocols to day 365, compressing the 7/10/14-day interval

**Current symbol.** `engine/advanced-reproduction.ts#scheduleSyncProtocol:182-183`; Night compares absolute ordinal `aiYearIndex*365+aiDay` (`advanceReproductionNight:224`) (source-verified)

**Fix (exact symbol).** Compute absolute ordinal `yearIndex*365+day+daysToAi`, split back to `{aiYearIndex, aiDay}`

**Positive regression (proposed).** A presynch booked on day 360 resolves 14 days later in the next year

**Negative regression (proposed).** A mid-season protocol still resolves on the originally published day

### AR-03

**Severity:** Medium · **Stage:** 3,6

**Finding (source-verified; re-confirmed against current source).** `syncProtocolSireSelection`/`syncProtocolConception` are advisory helpers with no live caller; Night calls `conceptionProbability` with `semenSku:'standard'`

**Current symbol.** `engine/livestock-genetics.ts:775,793,808` (only internal caller); `engine/advanced-reproduction.ts#advanceReproductionNight:230-244` (source-verified)

**Fix (exact symbol).** Wire the selected sire SKU into the Night draw or label the helper explicitly advisory

**Positive regression (proposed).** A booked heat-tolerant sire changes protocol conception probability

**Negative regression (proposed).** Omitting a sire keeps the `standard` baseline unchanged

### AR-04

**Severity:** Low · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** No assisted-vs-omitted/failed/repeated counterfactual

**Current symbol.** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (no assisted-reproduction lens among 120) (committed-artifact)

**Fix (exact symbol).** Publish a fixed-seed assisted-reproduction lens with a reviewed floor

**Positive regression (proposed).** A working protocol shows a positive productive-head/NAV delta

**Negative regression (proposed).** A failed protocol shows fee loss without production gain

Severity tally (open): High 2, Medium 1, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- Prior "transfer_embryo has no unique transfer id": **resolved** — `id: ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}` (`engine/advanced-reproduction.ts:360`).
- A prompt-side suspicion that private settlement helpers lack Night callers is out of scope for this persona; where relevant, `settleDueProcessing` is called at `engine/market-system.ts:324` (source-verified).

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — advanced-reproduction farmer (current-source re-audit)

Source-only snapshot dated 2026-11-29, re-derived from current `src/` (HEAD `b170effb`). No test, probe, CLI or provider was run; proposed regressions are not executed. Every prior claim was re-checked against current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| AR-01 | High | 2,4 | Provider-facing closed schemas omit `protocolId`, `donorHerdId`/`recipientHerdId`; only dispatch-side `stringArgAny` admits them | `tools/registry/advanced-reproduction.ts:30,57-74` (handler reads); `input-schema-fallbacks.ts:493-495` (V4 list, donorId/recipientId only), `COMMON_TOOL_ARG_KEYS:704` (no canonical ids); `registry.ts#fallbackInputSchema:256` uses `additionalProperties:false` (source-verified) | Add a per-tool entry in `TOOL_ARG_KEYS_BY_NAME:232` with `protocolId`, `protocol_id`, `donorHerdId`, `recipientHerdId`, `recipient_id` | `exportToolSchemas():807` admits all handler identifier spellings | An unknown key is still rejected; `herdId` remains admitted |
| AR-02 | High | 2,3 | `aiDay: Math.min(365, clock.day+profile.daysToAi)` clamps year-end protocols to day 365, compressing the 7/10/14-day interval | `engine/advanced-reproduction.ts#scheduleSyncProtocol:182-183`; Night compares absolute ordinal `aiYearIndex*365+aiDay` (`advanceReproductionNight:224`) (source-verified) | Compute absolute ordinal `yearIndex*365+day+daysToAi`, split back to `{aiYearIndex, aiDay}` | A presynch booked on day 360 resolves 14 days later in the next year | A mid-season protocol still resolves on the originally published day |
| AR-03 | Medium | 3,6 | `syncProtocolSireSelection`/`syncProtocolConception` are advisory helpers with no live caller; Night calls `conceptionProbability` with `semenSku:'standard'` | `engine/livestock-genetics.ts:775,793,808` (only internal caller); `engine/advanced-reproduction.ts#advanceReproductionNight:230-244` (source-verified) | Wire the selected sire SKU into the Night draw or label the helper explicitly advisory | A booked heat-tolerant sire changes protocol conception probability | Omitting a sire keeps the `standard` baseline unchanged |
| AR-04 | Low | 7 | No assisted-vs-omitted/failed/repeated counterfactual | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (no assisted-reproduction lens among 120) (committed-artifact) | Publish a fixed-seed assisted-reproduction lens with a reviewed floor | A working protocol shows a positive productive-head/NAV delta | A failed protocol shows fee loss without production gain |

Severity tally: High 2, Medium 1, Low 1.

## Now fixed / resolved in current source (historical)

- Prior "transfer_embryo has no unique transfer id": **resolved** — `id: ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}` (`engine/advanced-reproduction.ts:360`).
- A prompt-side suspicion that private settlement helpers lack Night callers is out of scope for this persona; where relevant, `settleDueProcessing` is called at `engine/market-system.ts:324` (source-verified).
