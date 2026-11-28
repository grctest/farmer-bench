# Findings and fixes — resilient-power and automation farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). Every prior finding's exact symbol was re-opened; `power-system.ts`, `automation-assets.ts` and `operations.ts#get_power_status` were re-checked. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise. Persona params: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| M-39-1 | Medium | 2 | `generatorUsable` returns false whenever `automationAssets` exists without a live `generator_auto_transfer` asset (`power-system.ts:135-140`), even when the power seam has kW/fuel/autoTransfer. The observability half is FIXED: `get_power_status` now emits `installedSwitchConditionPct` and a purchase-install note (`operations.ts:1018-1043`). | src/farmbench/engine/power-system.ts#generatorUsable:124; src/farmbench/tools/registry/operations.ts#get_power_status:996 | source-verified | Derive usable capacity from installed assets when present, or keep the status enabling tool (`buy_automation assetKind=generator_auto_transfer`) when the asset is missing; prefer the former so a fuelled switch is not ignored. | A fuelled auto-transfer generator carries an outage after installation. | A fuel-only power record cannot silently carry load; status names the missing asset. |
| M-39-3 | Low | 5 | `buyAutomationAsset` ids are `AUTO-ASSET-${assets.length + 1}` (`automation-assets.ts:172`). A duplicate-per-kind/link guard now exists (`:154-161`) and no removal path exists, so ids are unique today; reuse would follow any future removal. | src/farmbench/engine/automation-assets.ts#buyAutomationAsset:142 | source-verified | Use a canonical monotonic sequence id (as `credit_request_seq` in scheduled disbursements) instead of array length. | Ids stay unique after an asset is removed and a new one installed. | Duplicate ids still fail `assertInfrastructureState` at commit. |
| L-39-2 | Low | 2 | `reportGridOutage` persists caller `cause` verbatim with no catalog/event validation (`power-system.ts:191`). | src/farmbench/engine/power-system.ts#reportGridOutage:167 | source-verified | Validate against known event ids or normalise to an enum before persisting; echo unknown strings as `unclassified` in the alert. | A storm event reports a catalog-backed cause. | An arbitrary string is rejected or echoed as unclassified without changing power logic. |
| E-39-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; the published reference belongs to the scripted driver. | committed-artifact / source-only | committed-artifact | Authorize a fixed-seed 365-day persona probe recording `seed`, `rulesetId`, opening scenario and horizon; compare repeated-outage and no-backup NAV. | Backup strategy yields higher persona NAV than no-backup control. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **M-39-1 — STILL OPEN (source-verified), partially mitigated.** Helper gate at `power-system.ts:135-140` unchanged; status disclosure added at `operations.ts:1018-1043`.
- **M-39-3 — STILL OPEN (source-verified), latent.** Id formula unchanged; duplicate guard added, no removal path.
- **L-39-2 — STILL OPEN (source-verified).** Verbatim cause persistence unchanged.

## Now-fixed items (resolved since earlier audits, re-verified current)

- M-39-1 observability half — `get_power_status` now exposes installed switch condition and purchase-install note. **source-verified.**
