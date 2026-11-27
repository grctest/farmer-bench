# Stage 10 — Winter lay-up and cold start (`flower_cutter`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `lay_up_machine`, `draw_machine_from_layup` (`registry/machinery-logistics.ts:1117+,1474+`). |
| Schema | Generated closed keys with `machineId`, `structureId`, fee keys ignored. |
| Engine | `MACHINE_LAY_UP_COST_CENTS = 8,500` (`machinery-system.ts:1455`); `applyMachineLayUp` stamps `laidUp`/`layUpYearIndex` at Night (`:1541-1624`); `machineColdExposureLossPct` caps at 8% nightly with 6 exposures/year (`machinery.ts:1331-1348`; `machinery-system.ts:1665-1704`); implement without tank uses `sprayerWaterFreezeRisk(true) = 0.25` (`machinery.ts:1322-1324`). |
| Scheduler/Night | Laid-up machines cannot be bound (`machine-capability.ts:489-503`); un-lay-up is a non-destructive tool transition. |
| State/invariants | Lay-up structure reference validated (`invariants.ts:577-589`); cold exposure stamps bounded per year. |
| Observation/alert | Status publishes `laidUp`, `coldStartRiskPct`, `coldExposureApplicable`; Notice emitted on written cold exposure. |
| Ledger/NAV | Lay-up fee posted once; condition loss recomputes resale once. |
| Symbols | `machinery-system.ts#applyMachineLayUp/#MACHINE_LAY_UP_COST_CENTS`; `machinery.ts#machineColdExposureLossPct/#coldStartFailureRisk/#sprayerWaterFreezeRisk`. |

**Evidence matrix:** fee/state change — source-verified; per-night cap and 6-night/year cap — source-verified; cold-start risk applies to the cutter even without a tank because purchase stamps `winterExposureEligible: true` (`registry/machinery.ts:1196`) and the Night pass uses water-freeze risk for tankless machines (`machinery-system.ts:1683-1686`). Un-lay-up is a real transition (source-verified).

**Regressions:** positive — laying up before freeze avoids exposure loss; negative — an unlaid cutter on a freezing night loses bounded condition with a disclosed notice.
