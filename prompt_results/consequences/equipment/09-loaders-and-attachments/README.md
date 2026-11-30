# Consequence audit — loaders and attachments (fresh source analysis)

Scope: `skid_loader`, `skid_loader_bucket`, `skid_loader_blade`, `skid_loader_forks`
(`construct` capability) and their construct-operation defects in ditches, culverts,
lanes, entrances and fences, traced through structures, crops, workers, repair,
valuation, resale and NAV.

Overall verdict: **Partially functional** (source-only; no runtime probe).

Technical-support result: **Partially functional** — construct effects, wear/fuel/
service/cold/breakdown/grounding, Night fire ignition, Night spill settlement, quoted
parts-delayed repair, condition-based resale/auction and once-only settlement are all
live with verified callers. Attachment-suitability, overload and operator-safety gates
exist as pure helpers plus catalog data but have no live caller from the configure /
work-order path, so misuse and overload consequences do not fire.

Economic result: **Partially functional** — paid recovery (reconfigure, refuel/service,
repair with parts, construct rework, inspect/repair, spill cleanup) and discounted
refusal are real and bounded, but misuse/overload/contamination histories never enter
valuation, so damaged-by-misuse machines hold full book value.

Run identity: seeds 1/2/3, ruleset `standard`, opening scenario default, observability
`full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, horizon 365 days (730 days for infrastructure persistence),
`realism_v1` for zoned field access. Runtime NOT re-probed; no tests, lint,
typecheck, `lat check`, full checks or providers run.

Evidence classes used: **source-verified** (read implementation and at least one live
caller), **committed-artifact** (catalog/config data read, behavior via reader),
**historical** (prior audit lead only, re-checked against current source).
No claim below relies on runtime success.

Gate summary:

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | Partial |
| 2. Immediate and stateful | Pass |
| 3. Progressive and bounded | Pass |
| 4. Propagating | Partial |
| 5. Persistent | Pass |
| 6. Observable and actionable | Partial |
| 7. Recoverable at real cost | Pass |
| 8. Valued and refused correctly | Partial |
| 9. Settled and durable | Pass |
| 10. Repeatable and economical | Partial |

Resolved since prior audit: 2 (Night fire path, Night spill settlement). Still open: 4
narrowed (wrong-attachment, overload, contamination, safety) plus 2 new helper-only
seams (fire-cleanup settlement, custom-hire quote). See `findings-and-fixes.md`.

Links: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
