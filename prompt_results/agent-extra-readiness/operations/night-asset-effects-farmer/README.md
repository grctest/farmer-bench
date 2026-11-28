# Audit index — night-asset-effects-farmer

**Prompt:** `prompts/extra-prompts/operations/15-night-asset-effects-farmer.md`  
**Lens:** Powered, serviced automation assets apply their night effect and wear once per night.  
**Verdict:** PARTIAL — once-per-night/power/service gates live; telemetry and seeded evidence missing

## Evidence legend

- **source-verified** — file/symbol traced in current `src/` with a named live caller chain.
- **runtime-probed** — freshly re-run against current source with `--seed 1` (or a module-level probe importing current symbols).
- **committed-artifact** — pre-existing committed probe output retained as evidence; not re-run this audit.

## Stage index

| Doc | Stage | Verdict |
|---|---|---|
| 01-orientation.md | Orientation — asset, power and service state | Partial: state exists, no rule-binding view |
| 02-asset-profiles.md | Asset profiles | Works |
| 03-power-gate.md | Power gate | Works |
| 04-service-gate.md | Service gate | Works |
| 05-use.md | Use — once-per-night wear | Works |
| 06-night-effect.md | Night effect | Works |
| 07-negative-probe.md | Negative probe — cut power / lapse service | Works (effect stops), telemetry misleading |
| 08-evidence-and-settlement.md | Evidence and settlement | Gap — no seeded automation evidence |

## What works

- `AUTOMATION_ASSET_PROFILES` is defined at `automation-profiles.ts:65` and re-exported by `automation-assets.ts`; it governs capital, maintenance, power and residual-labour bands and is consumed by `buyAutomationAsset`/`runNightAutomations` (source-verified).
- `powerAvailable` (`power-system.ts:155`) is a real gate: `automation.ts:601` and `:547` refuse an asset when power is unavailable and record `power_unavailable` (source-verified).
- `serviceAutomationAsset` (`automation-assets.ts:444`, tool at `tools/registry/operations.ts:904`) restores eligibility after wear (source-verified).
- `useAutomationAsset` is called once per asset per Night through the `wornAssets` dedup (`automation.ts:591`, `:138`), so multiple rules cannot double-charge wear (source-verified).
- `applyAutomationEffect` (`automation-effects.ts:507`) is invoked by `executeAutomationAsset` (`automation.ts:127`) from `runNightAutomations` once per bound asset per Night; effects post through inventory/herd seams (source-verified).

## Open findings

| ID | Severity | Summary |
|---|---|---|
| F1 | Medium | All automation refusals announced as AUTOMATION_EXECUTED |
| F2 | Low | Full-season asset-effect evidence not produced by the no-op driver |

## Now-fixed / resolved

- **Doc claimed "continuous automation" with no rule — resolved** — `lat.md/scheduler.md#Capital automation:73` now states that a serviced, powered asset acts at Night only when an enabled rule binds it, and `automation.ts:583-587` documents the rule authority. The rule requirement remains, but the hidden doc/behavior mismatch is gone. (source-verified)
- **Notice-only camera/generator charged wear — resolved** — `NO_OP_EFFECT_CODES` (`automation.ts:54-60`) now includes `AUTOMATION_SECURITY_MONITORED` and `AUTOMATION_GENERATOR_READY`; `executeAutomationAsset:134-140` therefore does not wear an asset that only emits a same-state notice. (source-verified)
- **Profile symbol citation drift — resolved** — `lat.md/scheduler.md#Capital automation:73` now links `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (the definition file) rather than only the re-export. (source-verified)

Three prior findings are now fixed (doc mismatch, phantom wear, profile citation). Two open findings remain: misleading execution notices and no seeded asset evidence.

See `findings-and-fixes.md` for exact file/symbol fixes and caller chains.
