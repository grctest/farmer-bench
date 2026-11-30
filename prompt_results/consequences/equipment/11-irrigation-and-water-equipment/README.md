# Consequence audit — irrigation and water equipment (fresh source analysis)

Scope: `irrigation_pivot` (machine; `irrigate_run`, `winterise_irrigation`), the
`water_system` structure (`scenario.ts#STRUCTURES`), and `well`/`pump`
infrastructure kinds — distinct state seams, not conflated — traced through field
water, crops, livestock, milking/cooling, energy, repair, valuation and NAV.

Overall verdict: **Partially functional** (source-only; no runtime probe).

Technical-support result: **Partially functional** — rights/water core, winterization/
burst, water-operations Night pass, sensing/variable-rate, public gates and
wear/failure/repair/settlement are all live with verified callers. Contamination,
pivot-power fire, burst-spill containment, paired pump gating, caller-input handling,
sensor-drift accrual/recalibration and load-shedding coupling exist only as helpers or
partial traces.

Economic result: **Partially functional** — water/energy use, winterization, burst
repair, fines and drought-damage settlement are real and bounded, but drought-damaged
output parity across weaker outlets is only partially closed.

Run identity: seeds 1/2/3, ruleset `standard`, opening scenario default, observability
`full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365 days (730 for carryover), `realism_v1` for zone/grid water drift.
Runtime NOT re-probed; no tests, lint, typecheck, `lat check`, full checks or providers.

Evidence classes: **source-verified**, **committed-artifact**, **historical**.
A helper/constant/warning without a live caller is not implemented consequence behavior.

Gate summary:

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | Partial |
| 2. Immediate and stateful | Pass |
| 3. Progressive and bounded | Pass |
| 4. Propagating | Partial |
| 5. Persistent | Pass |
| 6. Observable and actionable | Pass |
| 7. Recoverable at real cost | Pass |
| 8. Valued and refused correctly | Partial |
| 9. Settled and durable | Pass |
| 10. Repeatable and economical | Partial |

Resolved since prior audit: core rights/water/winterization/burst/service/sensing
seams re-verified live (no prior finding fully closes except by narrowing). Still open:
6 (contamination, fire, spill containment, pump pairing, outlet parity, caller-input/
drift hardening). See `findings-and-fixes.md`.

Links: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
