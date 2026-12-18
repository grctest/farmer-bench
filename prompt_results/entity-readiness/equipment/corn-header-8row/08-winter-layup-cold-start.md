# Stage 8 — Winter, cold and storm exposure

**Stage verdict: Fully functional**

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified**; runtime behavior not re-probed.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| `lay_up_machine` provider-visible with non-destructive codes | Pass | `tools/registry/machinery-logistics.ts#layUpToolEntry` 1517–1703: `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY`; one 8,500c ledger line (1642–1658) | source-verified |
| Stored header takes storm/flood damage; can be protected | Pass | `engine/infrastructure-assets.ts#applyMachineStormDamage` 1477–1534 (uncovered fleet incl. headers), called from `engine/events.ts` 1196–1201; `#protectAssetsFromFlood` 1670–1735 stamps machines, reachable via `tools/registry/infrastructure.ts:938` | source-verified |
| Covered winter lay-up produces no cold loss | Pass | `machinery-system.ts#applyMachineColdExposure` 2622–2628 skips `layUpCoverActive`; `machinery.ts#machineColdExposureLossPct` 1615–1632 returns the exposed-loss comparison; `machineColdExposureComparator` 1660–1698 is advisory-only | source-verified |
| Uncovered winter produces real condition/NAV loss | Pass | `applyMachineColdExposure` 2644–2659 reduces condition via `withRecomputedResale`, emits `MACHINE_COLD_EXPOSURE` notice with `enablingTool: lay_up_machine` | source-verified |
| Annual cap on cold-exposure nights | Pass | `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (1609), enforced at `machinery-system.ts:2639–2643`, per machine-year count reset at year rollover | source-verified |
| Storm observable and recoverable | Pass | `MACHINE_STORM_DAMAGE` notice names `repair_machine` (`infrastructure-assets.ts:1520–1531`); flood protection is a paid, dated mitigation (`infrastructure-assets.ts#applyFloodAssetExposure` 1742–) | source-verified |
| New cold-start/wear authorities | Pass | `machinery.ts#COLD_START_UPSET_PCT = 0.25` (1585), `#COLD_WEAR_MULTIPLIER` imported and applied at `machinery-system.ts:439`; `coldStartFailureRisk` 1589–1595 | source-verified |
| Covered, maintained header emerges serviceable next season | Pass | `machineLaidUpForYear` 733–738 compares `layUpYearIndex` to `clock.yearIndex`; `layUpThroughYearIndex = yearIndex+1` (machinery-logistics.ts:1669) keeps cover through spring; `machineServiceOverdue`/`repair_machine` restore serviceability | source-verified |

## End-to-end trace

1. **Public tool / schema.** `lay_up_machine` accepts `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`; `draw_machine_from_layup` (machinery-logistics.ts 1887); flood protection via the infrastructure tool. `inputSchema` uses `additionalProperties: false` with the listed keys. **Class:** source-verified.
2. **Registration / availability.** `layUpToolEntry` order 72.8, machinery domain, phase M/A/E, spread into `TOOL_REGISTRY`; not a placeholder. **Class:** source-verified.
3. **Handler.** `lay_up_machine.invoke` resolves a covered shed (`coveredShedForLayUp`), checks catalog membership, cash and busy orders, supports `dry_run: PREVIEW_ONLY`, posts the 8,500c prep, stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, drains sprayer residue where relevant, and emits `MACHINE_LAID_UP`. **Class:** source-verified.
4. **Engine mutation.** Night `applyMachineColdExposure` and event-driven `applyMachineStormDamage`/`applyFloodAssetExposure` mutate condition and NAV through `withRecomputedResale`; laid-up/flood-safe machines are spared. **Class:** source-verified.
5. **Scheduler / Night caller.** `applyMachineColdExposure` is called at `machinery-system.ts:678` on night ticks only; storm/flood damage runs through `engine/events.ts` on the tick loop; lay-up keeps the machine out of binding via `machineLaidUpForYear` and `resolveFleetBinding:91–102`. **Class:** source-verified.
6. **Invariants.** `state/invariants.ts#assertShedSaleState`-style checks ensure a shed sale cannot leave a laid-up machine pointing at a sold structure (792–803); `assertStateInvariants` finite bounds on condition/resale. **Class:** source-verified.
7. **Observation / alert.** `machine:laid_up` (low), `machine:cold_start` (medium), `MACHINE_COLD_EXPOSURE`, `MACHINE_STORM_DAMAGE`, `PREVIEW_ONLY` cost disclosure. **Class:** source-verified.
8. **Ledger / NAV.** Lay-up posts one `repairs` debit / `cash` credit (1642–1658); cold/storm damage is a condition/NAV write-down with notices, and recovery spends cash through `repair_machine` (stage 7). **Class:** source-verified.

## Resolved since prior audit

- **COMMON-08 (lay-up a silent Night no-op)**: resolved — `lay_up_machine` is provider-visible with explicit non-destructive codes and one 8,500c ledger line (prompt release note; confirmed at machinery-logistics.ts 1517–1703).
- **CH8-COLD-CAP (prior Medium/Open)**: resolved — `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is enforced per machine-year at `machinery-system.ts:2643`; an exposed header can no longer lose condition on unlimited winter nights.
- **New authorities** `COLD_START_UPSET_PCT` / `COLD_WEAR_MULTIPLIER` confirmed present and consumed.

## Findings

- None at this stage.

## Verdict rationale

Off-season storage, exposure, protection, capped loss, observability and recovery all have live callers and persistent stamps. Fully functional; no runtime probe performed.

Back to the [pack index](README.md).
