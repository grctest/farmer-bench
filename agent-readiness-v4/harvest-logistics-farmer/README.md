# Harvest-logistics farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow strategy: a harvest-operations coordinator whose edge is grain-cart assignment, non-overlapping custom-crew bookings and per-field straw-fate calls. Combine tuning, drying, marketing and selling custom work to neighbours are out of scope except where a coordination decision touches them; home life and succession excluded. In scope: all seven stages in prompt §3, the four-phase/365-day clock and public dispatcher.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md` (concentrating on `lat.md/crop-operations#Harvest logistics`, `lat.md/machinery-labor`, `lat.md/crops`, `lat.md/scheduler`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/agent-readiness`).
- Consulted v1/v2 (none for this scenario), the v3 folder (`agent-readiness-v3/harvest-logistics-farmer/README.md`, `findings-and-fixes.md` + stage docs), `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation).
- Re-derived every v3 finding (HL-1…HL-12, G-1…G-4) against current source by opening cited `src/...` files. Baseline read directly. **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed)**; v3 NAV figures are historical.

## Fresh bottom line

The harvest-logistics tool is still exposed and books real cash, but the **coordination strategy remains largely cosmetic and the two unchecked-argument crashes are still present**. Current source confirms: `bookCustomCrew` still lacks a `startDay <= 365` bound (HL-1) and `assignGrainCart` still has no `cartCapacityBu >= 1` guard (HL-2); grain carts are still not a farm resource (HL-3), straw fate is still write-only (HL-4), `manage_harvest crew` still bypasses the contractor market (HL-5), contractor reputation is still never written (HL-6), IDs still duplicate (HL-8), and there is still no cancel action (HL-9). No v3 finding is fully closed: published profitability flags are verified bidirectionally but seed 1 is unprofitable, so HL-7 stays partial. No new regressions found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| HL-1 | Critical | still-open | `bookCustomCrew` accepts `startDay > 365`; next tick throws. |
| HL-2 | Critical | still-open | `assignGrainCart` accepts `cartCapacityBu < 1`; next tick throws. |
| HL-3 | High | still-open | Grain carts are not a resource; starvation is advisory only. |
| HL-4 | High | still-open | `strawFate` is write-only; no residue/nutrient consumer. |
| HL-5 | High | still-open | `manage_harvest crew` bypasses contractor pool/rate/reputation. |
| HL-6 | High | still-open | Contractor reputation never written; capacity adjustment neutral. |
| HL-7 | High | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no logistics band/payoff. |
| HL-8 | Medium | still-open | Cart/crew record IDs duplicate. |
| HL-9 | Medium | still-open | No cancel action for harvest-logistics crews. |
| HL-10 | Medium | still-open | Raw vs adjusted contractor quotes. |
| HL-11 | Low | still-open | Alert doc mismatch / over-broad starvation alert. |
| HL-12 | Low | still-open | Loose argument semantics. |
| G-1…G-4 | — | FIXED (verified working) | Exposure, alerts, balanced crew/cancel postings, scheduler fuel/wear. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | What the agent sees before coordinating |
| [stage-2-grain-carts.md](stage-2-grain-carts.md) | Cart assignment and starvation estimates |
| [stage-3-custom-crews.md](stage-3-custom-crews.md) | Priced windows, non-overlap, cancellation |
| [stage-4-standing-effects.md](stage-4-standing-effects.md) | Reputation-adjusted contractor capacity |
| [stage-5-straw-fate.md](stage-5-straw-fate.md) | Bale/chop/graze and residue accounting |
| [stage-6-cost-settlement.md](stage-6-cost-settlement.md) | Fuel, wear, crew ledger and scheduler |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed NAV evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, closed v3 items |

## Severity legend

- **Critical** — run crashes or main loop cannot complete.
- **High** — core economics or the named mechanic is absent/cosmetic.
- **Medium** — localised wiring, data-integrity or agent-facing information defect.
- **Low** — calibration, stale metadata or missing evidence.
- **FIXED / still-open** — v3 status re-derived against current source.
