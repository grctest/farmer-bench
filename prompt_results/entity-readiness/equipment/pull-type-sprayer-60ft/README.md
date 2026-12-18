# The pull-type sprayer (60 ft) (`sprayer_pull_60ft`) — entity-readiness audit

**Overall verdict: Partially functional**

| Result | Verdict | Summary |
|---|---|---|
| Technical support | Supported (with two open gaps) | Catalog identity, 7-day lead, 75 hp power gate, 18.3 m / 7 ac/h capacity, tractor-only fuel, 180-day calibration with over-application + overlap + `SPRAYER_UNCALIBRATED`, chemical inventory reservation/debit, label/PHI/REI/plant-back/buffer/pollinator gates, wear/service/breakdown/repair, lay-up/cold-start, auction/resale, recovery codes, observation and once-keyed ledger settlement are all source-wired to live callers. The water tank buffer is inert and the published RTK-reduction authority is dead. |
| Economic viability | Not established | Source-only arithmetic shows a used unit is deliberately minted at its sale-quote basis (≈478,500¢ NAV for 1,155,000¢ paid) and the opening fleet anchor of 800,000¢ is carried at a 600,000¢ haircut basis. No fixed-seed 365-day spray year was executed, so no profitability claim is made. |

**Entity and persona.** One tractor-drawn implement: `sprayer_pull_60ft` ("Pull-type sprayer (60 ft)"), T1 sprayer, `spray`, `required_power_hp: 75`, `working_width_m: 18.3`, `acres_per_hour: 7`, `lead_time_days: 7`, new 2,200,000¢ / used 1,155,000¢ / lease 49,500¢. Opening-fleet unit: condition 60, 800,000¢ catalog resale anchor. Declared audit frame (not a run): fixed seed `sprayer-pull-60ft-audit`, `standard` ruleset, `standard` opening scenario, 365-day / four-phase horizon. Crop, chemical, weather and buyer systems are in scope only as spraying depends on them.

**Evidence discipline.** Every material claim below is tagged **source-verified**, **committed-artifact**, **historical**, or **not re-probed**. This is a source-first audit: no `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe (the optional probe was not authorized). Dynamic paths are therefore reported as not re-probed; runtime success is never claimed.

**Findings:** Medium 1, Low 2. No Critical or High findings. Prior-report items verified resolved or by-design are listed in `findings-and-fixes.md#Resolved since prior audit`.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field and weather conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration: best and worst](04-settings-calibration.md) | Partially functional |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the crop enterprise it serves](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Fully functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and resolved-since-prior-audit items.
- [verification.md](verification.md) — evidence classes, inspected source, probes and limits.
