# Consequence audit — forage harvest and storage

Source-only audit of neglected, delayed, mistimed, rain-damaged, contaminated, or broken baler, forage cutter, roller, and mulcher work through cutting, raking, baling, moisture, heating, mold, feed refusal, cover-termination failure, shared-capacity loss, ledger, and NAV.

## Overall verdict: Partially functional

Cut windows, bale quality, rain pricing, heating/combustion, storage caps, blocks, alerts, wear/repair, and settlement seams are implemented and bounded; fuel/hydraulic spill containment, combustion-to-structure/worker liability, and contamination-removal seams are absent or helper-only and recorded as gaps.

## Separate results

- Technical support: Partially functional — forage, calibration, lay-up, and observation seams exist and are reachable; spill, stone-strike damage, and residue-contamination removal are missing or partial.
- Economic result: Partially functional — lots, testing, fuel, repair, feed, receivables, and NAV post once and survive replay; custom-hire capacity and combustion-liability pricing are partial or absent.

## Run identity

- Seeds: 1, 2, 3 (source-derived; no runtime probe).
- Ruleset: standard; observability full; livestock detail herd; perturbation baseline; difficulty standard; stance pragmatist.
- Horizon: 365 days; 730 days for multi-season forage and cover legacy.
- Runtime: NOT re-probed. No tests, lint, typecheck, lat check, full checks, or providers run.

## Evidence classes

- source-verified: symbol read in current source with a live caller chain.
- committed-artifact: equipment catalog JSON (36 ids, including all four scoped implements).
- historical: prior prompt_results reports (leads only, never proof).
- MISSING: named seam not found in source; recorded in findings.

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 01 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 02 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 03 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 04 Propagating | Partially functional | [gate-04-propagating.md](gate-04-propagating.md) |
| 05 Persistent | Fully functional | [gate-05-persistent.md](gate-05-persistent.md) |
| 06 Observable and actionable | Partially functional | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) |
| 07 Recoverable at real cost | Partially functional | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) |
| 08 Valued and refused correctly | Fully functional | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) |
| 09 Settled and durable | Fully functional | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) |

## Coverage caveats

- Catalog ids are equipment ids; opening instances share `machineId`/`equipmentId`, purchased units get generated `machineId`s.
- The four scoped implements (`baler_hay_equipment`, `forage_cutter`, `roller`, `mulcher`) are all present in the 36-id catalog; forage lots, fields, and storage kinds are coupling paths, not scoped assets.
- Spill containment, combustion liability, and chemical-residue cleaning seams are gap findings, not implemented consequences.

## Links

- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
