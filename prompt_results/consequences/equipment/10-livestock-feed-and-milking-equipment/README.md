# Consequence audit — livestock feed and milking equipment (fresh source analysis)

Scope: `tmr_mixer`, `milking_parlor`, `bulk_tank` (`construct` specialist T1 assets,
absent from `starting_fleet`, purchase-gated) with ration (`livestock-ration.ts`),
milking/tank (`dairy-operations.ts`) and herd-health/work consequences traced through
the herd, milk inventory, processor gates, repair, resale and NAV.

Overall verdict: **Partially functional** (source-only; no runtime probe).

Technical-support result: **Partially functional** — ration evaluation, hazard flags,
milking/settlement, Night tank simulation with live tick callers, health/work Night
passes, wear/failure/repair and observation are all live. The dairy bootstrap is now
disclosed as a catalog-driven helper but has no live caller; feed/milk-product spill,
fire-to-feed/herd, contamination end-to-end coupling, cleanout state and alternate-outlet
parity remain gaps.

Economic result: **Partially functional** — SCC discounts, spoilage/dump loss, repair
downtime/parts and condition resale are real and bounded, but refused/dumped milk could
leave through unverified outlets and cleanout/quality debt never prices into quotes.

Run identity: seeds 1/2/3, ruleset `standard`, opening scenario default (herd `H-001`
layer), observability `full`, livestock detail `herd`, perturbation `baseline`,
difficulty `standard`, stance `pragmatist`, 365 days (730 for carryover). Runtime NOT
re-probed; no tests, lint, typecheck, `lat check`, full checks or providers run.

Evidence classes: **source-verified**, **committed-artifact**, **historical**.
A helper/constant/notice without a live caller is not an implemented consequence.

Gate summary:

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | Partial |
| 2. Immediate and stateful | Pass |
| 3. Progressive and bounded | Pass |
| 4. Propagating | Pass |
| 5. Persistent | Pass |
| 6. Observable and actionable | Pass |
| 7. Recoverable at real cost | Pass |
| 8. Valued and refused correctly | Partial |
| 9. Settled and durable | Pass |
| 10. Repeatable and economical | Partial |

Resolved since prior audit: 2 narrowed-to-resolved (machine fire path, machine-spill
seam covers fluid releases; dairy bootstrap disclosed). Still open: 5 (purchase-gating
note, outlet parity, feed/milk spill, contamination coupling, cleanout state) plus
1 new helper-only seam (fire-cleanup settlement). See `findings-and-fixes.md`.

Links: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
