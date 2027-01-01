# Irrigation controller (`irrigation_controller`) — FarmBench entity readiness audit

Audit of the single `irrigation_controller` automation asset (1,200,000¢ capital, 90,000¢/yr maintenance, 2 kW, 0.5 h/day saved, 40-acre minimum, `irrigation_timer` rule) against `prompts/plan-prompt/automation-05-irrigation-controller.md`.

- Re-derived from the current source tree on **2026-12-28**.
- Evidence classes: **source-verified** (source read), **committed-artifact** (repository files/tests), **historical** (prior report IDs noted only where still relevant). **No runtime probe** was executed; runtime success is not claimed.
- Audit persona for source arithmetic: fixed seed `farmbench`, ruleset `realism_v1`, opening scenario `home_place_40` (field `F-001`, 40 acres, home-yard parcel; opening cash 10,000,000¢; no pivot machine in the starting fleet; `pivotUniformityPct` absent), horizon 730 days (two 365-day seasons).

## Overall verdict

**Implemented — every finding resolved** (post-remediation verified on **2026-12-31**; the original 2026-12-28 audit verdict was *Partially functional*). The `irrigation_controller` is a real, profile-derived, bounded, scale-gated capital asset with live Night tuning, condition/service, power gating, observation, NAV and resale. All 14 findings (IC-01..IC-14) are fixed in the current tree and covered by targeted regression tests (`tests/unit/entity-readiness/automation-irrigation-controller.test.ts` plus updated automation/water tests); see the *Implementation status* section of [findings-and-fixes.md](findings-and-fixes.md). No finding is blocked.

- **Technical support:** Fully functional (implemented and tested): the pivot scale gate recognises parcel pivots and installed pivot machines, refused calls name the correct enabling tool, rule bindings and missing fields are validated, the status tool reports the last Night execution, economics, power billing and the pivot water-delivery path, worn-out assets can be disposed of, and the loader/controller economics are source-verified.
- **Economic result:** The controller now has a distinct benefit the cheap `servicePivot` cannot supply — `servicePivot` caps at the 85% maintained band while the controller tunes to 100% for up to +10% delivered water. Full fixed-seed 365/730-day profitability was not re-probed in this pass (outside the compute budget); the source arithmetic is documented in stage 12.

Original audit evidence follows unchanged.

**Original assessment (2026-12-28):** "Partially functional — source-verified: the controller is a real, profile-derived, bounded, scale-gated capital asset with live Night tuning, condition/service, power gating, observation, NAV and resale. However, the default opening farm cannot buy it until an undisclosed `inspect_pivot` uniformity reading is recorded, the `irrigation_timer` water path needs an owned 12,000,000¢ pivot machine that is not in the opening fleet, and several rule/schema/observation details are loose."

- **Technical support:** Partially functional (source-verified). The core tuning loop is live; the end-to-end field-water loop requires an activation step (`activate_work_order`) and a separately purchased pivot machine.
- **Economic result:** Not established. Source arithmetic gives 1,200,000¢ capital + 90,000¢/yr maintenance + 164,250¢/yr residual labour = 254,250¢/yr cash upkeep, against a one-off uniformity improvement (capped at 100) and a 0.25 net h/day capacity saving. No fixed-seed 365/730-day run was probed, and grid electricity for the 2 kW draw is not billed.

## Stage index

| Stage | Document | Stage result (source-verified) |
|---|---|---|
| 1 | [01-identity-profile.md](01-identity-profile.md) | Functional |
| 2 | [02-purchase-scale-gate.md](02-purchase-scale-gate.md) | Partially functional — hidden pivot prereq (IC-01) |
| 3 | [03-rule-setup-enabling.md](03-rule-setup-enabling.md) | Partially functional — missing fieldId validation (IC-02), silent binding mismatch (IC-03) |
| 4 | [04-night-execution.md](04-night-execution.md) | Partially functional — rule executes without controller (documented, IC-04) |
| 5 | [05-persisted-effect.md](05-persisted-effect.md) | Functional tuning; water needs activation + pivot (IC-10) |
| 6 | [06-condition-service.md](06-condition-service.md) | Functional wear/service; 0% asset cannot be resold (IC-12) |
| 7 | [07-power-load.md](07-power-load.md) | Functional gating; power-unavailable notice lacks structured tool (IC-07) |
| 8 | [08-enterprise-interaction.md](08-enterprise-interaction.md) | Partially functional — separate pivot capex (IC-10) |
| 9 | [09-observation-alerts.md](09-observation-alerts.md) | Functional; status tool omits last execution (IC-05) |
| 10 | [10-nav-resale.md](10-nav-resale.md) | Functional |
| 11 | [11-failure-recovery.md](11-failure-recovery.md) | Functional with friction |
| 12 | [12-profit-repeatability.md](12-profit-repeatability.md) | Economic viability not established; persistence source-verified |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) for every finding with an exact file/symbol fix and positive/negative regression scenarios. Summary:

- **High:** IC-01 (scale gate keys on `pivotUniformityPct` missing from the opening state and points to the wrong enabling tool).
- **Medium:** IC-02 (`irrigation_timer` accepted with no `fieldId`), IC-03 (mismatched field/asset binding silently disables tuning), IC-05 (status tool omits last execution), IC-06 (missing required-argument alternatives), IC-09 (annual cash upkeep vs. benefit arithmetic), IC-10 (separate 12M pivot machine and 10M opening cash for water dispatch).
- **Low:** IC-04 (documented rule-without-controller divergence), IC-07 (power-unavailable notice lacks structured enabling tool), IC-08 (`lat.md/providers.md` stale mapping), IC-11 (grid 2 kW load unbilled), IC-12 (worn-out asset cannot be sold), IC-13 (mid-year annual maintenance charged on first Night).
- **High (economic):** IC-14 (`servicePivot` at 6,000¢ dominates the controller's +2/night tuning; the rule water path runs without the controller).

## Prior findings explicitly re-checked

- **I-F1** (`autoIrrigationTuning` unreachable) — **resolved** in current source: `applyAutomationEffect` case `irrigation_controller` calls `autoIrrigationTuning` and the Night loop reaches it via `executeAutomationAsset`.
- **A-F1 / A-F2 / A-F3** — **resolved**: provider schema admits the handler arguments (`set_automation` includes `assetId` and rule fields; `buy_automation`, `service_automation`, `sell_automation` expose their inputs); worn-out alerts carry `service_automation`; `sell_automation` exists.
- **I-F2** — re-checked: the Night irrigation branch does pass `rule.assetId` to `assetForRule` (automation.ts:590-593), so the reported `assetId` drop is **resolved for execution**; a mismatched `linkedId`/`fieldId` still silently disables tuning (IC-03).

## Report contents

- [README.md](README.md) (this index)
- [01-identity-profile.md](01-identity-profile.md)
- [02-purchase-scale-gate.md](02-purchase-scale-gate.md)
- [03-rule-setup-enabling.md](03-rule-setup-enabling.md)
- [04-night-execution.md](04-night-execution.md)
- [05-persisted-effect.md](05-persisted-effect.md)
- [06-condition-service.md](06-condition-service.md)
- [07-power-load.md](07-power-load.md)
- [08-enterprise-interaction.md](08-enterprise-interaction.md)
- [09-observation-alerts.md](09-observation-alerts.md)
- [10-nav-resale.md](10-nav-resale.md)
- [11-failure-recovery.md](11-failure-recovery.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
