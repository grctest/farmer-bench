# Flower cutter — individual-entity readiness audit (index)

## Audit frame (declared, not executed)

- **Entity:** `flower_cutter`, the crew-operable flower-cutting implement (catalog display name **"Flower cutting bar and bunching wagon"**).
- **Persona:** an agent playing one 365-day season whose goal includes owning/hiring the cutter, cutting `cut_flowers`/`sunflower_flowers` at the flowering window, holding bunches and keeping/selling the implement.
- **Seed:** `1` (declared only); **ruleset:** `standard`; **opening scenario:** shipped standard opening fleet (no `flower_cutter` pre-owned); **horizon:** 365 days / 1,460 ticks.
- **Authorization:** no dispatcher probe, `bun test`, full check chain, or live model provider was run. Claims are **source-verified** or **committed-artifact**; none are runtime-probed.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional (source-verified).** A `flower_cutter` catalog entry **does exist** (the prompt's "no entry" premise is stale), with the exact two-crop scope, 7-day lead and buy/lease triplet. The no-combine fallback is explicitly implemented at activation, including against an acknowledged header mismatch. Crew and per-cut labour are enforced as a booked harvest-crew capacity gate. However, `cut_flowers` is not a schedulable work-order operation or specialty, and there is no `stemCutRate` or flower-specific cut-height calibration.
- **Economics: not verifiable** source-only.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| FC-01 | High | `cut_flowers` is in `EQUIPMENT_OPERATIONS` but absent from `WORK_ORDER_OPERATIONS` and `SPECIALTY_FOR_OPERATION`; the advertised operation is not schedulable under its own name (generic `harvest` is the live path). |
| FC-02 | Medium | Prompt's "no `flower_cutter` entry" premise is stale; actual name, operation list and rate symbols differ from the prompt. |
| FC-03 | Medium | Per-cut labour is a booked custom-crew capacity gate (`HAND_HARVEST_LABOUR`), not a worker-skill/fatigue/wage-posting path; no `stemCutRate` symbol exists. |
| FC-04 | Medium | No flower-specific cut-height/blade calibration; generic `mower` 365-day interval only. |
| FC-05 | Low | Cutter has no on-board tank; diesel is burned by the bound tractor, not debited against the cutter. |

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, catalog, discovery | `stage-1-identity-catalog.md` | Functional (premise stale) |
| 2 Acquisition, lead, used condition | `stage-2-acquisition.md` | Functional |
| 3 Crop scope / no-combine fallback | `stage-3-crop-scope-no-combine-fallback.md` | Functional at activation; op gap |
| 4 Crew operability and per-cut labour | `stage-4-crew-and-per-cut-labour.md` | Partially functional |
| 5 Best/worst field conditions | `stage-5-field-conditions.md` | Functional |
| 6 Settings and calibration | `stage-6-settings-calibration.md` | Partially functional |
| 7 Operation, capacity, buffers, refuel | `stage-7-operation-capacity-refuel.md` | Functional |
| 8 Wear, service, breakdown | `stage-8-wear-service-breakdown.md` | Functional |
| 9 Repair and parts | `stage-9-repair-parts.md` | Functional |
| 10 Winter lay-up and cold start | `stage-10-layup-cold-start.md` | Functional |
| 11 Crop and enterprise interaction | `stage-11-crop-enterprise-interaction.md` | Functional |
| 12 Resale, auction, NAV | `stage-12-resale-auction-nav.md` | Functional |
| 13 Failure modes and recovery | `stage-13-failure-recovery.md` | Partially functional |
| 14 Profit, invariants, repeatability | `stage-14-profit-invariants-repeatability.md` | Not verifiable (economics) |

`verification.md` records every cited symbol's status and evidence class.
