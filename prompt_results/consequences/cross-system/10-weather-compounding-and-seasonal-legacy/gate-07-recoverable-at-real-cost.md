# Gate 7 - Recoverable at real cost

**Verdict: PARTIAL.**

Evidence class: **source-verified**.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `repair_tile`, `repair_burst_pipe`, `winterise_irrigation`, `manage_water_ops` (frost arm, trough heater, pivot service, drainage outlet), `respond_to_incident`, `plant_field`, `harvest_field`, `manage_livestock`, `get_perennial_status` (prune/remove), `dry_batch` | `infrastructure.ts#infrastructureToolEntries`; `water-operations.ts#waterOpsToolEntries`; `field-work.ts#fieldWorkToolEntries`; `emergency-response.ts`; `perennial-blocks.ts` |
| Registration/availability predicate | phase `M/A/E` for repairs; `availableToolsForState`; water/irrigation tools need the field seam | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | registry handler -> engine recovery function | cited per row |
| Engine mutation | clears stamps, restores condition, posts cash, or applies bounded protection | per row |
| Scheduler/Night caller | Night posts the burst bill and resolves frost arms; work-order completion repairs tile | `agronomy.ts` 2177-2221; `water-operations.ts#advanceWaterOpsNight` (463) |
| Persisted state | `drainage`, `burstUntilDay`/`burstCostPosted`, `frostGuardOrdinal`/`frostGuardSurvivalFactor`, `perennialBlock`, `cropStand` | `state/field-state.ts` |
| Observation/alert | `TILE_BLOWOUT`, `BURST_PIPE`, `FROST_PROTECTION_RESULT`, `PIPE_BURST_ACTIVE`, incident notices | `observe-alerts.ts`; `water-rights.ts` 1755 |
| Recovery action | see recovery ledger | **source-verified** |
| Buyer/disposal gate | recovered crop still priced by its residual quality | `market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | one once-key per repair/action; NAV reads condition after repair | `ledger.ts#postOnceKeyedLedgerEntry` (283); `scoring.ts#computeNav` |
| Exact source symbol and evidence class | `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` (26); `water-rights.ts#clearBurstFromField` (1153) - **source-verified** | this session |

## Recovery ledger: reachable, bounded, charged once, residual

| Action | Cost | Bounded effect | Once-only | Residual |
|---|---|---|---|---|
| Winterise before day 280 | 6,000c | removes burst exposure for the year | year stamp `winterisedYearIndex` | next year needs a new stamp |
| Ignore winterisation -> burst | 65,000c repair, 21-day irrigation block | restores irrigation after repair | `burstIrrigationRepairOnceKey(fieldId, yearIndex)`; `repair_burst_pipe` clears stamp without re-charging when Night posted | lost 21 days of irrigation; pipe record |
| `repair_tile` | `acres * installCostPerAcre * 0.08` | restores drainage (tile condition >= 0.9) | work-order completion sets repair cost 0; direct tool marks order complete | inspection day stamped; waterway condition stays reduced |
| Frost protection | 18,000c | survival capped at 0.85 (cold) / 0.7 (mild) | one arm per field per night | guard lasts one night; resolves against `dailyWeather`, not the regime/field weather the kill gate reads (F-10-01) |
| Incident response | playbook costs (e.g. 900/1,200/1,500c) | containment up to 0.75 of loss; asset protections | `incidentResponseOnceKey` per action | late response x1.5; replant resets quality (F-10-06) |
| Replant | seed + work order / 2,200c seed + 3,200c action | new stand, 0.85 quality floor | seed lot id check | no remaining-GDD gate (F-10-06) |
| Drying | fuel + commercial fee | moisture removed, dry matter conserved | `dryerBatchOnceKey` | grade already lost; only moisture recovered |
| Prune perennial block | catalog cost | clears winter injury stamp | `lastFrostInjuryYearIndex` | yield history remains |
| Cull | market value | removes head and value | lot provenance | realized loss |

## Positive/negative shape

- Positive (P1/P2): paying to drain, protect or repair reduces the loss and costs real input cash; the ledger once key prevents a second charge.
- Negative: no recovery restores the pre-hazard state - tile waterway condition, missed frost window, lost irrigation days, season quality history and replant penalty all remain.
- Residual risk noted, not ranked as a finding: `repair_burst_pipe`
  (`infrastructure.ts` 688-723) decides whether Night already charged from the
  persisted `burstCostPosted` marker. The ledger once key
  (`settlement:burst-irrigation-repair:<field>:<year>`) is authoritative only in
  the Night path (`agronomy-charges.ts#settleAgronomyCharges`); if the marker
  were dropped while the posting remained, the tool could post a second repair
  entry. Normal state always writes the marker with the stamp
  (`agronomy.ts` 2191), so this is a corruption-recovery edge, not an open
  finding.
