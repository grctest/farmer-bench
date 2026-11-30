# Findings and fixes — resilient-power and automation farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### M-39-1 — Medium — `generatorUsable` returns false whenever `automationAssets` exists without a live `generator_auto_transfer` asset (`power-system

**Finding (source-verified).** `generatorUsable` returns false whenever `automationAssets` exists without a live `generator_auto_transfer` asset (`power-system.ts:135-140`), even if the power seam has kW, fuel and autoTransfer. Observability is fixed: `get_power_status` emits `installedSwitchConditionPct` and an install note (`operations.ts:1026-1037`). Applies to stage(s) 2.

**Fix.** Derive usable capacity from installed assets when present, or keep the enabling tool (`buy_automation assetKind=generator_auto_transfer`) surfaced when the asset is missing; prefer the former so a fuelled switch is not ignored.

**Positive regression scenario (proposed).** A fuelled auto-transfer generator carries an outage after installation.

**Negative regression scenario (proposed).** A fuel-only power record cannot silently carry load; status names the missing asset.

### L-39-2 — Low — `reportGridOutage` persists caller `cause` verbatim with no catalog/event validation (`power-system

**Finding (source-verified).** `reportGridOutage` persists caller `cause` verbatim with no catalog/event validation (`power-system.ts:191`). Applies to stage(s) 2.

**Fix.** Validate against known event ids or normalise to an enum before persisting; echo unknown strings as `unclassified` in the alert.

**Positive regression scenario (proposed).** A storm event reports a catalog-backed cause.

**Negative regression scenario (proposed).** An arbitrary string is rejected or echoed as unclassified without changing power logic.

### M-39-3 — Low — `buyAutomationAsset` assigns `AUTO-ASSET-${assets

**Finding (source-verified).** `buyAutomationAsset` assigns `AUTO-ASSET-${assets.length + 1}` (`automation-assets.ts:172`); a duplicate-per-kind guard exists (`:154-161`) and there is no removal path, so ids are unique today but reuse would follow any future removal. Applies to stage(s) 5.

**Fix.** Use a canonical monotonic sequence id (as `credit_request_seq` in credit handlers) rather than array length.

**Positive regression scenario (proposed).** Ids stay unique after an asset is removed and a new one installed.

**Negative regression scenario (proposed).** Duplicate ids still fail `assertInfrastructureState` at commit.

### E-39-1 — Economic — No fixed-seed persona run; committed reference belongs to the scripted driver

**Finding (source-verified).** No fixed-seed persona run; committed reference belongs to the scripted driver. Applies to stage(s) 7.

**Fix.** Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare repeated-outage and no-backup NAV.

**Positive regression scenario (proposed).** Backup strategy yields higher persona NAV than the no-backup control.

**Negative regression scenario (proposed).** Seed-1 reference loss is not attributed to this persona.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **get_power_status installed-switch condition / purchase-install note (M-39-1 observability half) — resolved (source-verified).** Closed by: tools/registry/operations.ts#get_power_status (installedSwitchConditionPct + install note at :1026-1037).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`. Changed files: `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/infrastructure-assets.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
