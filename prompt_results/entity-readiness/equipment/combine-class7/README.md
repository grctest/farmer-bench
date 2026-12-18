# The combine (used class 7) (`combine_class7`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The class-7 combine is source-wired end to end: catalog identity/T1 tier and three capabilities, 14-day new lead, used mint, header crop-scope gate, concave/fan/speed loss posted to graded lots, ground/weather wear and cold-start risk, 32 L/h burn against a 500 L tank and 350 bu tank, service/breakdown/repair/lay-up, storage/handling chain, and sale/auction with lien gate. No runtime probe was performed. |
| Economic viability | **Not established.** No fixed-seed 365-day run was executed, and source-derived valuation gaps are material: the opening fleet advertises 5,500,000¢ resale while the same record marks NAV/sale quote at about 825,000¢; a used unit bought at 4,987,500¢ mints at about 2,066,250¢ NAV. |

## Scope and persona (recorded for any evidence used)

- **Entity:** one machine, `combine_class7` — "Combine (used class 7)", kind `combine`, tier `T1`, 4 ac/h, 32 L/h, 500 L on-board tank, 350 bu grain tank, capabilities `harvest`, `unload_grain`, `transport_machine`.
- **Opening scenario:** canonical `starting_fleet` row — condition 60, 4,100 engine hours, catalog resale anchor 5,500,000¢ (derived full-condition basis 9,166,667¢; engine appraisal 825,000¢).
- **Seed / ruleset / horizon:** no seed was consumed by this audit; the audit is static source evidence only. A fixed-seed dispatcher probe was **not authorized** and was **not run**; runtime behavior is **not re-probed**. Any "365-day" claim here is a static horizon/date-ordinal argument, not a completed run.

## Findings summary

Open: **High 1, Medium 2, Low 0** (see [findings-and-fixes.md](findings-and-fixes.md)).

- `C7-OPEN-RESALE` (High) — opening catalog resale anchor of 5,500,000¢ is ~6.7× the engine appraisal (825,000¢) consumed by NAV and the sale quote.
- `C7-USED-NAV` (Medium) — used purchase price 4,987,500¢ mints about 2,066,250¢ of appraised NAV (~2.9M¢ instant NAV loss) although the mint basis is now internally consistent.
- `C7-TANK-OBS` (Medium) — grain-tank capacity (350 bu) and onboard bushels are written to state but exposed by no status, observation or alert producer.

Resolved since the prior audit are the cold-exposure cap, the used-unit basis consistency, the lay-up tool, post-invoke invariants, odometer in every ruleset, and graded-lot loss writes; see the "Resolved since prior audit" subsection in [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| # | Stage document | Verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the enterprise](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked open findings, exact file/symbol fixes, paired regression scenarios, and resolved-since-prior-audit list.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

Back to top.
