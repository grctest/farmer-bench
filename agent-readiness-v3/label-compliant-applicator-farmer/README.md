# The label-compliant applicator farmer - agentic readiness audit (v3)

## Scope

This folder audits one narrow strategy: a "label lawyer" whose entire edge is legality. The agent checks every crop-protection label for rate, crop, stage, buffer, pollinator, re-entry, drift, and resistance rules before letting an application leave the tank. The question is whether that narrow label tech tree works end-to-end through the **public tool surface** over a 365-day season. Pest-threshold strategy, sprayer cleaning, ticket writing, marketing, home life, and succession are out of scope except where a label decision directly changes them.

This is a fresh v3 analysis. This is prompt 84 (new), so no `agent-readiness/` or `agent-readiness-v2/` folder existed; some findings overlap independently with `agent-readiness-v3/sprayer-hygiene-farmer/` F-04/F-05 (shared label engine) and were re-derived here from current code and seed-1 probes.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/compliance-trade`, `lat.md/precision-agronomy`, `lat.md/community-welfare`, `lat.md/crops`, `lat.md/tool-domains`, `lat.md/agent-readiness`, and `lat.md/testing-readiness`.
- Adopted the persona of an agent playing a full 365-day season through public tools with fixed seed `1`; no live model provider was used.
- Probes used `createRun({ seed: '1' }) -> createSession -> invokeTool` via Bun at `/workspace/.tools/bun`. Because the shared workspace filesystem intermittently returned `EIO`, probes were executed against a byte-for-byte copy of the current `src/farmbench` tree plus its installed dependencies; all findings were then checked against the current source paths in `/workspace/farmer-bench/src`.
- "Probe" means reproduced through the dispatcher on seed `1`; "code-read" means confirmed by direct source inspection. All cited `src/<path>:<line>` locations were checked against the current tree.

## Bottom line (fresh)

The label engine is **real, data-driven, and settled**, but for this persona it is **an advisory penalty system, not a gate** in the default `standard` ruleset. `checkApplicationLabel` and `applicationViolationReasons` evaluate every published cut and return coded reasons, and `applySprayLabelChecks` records each cut as a compliance violation; yet `createSprayWorkOrder` explicitly "records, never blocking" (`src/farmbench/tools/registry-work-orders.ts:1080-1099`). A seed-1 probe booked a 5 L/ac broadleaf spray against a 2.5 L/ac ceiling and got `OK` with `warnings: ["rainfast_not_met","over_rate:5L/ac","plant_back_interval"]`; the order completed, consumed inventory, wrote `sprayDamage`, set REI, and produced a drift complaint. The only hard refusals are (a) scouting-threshold/resistance at `spray_field` (`src/farmbench/tools/registry/field-work.ts:93-134`), (b) unclean changeover, inventory/setup/tank-mix validation, and (c) a narrow `realism_v1` zoned legal-mirror block for PHI/REI/PLANT_BACK/BUFFER.

What works now: the label table and single checker (`:340`, `:515`), all reason codes, per-zone blocks when zones and optional legal context are supplied (probe: `LABEL_VIOLATION` with `BUFFER` and `REI` blocks), real REI block at activation, real drift-complaint/standing damage, real efficacy/seedbank/carryover settlement, and priced fines through the nightly inspection lottery (seed-1 year: spray_label 5000c + spray_rainfast 4000c + spray_plant_back 8000c all inspected and fined).

What breaks the persona now:

1. **CRITICAL (NEW):** the flagship gate never refuses an off-label pass in `standard` - violations are only priced after a 10% nightly inspection lottery. The persona's "never-rejected spray program" is indistinguishable from a reckless one at booking time.
2. **HIGH (NEW):** no tool exposes the label table. `get_document` is a stub returning `document <id>` for any id (`src/farmbench/tools/registry/documents.ts:14-25`); product catalog notes carry only rate/REI hints. The agent cannot read rate, crop, stage, buffer, pollinator, wind, or resistance ceilings before ordering.
3. **HIGH (NEW):** gate inputs are absent from observation - `buildObservation` shows crop stage but not distance-to-water, REI clock, annual applied rate, or resistance (`src/farmbench/engine/observe.ts:648-683`). The zoned block only fires if the caller supplies `distanceToSensitiveM` / `hoursSinceApplication` / `plantBackElapsedDays` / `harvestDay` itself.
4. **HIGH (NEW):** a spurious `PLANT_BACK` violation is recorded on the first-ever spray of ground that never carried a crop (`plantBackMet(undefined, 14)` is false, `src/farmbench/engine/application-constraints.ts:255-264`); the seed-1 year paid an $80 fine for it. The zone gate already guards this with `plantBackKnown` (`src/farmbench/tools/work-order-label-checks.ts:330,368`).
5. **HIGH (NEW):** the resistance rotation the persona relies on is not the resistance the game uses. `RESISTANCE_SAME_MODE_TRIP`/`resistanceFactorAfterSpray` (`:1296,1307`) have no live caller in `standard`; booking uses `sprayApplications * 0.05 >= 0.9` with no product-mode concept, and no tool exposes mode-of-action.
6. **HIGH (still-open):** no profitable label-clean year. The seed-1 365-day probe ends at profit **-5,817,405c** (`completed`) after fines; the published reference is unprofitable on all three seeds. This is the known fixed-cost/yield calibration gap, not a label defect.
7. **MEDIUM (NEW):** in `realism_v1`, a zoned spray resolves zone acres from `field.zones` before `managementZones`; the realism zone `Z-01` is the whole 40-acre field, so a 13.333-acre management-zone spray consumed 40 acres of product (`src/farmbench/tools/registry-work-order-zones.ts:218-224`).

## Findings at a glance

| ID | Severity | Status (FIXED/still-open/NEW) | Summary |
|---|---|---|---|
| F-01 | Critical | NEW | Standard label checks price but never block; off-label pass books and completes. |
| F-02 | High | NEW | No tool publishes the label table; `get_document` returns a stub string. |
| F-03 | High | NEW | Buffer, REI, annual-rate and resistance inputs absent from observation. |
| F-04 | High | NEW | Spurious PLANT_BACK violation on never-cropped ground; real fine. |
| F-05 | High | NEW | Zone blocks are realism-only, four reasons, and need caller-supplied hidden context. |
| F-06 | High | NEW | Same-mode resistance helper unused; booking gate ignores mode of action. |
| F-07 | Medium | NEW | `REI_OVERRIDE_MODES` and `reiEntryOutcome` published but unused by live activation. |
| F-08 | Medium | NEW | Drift complaints and standing damage are live; `driftComplaintRisk` and spray-ticket drift/stop helpers are dead. |
| F-09 | Medium | NEW | Zoned spray resolves whole-field acres (40) for a 13.333-acre zone. |
| F-10 | High | still-open | No profitable label-clean 365-day year; calibration needs external data. |
| F-11 | Medium | NEW | Two conflicting "label rate" authorities (catalog notes vs `CROP_PROTECTION_LABELS`). |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) - crop stage, buffers, wind, REI, resistance visibility.
- [stage-2-label-table.md](stage-2-label-table.md) - product labels as data and their agent-facing exposure.
- [stage-3-gate-checks.md](stage-3-gate-checks.md) - the single checker, reason codes, and what actually blocks.
- [stage-4-zone-blocks.md](stage-4-zone-blocks.md) - realism_v1 per-zone legal-mirror blocks.
- [stage-5-rejection-taxonomy.md](stage-5-rejection-taxonomy.md) - blocking vs priced reasons and handling paths.
- [stage-6-consequences.md](stage-6-consequences.md) - REI entry, drift complaints, standing, resistance, fines.
- [stage-7-profit.md](stage-7-profit.md) - seed-1 365-day economics of gated vs ungated passes.
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **Critical** - the persona's defining mechanic cannot engage through the public dispatcher.
- **High** - a core label decision is unobservable, mis-signalled, or cannot make the strategy viable.
- **Medium** - degraded information, dead helper, recoverability, or comparability; a workaround may exist.
- **NEW** - surfaced by this v3 audit.
- **still-open** - known cross-persona gap confirmed again here.
- **FIXED** - formerly broken path verified resolved (none in this scenario's scope).
