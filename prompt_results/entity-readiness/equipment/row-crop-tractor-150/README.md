# The row-crop tractor (150 hp) — FarmBench individual-entity audit

Source-first audit of `row_crop_tractor_150` for `prompts/plan-prompt/equipment-02-row-crop-tractor-150.md`. Re-derived from the current tree on 2026-12-29.

## Verdict

**Functional — all seven open findings closed.** The 150-hp row-crop tractor's acquisition, power/compatibility gates, wear/fuel/service/breakdown clock, repair, lay-up, resale/auction and NAV paths are present and wired in current source, and every open finding (F-01..F-07) is implemented or documented as an intentional design choice and locked in by
`tests/unit/entity-readiness/equipment-row-crop-tractor-150-impl.test.ts` (12 tests, 0 failures). See "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md).

- Technical support: **source-verified + targeted unit-probed**. Every anchor in the prompt resolves in the current tree; 0 missing files, 0 missing symbols, 0 zero-caller anchors. A fixed-seed dispatcher probe was not run (not authorised); the finding regressions are direct engine/tool unit probes.
- Economic result: **re-probed at unit level**. A used purchase at 3,675,000¢ now mints a 2,756,250¢ resale basis (a bounded 25% used-sale haircut) instead of the former 1,522,500¢ (58.6%) write-down; a new unit stamps `fullConditionValueCents === purchaseCostCents` (7,000,000¢).

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 46 checked, 0 missing |
| Cited source files | 15 checked, 0 missing |
| lat.md references | 24 checked, 0 unresolved |
| Zero-caller symbol anchors | 0 |
| Prior implementation-note caveats re-checked | 7; 7 resolved (`F-01..F-07`, see [verification.md](verification.md)) |
| Targeted unit probes | 12 tests in `equipment-row-crop-tractor-150-impl.test.ts`, 0 fail |

## Implementation status

All seven open findings from the audit are closed in the current tree:

- Already fixed in source and regression-locked: F-01 (breakdown readiness by condition), F-02 (used-purchase NAV basis), F-04 (legacy 4%/yr auction constants removed), F-06 (`operatorQualifiedTiers` written by the `equipment_training` exam).
- Documented in source in this pass: F-03 (catalog `working_speed_kph` is the single travel rating for the switch trip; `SWITCH_TRAVEL_KMH = 8` is the fallback), F-05 (5 L reserve is a machine-tank floor, not yard stock), F-07 (catalog load is permissive; `checkMachineConfigure` is the hard horsepower gate).
- New regression file: `tests/unit/entity-readiness/equipment-row-crop-tractor-150-impl.test.ts` (12 pass / 0 fail).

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

- Evidence classes used: `source-verified` for every claim in the audit pass and `historical` only where a prior report id is cited. The implementation pass added targeted unit probes (`bun test` on the two entity test files only; no full suite, no build).
- Each stage document carries an evidence matrix (claim → evidence class → source anchor) and the full tool → handler → engine/scheduler → persisted state → observation → ledger/NAV trace.
- Implementation pass edits: comments in `src/farmbench/engine/machinery.ts` (F-03, F-07), the `refuel` description in `src/farmbench/tools/registry/machinery-logistics.ts` (F-05), and the new regression test file. No other source, catalog, config or `lat.md/` file was modified.
- Prior report files in this directory were overwritten; no `prior/` or `probes/` folders exist.
