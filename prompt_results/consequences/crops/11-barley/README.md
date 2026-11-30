# Barley consequence audit — 11-barley

Source-only audit of spring barley (`barley`) window, shatter/lodging, protein overshoot, wet-harvest, hot-bin, Fusarium/DON, straw/stubble legacy and malting-vs-feed refusal chains.

## Overall verdict: Partially functional

- Technical support: Partially functional — planting/stand, `barleyProteinPctFromNitrogen`, `maltingBarleyQuality` 9–12.5% band, `rotationPathogenPressure`/`diseaseInfectionPressure`, drying/storage-decay, grade-discount and settlement seams are source-verified; germination-loss consumer, DON lot-level refusal wiring and straw/stubble persistence alerts are generic or missing.
- Economic result: Partially functional — protein/moisture/DON downgrade to feed and fallback pricing reach `settledLotPriceCents` at `coop_contract`, `spot_elevator` and `feed_mill`; no caller label can restore the malting premium, but germination and severe-gate pricing rely on generic grain gates.

## Run identity

- Seeds: 1, 2, 3 (source-derived, no runtime probe).
- Ruleset: standard; horizon 365 days, 730 days for Fusarium/rotation/year-boundary; `realism_v1` for zone/weather seams.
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

- Entities: `barley` (Mar 20–Apr 25, optimum Mar 25–Apr 10, 1,100 GDD 4/28 C, `stubble_crop`, `storage_sensitive`, `straw_yielding`); preceding cereal via `rotationPathogenPressure`; buyers `coop_contract`, `spot_elevator`, `feed_mill`; bin/dryer lots with `safeStorageMoisture`, aeration, wet-holding clock.
- Matrix: [causal-chain-matrix.md](causal-chain-matrix.md) — baseline, off-window heat, skipped harvest, protein overshoot, wet/hot storage, Fusarium, cross-entity, year-boundary, recovery, bypass.
- Findings: [findings-and-fixes.md](findings-and-fixes.md).
- Verification: [verification.md](verification.md).

## Caveats

- Source protein spec is 9–12.5% (`MALTING_PROTEIN_BAND_PCT`); any plan-stated 11.5–13.5% band is not used — source wins and the discrepancy is recorded as a finding.
- Dynamic field/lot ids come from persisted state and are not invented.
- Severe gaps: germination-loss consumer, DON risk-to-lot-refusal wiring, straw/stubble residue persistence alert.
