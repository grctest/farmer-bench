# Potato consequence audit — 12-potato

Source-only audit of potato (`potato`) window, seed-piece rot, late blight, frost, bruise, cure/cellar decay, machine-scope misuse and contract/specialty refusal chains.

## Overall verdict: Partially functional

- Technical support: Partially functional — catalog id, `PLANTING_SLOPES` potato gate, `potatoBlightPressure`, `potatoCureOutcome`, `rotationPathogenPressure`, `headerCoversCrop`/`checkMachineConfigure`, `GRADE_DISCOUNTS`/`settledLotPriceCents`, `CONTRACT_GATED_CROPS`/fallback and settlement seams are source-verified; bruise-grade consumer, warm/wet cellar rot clock wiring and mandatory next-season plow obligation are generic or missing.
- Economic result: Partially functional — bruised/blighted lots earn less through shared persisted grade/storability truth with fallback pricing; relabel and second-sale bypass cannot restore US No.1 value, but cure/cellar decay pricing relies partly on generic root/produce-holding logic.

## Run identity

- Seeds: 1, 2, 3 (source-derived, no runtime probe).
- Ruleset: standard; horizon 365 days, 730 days for rotation/pathogen/year-boundary; `realism_v1` for zone/weather seams.
- Observability: full; livestock detail: herd; perturbation: baseline; difficulty: standard; stance: pragmatist.
- Runtime: NOT re-probed. No tests, lint, typecheck, `lat check`, full checks or live providers run.

## Evidence classes

- `source-verified`: symbol read in current source with a live caller.
- `committed-artifact`: catalog JSON / checked-in schema read in source.
- `historical`: prior `prompt_results/` text, used only as a lead.
- `runtime-probed`: none in this audit (no authorized probe).

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 01 Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 02 Immediate and stateful | Partially functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 03 Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 04 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 05 Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 06 Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 07 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 08 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 09 Settled and durable | Partially functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Coverage

- Entities: `potato` (Mar 25–May 5, optimum Apr 5–25, 1,350 GDD 7.2/29 C, final planting day 140); machines `potato_planter_4row`, `potato_harvester_2row` via `headerCoversCrop`; solanaceous predecessor via `rotationPathogenPressure`; buyers `processor`, `food_hub`, `direct_csa` via `CONTRACT_GATED_CROPS`/`SPECIALTY_CROP_IDS`; cellar/cure lots (10–14 day cure at 13–16 C, 4–10 C at 90–95% RH, 1–12% per-30-day loss).
- Matrix: [causal-chain-matrix.md](causal-chain-matrix.md) — baseline, off-window blight/frost, skipped harvest, machine misuse/bruise, cure/cellar failure, severe/repeated, cross-entity, year-boundary, recovery, bypass.
- Findings: [findings-and-fixes.md](findings-and-fixes.md).
- Verification: [verification.md](verification.md).

## Caveats

- `potato.json` read hit a transient I/O error during this audit; catalog id `potato` verified via `CROP_IDS` and `PLANTING_SLOPES.potato`; window/GDD cited per prompt with committed-artifact status pending re-read.
- Dynamic field/lot/machine ids come from persisted state and are not invented.
- Severe gaps: bruise-grade consumer, warm/wet cellar rot clock, mandatory plow obligation.
