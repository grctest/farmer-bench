# Manure and nutrient-plan farmer (large-herd manure manager) - agent-readiness v6 re-audit

Persona: an agent whose edge is manure compliance plus fertility - a nutrient management plan over the AU threshold, paid fees, storage without overflow, spreading inside setbacks and winter rules, compost returned to fields, and surplus hauled away.

Fixed setup for every claim: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm" (`buildStartingState`), horizon 365 days. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified**, **committed-artifact** or **historical**, as labeled.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** The manure loop is live end to end: AU applicability is the greater of installed CFO design capacity plus registered storage capacity and live herd units, MMP initial/annual filings collect real fee arrears and record plans, the Night sweep prices late updates and construction review, storage fills from the herd pool with once-per-episode overflow fines, field application draws the pool, records gross nutrients and settles efficacy-scaled nutrients into soil, and finished compost routes through the soil-amendment path. Defects remain: the plan-status cadence readout disagrees with the Night enforcement grace, the generic filing penalty trusts a caller `daysLate`, `apply_manure` claims a storage draw it never verifies, the winter/setback rules are advisory only, and construction review reads the frozen filed capacity rather than the live herd's.
- **Economic result: Not established.** No 365-day run was executed. Fees (25,000c initial, 15c/AU annual, capped 50,000c), overflow fines (8,000-18,000c), and manure nutrient value (1.2c/kg provisional) are priced, but season-level profitability was not measured.

## Index

| Document | Scope |
| --- | --- |
| [01-orientation.md](./01-orientation.md) | Stage 1: AU applicability and readouts |
| [02-plan-fees.md](./02-plan-fees.md) | Stage 2: MMP filings and fees |
| [03-storage.md](./03-storage.md) | Stage 3: storage, fill, overflow, compost |
| [04-application.md](./04-application.md) | Stage 4: field application |
| [05-haul-compost.md](./05-haul-compost.md) | Stage 5: haul and compost |
| [06-deadlines.md](./06-deadlines.md) | Stage 6: deadline sweep and recovery |
| [07-profit.md](./07-profit.md) | Stage 7: profit and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Source map, evidence classes, limitations |

Finding counts (this re-audit): **Critical 0, High 0, Medium 5, Low 2**.

## Prior-audit state

MF-01 and MF-03 are preserved and re-verified (MF-03 partially resolved: the daily rate and cap now come from the requirement, but `daysLate` is still caller-supplied). MF-04 (overflow re-charge), MF-06 (AU threshold reachable via registered storage) and MF-07 (`applyFinishedCompost` routes through `applySoilAmendment`) are confirmed resolved in current source.
