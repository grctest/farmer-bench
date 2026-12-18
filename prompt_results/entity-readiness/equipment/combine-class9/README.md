# The combine (class 9) (`combine_class9`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The class-9 combine is catalog-loaded once, absent from the opening fleet, acquirable (new/used/lease, 35-day lead for new), and its header scope, concave/fan/speed windows, rotor/cracked-loss settlement, 45 L/h burn, 700 L tank, 420 bu tank + `unload_grain`, wear/service/breakdown, repair/auction, lay-up and recovery paths are all source-wired to live handlers and Night passes. Two gaps remain: used-unit NAV at acquisition and grain-tank-fill observability. |
| Economic viability | **Not established.** Source arithmetic shows a used unit bought for 12,600,000¢ mints at ~5,220,000¢ NAV (~59% of the price disappears at acquisition). The 35-day new-unit lead and 45 L/h burn further constrain viability. No fixed-seed dispatcher probe was run, so no runtime success or per-seed profit is claimed. |

## Persona / seed record

- **Persona:** AI agent playing one 365-day season through the public tool surface, acquiring and running one class-9 combine for high-capacity grain harvest and unload.
- **Fixed seed:** `combine-c9-audit` (recorded for all evidence; **no dispatcher probe executed** per operator constraint).
- **Ruleset:** `standard` (the default ruleset; odometer and lay-up run in the unconditional Night pass in every ruleset).
- **Opening scenario:** default benchmark farm; `starting_fleet` contains `combine_class7` but **not** `combine_class9` (source-verified in `src/farmbench/catalog/data/equipment.json`).
- **Horizon:** one crop year — 365 days / 4 phases / 1,460 ticks; new-unit arrival ordinal must be `<= dayOrdinal(year,365)` or the buy is refused `LEAD_TIME_EXCEEDS_HORIZON`.

## Evidence classes used

- **source-verified** — read directly from current implementation files this audit.
- **committed-artifact** — checked-in catalog JSON / manifest (dated evidence, not proof of today's runtime).
- **historical** — prior report in this folder, used only as a lead.
- **runtime-probed** — none. The optional fixed-seed dispatcher probe was skipped; runtime behavior was **not re-probed**.

## Findings

Critical: 0 · High: 0 · **Medium: 2** · **Low: 1** — see [findings-and-fixes.md](findings-and-fixes.md).

One additional prior finding is resolved in current source — see [Resolved since prior audit](verification.md#resolved-since-prior-audit) (C9-03 / cold-exposure annual cap).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios.
- [verification.md](verification.md) — evidence classes, inspected sources, resolved-since-prior section, probes and limits.
