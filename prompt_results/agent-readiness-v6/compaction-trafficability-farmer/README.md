# The compaction-and-trafficability farmer

Audit of `prompts/scenario-prompts/59-compaction-trafficability-farmer.md` against the current tree (re-derived 2026-12-29 from `src/` and `lat.md/`).

## Verdict

**Fully functional (source-verified; runtime not re-probed).**

- **Technical support: full in source.** Every gate in the loop is registered, provider-visible, phase-correct and wired to a live handler and engine mutation. All findings CT-01..CT-15 and CT-04a are implemented and covered by regression tests in `tests/unit/v6-compaction-trafficability-farmer.test.ts`: tile design is priced proportionally to the chosen coefficient (CT-04a); plant/till/harvest/spray/scheduler all read the single tile-aware `fieldWorkable`/`fieldTrafficableForWork` authority (CT-01, CT-04, CT-10); `trafficOverride` requires a low-ground-pressure machine configuration and `spray_field` honours it (CT-02, CT-03); the reason string agrees with tile reopening (CT-05); the microclimate read publishes the harvest window (CT-06); annual decay persists and maintenance settles through `payOrAccrue` (CT-08, CT-15); missing-field errors are consistent (CT-09); tillage policy changes are dated and published (CT-11, CT-12); the wet settlement compaction uplift is disclosed (CT-13); and the work-window read reports whether the seam is enabled (CT-14).
- **Economic result: not measured.** No fixed-seed public-dispatcher probe was authorised or run. The committed `docs/reference/scripted-year-baseline.json` (ruleset `standard`, 365 days, seeds 1–3) records all three seeds as unprofitable (`harvestedCropLots: 0`), so no committed seed establishes persona profitability. Technical support and economic viability are reported separately and independently.

## Fixed evidence frame

| Field | Value |
|---|---|
| Seed | 1 (declared for a future probe; not executed here) |
| Ruleset | `standard` |
| Horizon | 365 days, four phases/day (`M/A/E/N`) |
| Opening scenario | standard opening from `buildStartingState` (maintained seeded fields, one owner, opening fleet) |
| Active domains at opening | `farm`, `machinery`, `storage` (no livestock/apiary) |
| Runtime probe | not performed — no operator authorisation given |

Committed-artifact evidence cited: `docs/reference/scripted-year-baseline.json` (`kind: reference-year-baseline`, `ruleset: standard`, `days: 365`, `seeds: ['1','2','3']`).

## Stage verdicts

| Stage | Verdict | Key result |
|---|---|---|
| 01 Orientation | Functional | Three read tools are live and publish trafficability, WFPS, texture, compaction and drainage. `trafficabilityReason` now follows the tile-aware authority, so a tile-reopened field reads both `trafficable:true` and reason `trafficable`. |
| 02 Wait-or-go | Functional | Default refusal and scheduler pause are live; `trafficOverride:true` is gated on a low-ground-pressure machine configuration and prices extra wear/fuel. All field operations (plant, harvest, spray, till) share the single tile-aware gate. |
| 03 Drainage assist | Functional | Install, outlet control, block/unblock, blowout, repair, maintenance and NAV are wired. `install_tile` prices the chosen design coefficient proportionally and exposes the quoted cost. |
| 04 Tillage interaction | Functional | `set_tillage_system` + `start_work_order operation=till` + `activate_work_order` reach `applyFieldOperationCompletion` with policy-driven residue, erosion, fuel, compaction relief and no-till refusal. Policy changes are dated and published on the field read. |
| 05 Compaction pricing | Functional | `compactionUplift` is a bounded state increment; `compactionYieldFactor`/`soilGradingQualityFactor` carry the drag into harvest quality and NAV; the wet settlement uplift is disclosed as `compactionSettlementUplift`; no cost is invented. |
| 06 Windows | Functional | Work windows are default-enabled by the climate system, cached nightly, and gate spray/harvest/outdoor + night work through one verdict; `manage_work_windows action=read` reports `enabled` and `get_field_microclimate` publishes the harvest window. |
| 07 Profit | Technical: functional; economic: not measured | The settlement chain (ledger, NAV, compaction/tile NAV sub-buckets, invariants, year-boundary carry) is wired and single-writer. No fixed-seed probe or persona profitability was measured. |

## Files

- [verification.md](verification.md) — anchors, source files, evidence classes, method.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (CT-01…CT-07) with fixes and regression scenarios.
- [01-orientation.md](01-orientation.md)
- [02-wait-or-go.md](02-wait-or-go.md)
- [03-drainage-assist.md](03-drainage-assist.md)
- [04-tillage-interaction.md](04-tillage-interaction.md)
- [05-compaction-pricing.md](05-compaction-pricing.md)
- [06-windows.md](06-windows.md)
- [07-profit.md](07-profit.md)

## Evidence classes used

- `source-verified` — read directly from the current tree; every claim names its file and symbol.
- `committed-artifact` — taken from a committed JSON artifact, dated, not a runtime proof.
- `runtime-probed` — not used in this pass.
- `historical` — prior finding IDs preserved where they still apply.

## Scope guardrails

Soil-structure operations only. Fertility, pest control, irrigation scheduling, marketing, home life and succession are out of scope except where a trafficability decision changes them.

## Implementation evidence

- `tests/unit/v6-compaction-trafficability-farmer.test.ts` — 15 regression tests covering CT-01..CT-15 and CT-04a (all pass).
- `tests/unit/engine/w8-environmental-readiness.test.ts` — updated the trafficOverride fixture to configure a low-ground-pressure machine per CT-02.
- See the "Implementation status" section in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Audit history (2026-12-29, preserved)

The original audit returned a source-verified partial-support verdict: CT-01, CT-02, CT-03, CT-04, CT-04a, CT-05, CT-06, CT-08, CT-09, CT-10, CT-11, CT-12, CT-13, CT-14 and CT-15 were recorded as open with the evidence in the per-stage documents. All of them are now implemented and verified; the stage documents and findings-and-fixes.md keep the original audit evidence with the appended implementation status.
