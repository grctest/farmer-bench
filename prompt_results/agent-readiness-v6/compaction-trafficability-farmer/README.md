# The compaction-and-trafficability farmer

Audit of `prompts/scenario-prompts/59-compaction-trafficability-farmer.md` against the current tree (re-derived 2026-12-29 from `src/` and `lat.md/`).

## Verdict

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support: partial.** Every gate in the loop is registered, provider-visible, phase-correct and wired to a live handler and engine mutation. Two source-verified defects break the persona's core edge: a tile can be bought at a caller-chosen 50 mm/day design coefficient for the flat per-acre price (economic exploit), and the tile-reopened trafficability state does not reach the `plant_field` / `start_work_order` booking gates (the reopened field is still refused as saturated). The previously noted CT-01 and CT-02 remain open.
- **Economic result: not established.** No fixed-seed public-dispatcher probe was authorised or run. The committed `docs/reference/scripted-year-baseline.json` (ruleset `standard`, 365 days, seeds 1–3) records all three seeds as unprofitable (`harvestedCropLots: 0`), so no committed seed establishes persona profitability. Technical support and economic viability are reported separately and independently.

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
| 01 Orientation | Partial | Three read tools are live and publish trafficability, WFPS, texture, compaction and drainage. `get_field_status.trafficabilityReason` reports the raw-soil reason, so a tile-reopened field reads `trafficable:true` with reason `saturated`. |
| 02 Wait-or-go | Partial | Default refusal and scheduler pause are live; `trafficOverride:true` prices extra wear/fuel. Gates are not shared: `spray_field` has no override path and silently ignores the declared flag; `plant_field`/`start_work_order` use raw-soil checks that ignore tile reopening. |
| 03 Drainage assist | Partial with a High finding | Install, outlet control, block/unblock, blowout, repair, maintenance and NAV are wired. `install_tile` accepts a caller `drainageCoefficientMmPerDay` (1–50) at the fixed per-acre install price. |
| 04 Tillage interaction | Functional (source-verified) | `set_tillage_system` + `start_work_order operation=till` + `activate_work_order` reach `applyFieldOperationCompletion` with policy-driven residue, erosion, fuel, compaction relief and no-till refusal. |
| 05 Compaction pricing | Functional (source-verified) | `compactionUplift` is a bounded state increment; `compactionYieldFactor`/`soilGradingQualityFactor` carry the drag into harvest quality and NAV; no cost is invented. |
| 06 Windows | Functional (source-verified) | Work windows are default-enabled by the climate system, cached nightly, and gate spray/harvest/outdoor + night work through one verdict. Minor: the microclimate read omits the harvest window. |
| 07 Profit | Not verifiable (economic) | The settlement chain (ledger, NAV, compaction/tile NAV sub-buckets, invariants, year-boundary carry) is wired and single-writer, but no fixed-seed probe or persona profitability was measured. |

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
