# The beneficial-insects farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/61-beneficial-insects-farmer.md`, re-derived from current `src/` and `lat.md/` on 2026-12-29.

## Overall verdict

**Fully functional (technical support)** — every defect raised by the 2026-12-29 audit (BI-01 through BI-09) has been implemented at the root cause and verified by targeted regression tests. The biological-control release loop is wired end to end (`release_beneficials` and `manage_greenhouse action=beneficials` → cash and dated release records → crop-quality suppression → harvest quality and yield), lot-backed releases now write down inventory and net the cash charge, protected crops have reachable beneficials, and per-guild settlement matches reads.

- **Technical support**: Fully functional. BI-01 through BI-09 implemented and verified; no open findings, no blockers. Evidence in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
- **Economic result**: not established. No fixed-seed 365-day profitability run was executed; the source arithmetic in [07-profit.md](07-profit.md) is a sensitivity analysis only and makes no profitability claim.

### Original audit verdict (2026-12-29, superseded by the implementation above)

**Partially functional** — the biological-control release loop is wired end to end in current source (`release_beneficials` and `manage_greenhouse action=beneficials` → cash and dated release records → crop-quality suppression → harvest quality and yield), but the audit found source-verified defects that make settlement materially inaccurate and the lot-backed path uneconomic. Runtime behaviour was **not re-probed**.

- **Technical support**: Partially functional. Core loop present and live; defects BI-01 through BI-09 remain.
- **Economic result**: not established. No fixed-seed 365-day run was executed; the source arithmetic in [07-profit.md](07-profit.md) is a sensitivity analysis only and makes no profitability claim.

## Run record

| Item | Value |
|---|---|
| Seed | not run — no fixed-seed dispatcher probe was executed |
| Ruleset | `standard` (zones/grid disabled; 365-day horizon, 1,460 ticks) |
| Opening scenario | `buildStartingState` default: one 40-acre field `F-001`, no crop stand, cash 10,000,000¢, day 1, year 0, morning; no protected structure; no beneficial inventory |
| Horizon | 365 days (`DAYS_PER_CROP_YEAR`), 4 phases/day (`PHASES_PER_DAY`) |
| Runtime probe | none — runtime behaviour marked not re-probed |

**Implementation verification (2026-12-30):** targeted Bun regression tests (`tests/unit/v6-beneficial-insects.test.ts` plus the existing beneficial/greenhouse/pest suites), `bunx biome check`, and `tsc --noEmit` all pass; see [verification.md](verification.md) and the implementation status in [findings-and-fixes.md](findings-and-fixes.md).

## Evidence classes

- **source-verified** — read from current source during this pass (all findings and traces below).
- **committed-artifact** — not used to establish current status.
- **runtime-probed** — none.
- **historical** — prior audits used only as leads for finding IDs and probe ideas.

## Findings summary

| Id | Severity | Summary |
|---|---|---|
| BI-03 | High | Whole-field settlement applies a crop-wide scalar beneficial factor to the selected pest profile's quality, so a release targeting one guild suppresses non-target guilds; `scout_field` and zoned settlement use only the selected guild, so read and settlement disagree. |
| BI-01 | Medium | A lot-backed release charges full cash and decrements the lot quantity without writing down `lot.valueCents`, double-charging and inflating inventory NAV. |
| BI-02 | Medium | Beneficial profiles cover only corn/soybean insect guilds, so under-cover releases are refused for typical protected crops (e.g. `cut_flowers`). |
| BI-04 | Medium | The greenhouse disease credit (including the beneficial-releases term) is applied to the whole field, and release cost is priced on whole-field acres, not the `protectedCoverShare` the protected-cultivation seam advertises. |
| BI-05 | Low | Greenhouse beneficial records use absolute ordinals and survive the crop-year rollover, while field releases winter-kill; a prior-year release keeps counting toward the greenhouse cap and disease credit. |
| BI-06 | Low | Release ids can be recycled after inactive records are pruned (`uniquePrefixedId` has no persisted high-water mark). |
| BI-07 | Low | The no-release path still evaluates `1 - (1 - quality) * 1`, which is not a floating-point identity, contradicting the "exactly one / bit-identical" claim. |
| BI-08 | Low | `reiEntryOutcome` is an exported helper with no production caller (production uses `reiEntryBlocked`). |
| BI-09 | Low | The beneficials profit opportunity is advertised whenever a field and cash exist, even when no field has a crop with a targeted guild. |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-profiles.md](02-profiles.md)
- [03-release.md](03-release.md)
- [04-suppression.md](04-suppression.md)
- [05-neutrality.md](05-neutrality.md)
- [06-spray-interplay.md](06-spray-interplay.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the required design docs under `lat.md/` (plus root `README.md` and `CHANGELOG.md`) and the current source owners before consulting any prior audit.
- Followed `TOOL_REGISTRY` → `exportToolSchemas` / `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/scoring → invariants.
- Verified exported shapes and availability by importing the registry in read-only mode (`bun -e`, no dispatcher invocation, no state mutation).
- Did **not** run `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe.
- Every material claim is labelled source-verified, committed-artifact, runtime-probed, or historical.

