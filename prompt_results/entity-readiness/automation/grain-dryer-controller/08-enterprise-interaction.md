# Stage 08 — Interaction with the enterprise it serves

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Controller requires a persisted grain dryer to act | `automation-effects.ts#autoGrainDrying` (`state.dryer === undefined` → `AUTOMATION_NO_DRYER`) | source-verified |
| Dryer out-of-service or condition 0 idles the controller | `automation-effects.ts#autoGrainDrying` (`AUTOMATION_DRYER_UNSERVICED`) | source-verified |
| Dryer condition/air temp is persisted state (`state.dryer`) | `state/types.ts#DryerAssetState`; `drying.ts#setDryingAirTempC` | source-verified |
| Night drying clears the wet-holding clock and reduces mycotoxin risk | `drying.ts#clearWetClockIfDry`; `storage-logistics.ts#wetHoldingHours`; `drying.ts#mycotoxinRiskIndex` | source-verified |
| Shrink/value/grade mutation persists in inventory | `automation-effects.ts#settleNightDriedLot` | source-verified |
| Named downstream read consumes the persisted delta | `tools/registry/observability.ts#get_storage_status` → `preSaleStorageRiskView` (`moisturePct`, `wetHoldingHours`, mycotoxin risk) | source-verified |
| Unpowered/failed controller is disclosed, not silent | `automation.ts#runNightAutomations` (`power_unavailable`, `AUTOMATION_RULE_ADVISORY`) + scheduler `AUTOMATION_EXECUTED` notices | source-verified |
| Control Night with no asset/rule mutates no automation state | `automation.ts#runNightAutomations` (charge helpers no-op; empty loops) | source-verified |

## Complete trace

- **Grain dryer asset competition.** `state.dryer` is a persisted fixed asset
  (optional on the opening farm). The Night effect refuses to run without one and
  tells the agent to `manage_storage`; `set_drying_temp` persists a provisional
  dryer (`id: 'dryer-on-farm'`, 500 bu/h, fuel 0.02 gal/bu/pt × 3.785 L/gal) and
  `dry_batch` uses the same `resolveDryer` fallback. `state.dryer` has
  `conditionPct`/`outOfService` gates honoured by both the Night path and the
  manual path; the controller idles on a broken dryer. (Note:
  `infrastructure-assets.ts#dryerServiceAdjustedBatch` and `#serviceDryer` have no
  live callers in `src/`; `set_drying_temp`/`dry_batch` are the live dryer
  seams.)
- **Wet-holding clock and mycotoxin risk.** `settleNightDriedLot` returns
  `clearWetClockIfDry(...)`, which clears `wetHoldingHours` /
  `wetHoldingLimitHours` only when the resulting `moisturePct` is at or below
  the crop's safe max; an overflow lot that stays above the safe ceiling keeps
  its clock and continues to accrue spoilage/mycotoxin risk. The lot's
  `moisturePct` is what `get_storage_status` / `preSaleStorageRiskView` reads,
  so the readout changes with the persisted delta.
- **Overflow semantics.** In the overflow branch the accepted fraction is
  dried to target, the remainder stays at original moisture, and the merged
  moisture is the acreage-weighted average; grade/value are recomputed on the
  merged quantity. See `GDC-F1` in stage 05 for the fuel defect (the state
  effect itself is correct; only the fuel price is mis-scaled).
- **Control Night (no asset, no power, no input, no rule).** The automation
  slice mutates nothing and produces no executions. (Surrounding mandatory
  Night passes — infrastructure failure rolls, drainage, waste, power — are
  independent of automation and may still mutate state; so a claim of
  whole-state immutability is not source-claimable without a runtime probe.)
- **Failure disclosure.** A rule that cannot run always yields an execution
  entry (`applied: false`, specific reason) and a notice:
  `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`; `power_unavailable` +
  `POWER_UNAVAILABLE`; worn-out → advisory instructing `service_automation`. The
  scheduler stamps `AUTOMATION_EXECUTED` for every entry. So the enterprise is
  not left silently unserved.
