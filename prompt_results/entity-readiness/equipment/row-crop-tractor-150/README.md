# The row-crop tractor (150 hp) — FarmBench individual-entity audit

Source-first audit of `row_crop_tractor_150` for `prompts/plan-prompt/equipment-02-row-crop-tractor-150.md`. Re-derived from the current tree on 2026-12-29.

## Verdict

**Partially functional** — the 150-hp row-crop tractor's acquisition, power/compatibility gates, wear/fuel/service/breakdown clock, repair, lay-up, resale/auction and NAV paths are present and wired in current source, but several documented expectations do not match the live mechanics (breakdown readiness by condition, used-purchase NAV basis, 30 kph switch travel vs 8 kph, 4%/yr auction age curve) and no fixed-seed dispatcher probe was authorised.

- Technical support: **source-verified only**. Every anchor in the prompt resolves in the current tree; 0 missing files, 0 missing symbols, 0 zero-caller anchors. Runtime was not re-probed (fixed seed, ruleset, horizon recorded in [verification.md](verification.md)).
- Economic result: **not re-probed**. Source arithmetic shows a used purchase at 3,675,000¢ carries a ~1,522,500¢ NAV basis, an immediate ~58.6% write-down (see F-02).

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 46 checked, 0 missing |
| Cited source files | 15 checked, 0 missing |
| lat.md references | 24 checked, 0 unresolved |
| Zero-caller symbol anchors | 0 |
| Prior implementation-note caveats re-checked | 7; 5 resolved, 2 open (see [verification.md](verification.md)) |
| Runtime probes | 0 (not authorised) |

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

- Evidence classes used: `source-verified` for every claim in this pass and `historical` only where a prior report id is cited. No `runtime-probed` claims were made.
- Each stage document carries an evidence matrix (claim → evidence class → source anchor) and the full tool → handler → engine/scheduler → persisted state → observation → ledger/NAV trace.
- No `bun test`, full check chain, or live model provider was run. `src/`, tests, catalogs, config and `lat.md/` were not modified.
- Prior report files in this directory were overwritten; no `prior/` or `probes/` folders exist.
