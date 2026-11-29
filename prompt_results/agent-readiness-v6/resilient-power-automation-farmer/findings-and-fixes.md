# Findings and fixes — resilient-power and automation farmer (re-run 2026-11-29)

**Current source HEAD `b170effb`.** `power-system.ts`, `automation-assets.ts`, `operations.ts` and the enlarged `infrastructure-assets.ts` were re-opened; every prior finding's exact symbol was re-verified. Regression scenarios are **proposed, not executed**. Evidence **source-verified** unless labelled. Persona: seed `--seed 1` (not executed), `standard`, default opening, 365 days.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| M-39-1 | Medium | 2 | `generatorUsable` returns false whenever `automationAssets` exists without a live `generator_auto_transfer` asset (`power-system.ts:135-140`), even if the power seam has kW, fuel and autoTransfer. Observability is fixed: `get_power_status` emits `installedSwitchConditionPct` and an install note (`operations.ts:1026-1037`). | src/farmbench/engine/power-system.ts#generatorUsable:124; src/farmbench/tools/registry/operations.ts#get_power_status:1001 | source-verified | Derive usable capacity from installed assets when present, or keep the enabling tool (`buy_automation assetKind=generator_auto_transfer`) surfaced when the asset is missing; prefer the former so a fuelled switch is not ignored. | A fuelled auto-transfer generator carries an outage after installation. | A fuel-only power record cannot silently carry load; status names the missing asset. |
| M-39-3 | Low (latent) | 5 | `buyAutomationAsset` assigns `AUTO-ASSET-${assets.length + 1}` (`automation-assets.ts:172`); a duplicate-per-kind guard exists (`:154-161`) and there is no removal path, so ids are unique today but reuse would follow any future removal. | src/farmbench/engine/automation-assets.ts#buyAutomationAsset:142 | source-verified | Use a canonical monotonic sequence id (as `credit_request_seq` in credit handlers) rather than array length. | Ids stay unique after an asset is removed and a new one installed. | Duplicate ids still fail `assertInfrastructureState` at commit. |
| L-39-2 | Low | 2 | `reportGridOutage` persists caller `cause` verbatim with no catalog/event validation (`power-system.ts:191`). | src/farmbench/engine/power-system.ts#reportGridOutage:167 | source-verified | Validate against known event ids or normalise to an enum before persisting; echo unknown strings as `unclassified` in the alert. | A storm event reports a catalog-backed cause. | An arbitrary string is rejected or echoed as unclassified without changing power logic. |
| E-39-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; committed reference belongs to the scripted driver. | `docs/reference/scripted-year-baseline.json` (committed-artifact) | committed-artifact / source-only | Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare repeated-outage and no-backup NAV. | Backup strategy yields higher persona NAV than the no-backup control. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **M-39-1 — STILL OPEN (source-verified), partially mitigated.** Helper gate `power-system.ts:135-140` unchanged; status disclosure added at `operations.ts:1026-1037`.
- **M-39-3 — STILL OPEN (source-verified), latent.** Id formula unchanged; duplicate guard retained; no removal path.
- **L-39-2 — STILL OPEN (source-verified).** Verbatim cause persistence unchanged.
- **M-39-1 observability half — FIXED (re-verified).**

## Now-fixed items
- `get_power_status` installed switch condition and purchase-install note. **source-verified.**

## Not re-probed
No dispatcher run, `bun test`, check chain, script or live provider was executed; no runtime success or persona profitability claimed.
