# FarmBench individual-entity audit — field entrance

Audit target: the single `field_entrance` infrastructure asset (inspection due every 180 days). Full rewrite against current source on 2026-11-28; all prior content replaced.

## Verdict

- **Overall**: **Partially functional**.
- **Technical support**: Partial — registration, inspection, night failure, field blocking, repair, observation and NAV are live; storm damage never reaches the asset, flood protection rejects its id, drainage consequence is confined to tiled fields, and the due notice repeats nightly.
- **Economics / repeatability**: Not established — source-only audit, **no runtime probe**.

## Findings

5 open: ENT-01 (High), ENT-02/ENT-03/ENT-04 (Medium), ENT-05 (Low). Top: ENT-01 live storm damage never reaches infrastructure assets; ENT-02 flood tool rejects asset ids; ENT-03 drainage consequence only on tiled fields. **Now-fixed this re-run: none** — every prior finding was re-verified against current source.

## Stage index

| # | Stage | Verdict | Finding |
|---|---|---|---|
| 1 | Identity, registration and discovery | Fully functional | none |
| 2 | Inspection and condition decay | Fully functional | none |
| 3 | Night failure and notices | Partially functional — failure itself is live; the due notice repeats nightly | {pre}-04 (Medium, open) |
| 4 | Field blocking and work gating | Fully functional | none |
| 5 | Build, repair and condition restoration | Fully functional | none |
| 6 | Interaction with the enterprise it serves | Partially functional — consequence exists only on tiled fields | {pre}-03 (Medium, open) |
| 7 | Storm, flood and weather damage | Partially functional — damage mechanic exists but has no live asset caller; flood tool rejects asset ids | {pre}-01 (High, open), {pre}-02 (Medium, open) |
| 8 | Observation and alerts | Partially functional | {pre}-04 (Medium, open) |
| 9 | NAV, write-down and scoring | Partially functional — single live aggregator, one dead divergent pricer | {pre}-05 (Low, open) |
| 10 | Failure modes and recovery | Partially functional | {pre}-01, {pre}-02, {pre}-04 (open) |
| 11 | Profit, invariants and repeatability | Not verifiable at runtime; technical support partial | open findings above |

| — | findings-and-fixes.md | detail + regressions | all |
| — | verification.md | audit posture and scope | — |

All material claims in this folder are **source-verified** against direct reads of current `src/farmbench/**` and `lat.md/`. No `bun test`, check chain, model provider or dispatcher probe was run.
