# Gate 7 — Recoverable at real cost

**Verdict: Pass.**

Every recovery action is reachable, priced, bounded, and charged once per phase/day where the
engine keys the claim. Residual damage is preserved (no free full reset).

| Recovery action | Public call | Real cost | Bounded / once | Residual | Evidence |
|---|---|---|---|---|---|
| Correct ration | `manage_livestock action=feed` with complete components | inventory value consumed (`feedReserveValueCents`), no cash | n/a | previous incomplete gain loss already taken | `source-verified` |
| Abrupt-switch settle | pass `transitionDays: 7` on change | no fee, but no acidosis penalty | 7-day window | past penalty already posted | `source-verified` |
| Restore water | `manage_livestock action=water waterAction=fill\|repair` | repair price; thaw cost per hour; fill is a stock debit | structure condition to full | prior health/water loss persists | `source-verified` |
| Test / treat water | `waterAction=test\|treat` | `WATER_TEST_FEE_CENTS`, treatment cost per head | cash debit | — | `source-verified` |
| Thin the pen | `manage_livestock action=sell` / `cull_livestock` | removal of book value, sale proceeds; welfare violation if transport poor | one ledger entry | head count reduced | `source-verified` |
| Remove manure | `manage_livestock action=remove_manure` | `manureHandlingEconomics`: equipment + haul + labour | clears `manureKg`; blocked in winter ban / frozen / snow | prior ammonia/hygiene damage not erased | `source-verified` |
| Pen remediation | `manage_livestock action=remediate_pen` | `PEN_REMEDIATION_FEE_CENTS = 3500` per phase | once-keyed `pen-remediation:<herd>:<year>:<day>:<phase>` | bedding to 95%, history kept | `source-verified` |
| Thermal mitigation | `manage_livestock action=shelter` | shelter fee by kind | per change | prior intake/health loss remains | `source-verified` |
| Clean incident (fire/spill) | `manage_livestock action=clean_incident` | `herdIncidentCleanupCostCents(points)` | once-keyed `herd-incident-clean:<herd>:<kind>:<date>:<phase>` | residual severity decays 25%, grade write-down 0.5 cap | `source-verified` |
| Treat + withdrawal | `manage_livestock action=treat` | product cost + `WITHDRAWAL_BLOCKED` for the label window | `recordTreatment` id includes `startedTick` | withdrawal blocks sale until elapsed | `source-verified` |
| Vet clear | `call_vet` / `manage_livestock action=call_vet` | `VET_VISIT_FEE_CENTS` × reputation multiplier | once per visit | health restored, no reportable clear | `source-verified` |
| Dispose dead | `manage_livestock action=dispose` / `manage_predation action=dispose` | disposal method cost; late-disposal fine and compounding up to its cap | once-keyed disposal settlement | movement history retained | `source-verified` |
| Restock | `buy_livestock` | `purchase_price_cents_per_head * head` + 3-day starter feed | cap check first | inherited stamps via `migrateRetiredHerdStamps` | `source-verified` |

## Repair vs replace

- A herd that is already quarantined cannot be re-sold: the only exit that clears quarantine
  is `call_vet` (non-reportable) or the official report path (reportable). This is a real
  cost, not a free reset.
- `rehome_livestock` can exit head at `500 * head` cents without the sale gate; this is a
  cheap bypass, recorded as F-01.
- `remove_manure` clears only the kilograms priced by the `storageDays` argument; repeated
  calls are allowed on successive phases and each posts its own labour debit, so there is no
  free "clear all".
