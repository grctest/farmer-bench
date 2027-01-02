# Combine (used class 7) — individual-entity audit

Prompt: `prompts/plan-prompt/equipment-05-combine-class7.md`.
Audit date: 2026-12-29. Source re-derived from the current tree only.

## Post-remediation verdict (2027-01-02)

**Fully functional** — source-verified. Every finding raised in the original
audit (CC7-01..CC7-07) is implemented and covered by a regression test; see
`findings-and-fixes.md` → "Implementation status" for the per-finding evidence.
No fixed-seed dispatcher probe was executed, so runtime success is not claimed;
the verdict is source-verified plus targeted unit-test evidence.

- **Technical support: Fully supported (source-verified).** The combine-loss
  authority is single (`harvest.ts#combineLossFromSettings` /
  `COMBINE_SETTING_SAFE_WINDOW`), the grain-tank level/capacity is published by
  `get_machinery_status` and the observation machinery view, the opening combine
  NAV equals its published sale quote with the catalog anchor disclosed
  separately, `unload_grain` honours the `structureId`/`structure_id` aliases,
  and the breakdown/repair/relist rules are documented and tested.
- **Economic result: source-consistent, still not runtime-probed.** Opening
  combine `resaleValueCents` = sale quote = 825,000¢ (anchor 5,500,000¢ disclosed
  as `catalogResaleAnchorCents`); a used purchase now mints its full-condition
  basis through `usedMarketFullConditionBasisCents` instead of 2,066,250¢. No
  365-day run was executed.

## Overall verdict (pre-remediation audit snapshot, 2026-12-29)

**Partially functional** — source-verified. The class-7 combine's loop is
implemented end to end in current source (catalog row → `buy_machine`/`lease_machine` →
configure/calibrate → harvest → combine loss → grain tank → `unload_grain` →
storage → wear/service/breakdown/repair → winter lay-up/cold exposure →
`sell_machine`/auction → NAV and scoring), but three real defects and several
documented-versus-implemented drifts remain. No fixed-seed dispatcher probe was
executed, so no runtime success is claimed.

- **Technical support: Partially supported.** All named anchor symbols resolve
  in `src/`, the dispatcher/Night observers and invariants are wired, but the
  prompt's combine-window loss authority (`COMBINE_SETTING_WINDOWS`,
  `combineRotorLossPct`, `crackedGrainDockPct`, `applyCombineLoss`) is shadowed
  by a different live settlement formula (`combineLossFromSettings`), the grain
  tank level is persisted but not observable through `get_machinery_status`, and
  the starting `5,500,000¢` resale anchor does not match the `825,000¢` NAV mark.
- **Economic result: not established.** No 365-day run was executed. Source
  arithmetic shows the opening combine carries `825,000¢` NAV against a
  `5,500,000¢` catalog anchor, and a used purchase at `4,987,500¢` mints a
  `2,066,250¢` asset, so the advertised economics are not reproduced by the
  shipped valuation path.

## Assumed scenario for this audit

| Field | Value |
|---|---|
| Seed | not fixed — no runtime probe run |
| Ruleset | `standard` (default) |
| Opening scenario | `buildStartingState(catalog)` — one `combine_class7` at condition 60, 4,100 h, `resale_value_cents` 5,500,000 |
| Horizon | 365 days / 1,460 ticks (not exercised) |
| Evidence classes used | `source-verified` (all claims), `committed-artifact` (none relied on) |

## Evidence summary

| Check | Result |
|---|---|
| Cited source anchors resolved | 55+ / 55+ (all listed in verification.md) |
| Cited source files present | 32 / 32 |
| `lat.md` references resolved | 23 / 23 |
| Runtime probes | 0 (not authorized; runtime not re-probed) |
| Findings | 2 High, 1 Medium, 4 Low |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Docs read first: every non-test Markdown file directly under `lat.md/`,
  plus root `README.md` and `CHANGELOG.md` (spot-checked).
- Then current `src/` was traced from `TOOL_REGISTRY` through
  `providerVisibleTools` → `availableToolsForState` → `validateToolArgs` →
  `invokeTool` → handler → engine mutation → Night/scheduler caller →
  observation → ledger/NAV → invariants.
- All material claims are labelled **source-verified**; no
  **runtime-probed** claim is made. Arithmetic is source-derived.
- No source, test, catalog, config or `lat.md/` file was modified.

