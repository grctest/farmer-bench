# Dry-bean consequence audit — 10-dry-bean

Source-only audit of dry-bean (`dry_bean`) omission, shatter, wet-harvest, hot-bin, dryer-heat, Sclerotinia/mycotoxin and buyer-refusal chains.

## Overall verdict: Partially functional

- Technical support: Partially functional — planting, stand, rotation-pressure, drying, storage-decay, grade-discount and settlement seams are source-verified with live callers; dry-bean-specific pod-shatter clock, 35 C dryer ceiling consumer, overheated-lot heat-damage consumer and Sclerotinia-specific spray window are missing or generic-only.
- Economic result: Partially functional — moisture dock, shrink, drying fuel, spoilage loss and sample-grade discount reach `settledLotPriceCents` / `buildSettlementTicket`; free premium restoration and relabel bypass are blocked by shared persisted grade truth, but heat-damage and severe-moisture pricing for dry beans relies on generic grain gates.

## Run identity

- Seeds: 1, 2, 3 (source-derived, no runtime probe).
- Ruleset: standard; horizon 365 days, 730 days for rotation / year-boundary claims; `realism_v1` for zone/weather seams.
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

- Entities: `dry_bean` stand (May 15–Jun 20, optimum May 25–Jun 5, 1,100 GDD 10/30 C, `storage_sensitive`); sunflower predecessor via `rotationPathogenPressure`; outlets `spot_elevator`, `coop_contract`, `food_hub`; bin/dryer lots with `safeStorageMoisture`, 35 C prompt ceiling vs 60 C source cap, wet-holding clock, `siloHeatingRisk`.
- Matrix: [causal-chain-matrix.md](causal-chain-matrix.md) — baseline, off-window frost, skipped harvest, wet/hot storage, severe/repeated, cross-entity, year-boundary, recovery, bypass.
- Findings: [findings-and-fixes.md](findings-and-fixes.md).
- Verification: [verification.md](verification.md).

## Caveats

- Catalog `dry_bean.json` is a committed artifact; dynamic field/lot ids come from persisted state and are not invented here.
- A helper without a live caller is a gap, not a passing consequence.
- Severe gaps: 35 C ceiling unenforced (source cap 60 C); no dry-bean-specific shatter timer; no Sclerotinia-specific fungicide gate; overheated-lot grade consumer is generic mycotoxin/sample path.
