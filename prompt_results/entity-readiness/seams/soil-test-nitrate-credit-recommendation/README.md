# Soil test → nitrate credit → recommendation seam

Narrow three-entity seam: a soil test's measured nitrate becomes a
freshness-weighted credit, then an authoritative N recommendation, then a
fertiliser application, then crop quality. The audit question is whether the
same measured nitrogen is counted once.

- Seed: **42**, ruleset: **current**, opening scenario: **standard diversified farm**, horizon: **365 days**.
- Runtime: **not re-probed**.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially
functional -> Partially functional; all five findings re-verified, one new
latent Low finding added.)

- Technical support: **Partially functional.** The test is state-derived (no
  caller nitrate), the credit settles once per test, and the recommendation is
  fed from the same measured nitrate. But settlement *adds* the measured nitrate
  back into the very soil pool it was sampled from (double count, F1), and the
  advice readout, the fertiliser order and the Night settlement compute the
  freshness of the same test differently (F2).
- Economic result: **Exploitable.** The added nitrate raises the soil pool, which
  raises sufficiency and quality, so yield/value can be inflated by taking
  repeated tests (each one re-adds measured nitrate). Not quantified at runtime.

## Files

| File | Stage |
|---|---|
| [stage-01-measurement-authority.md](stage-01-measurement-authority.md) | Measurement authority |
| [stage-02-one-shot-credit.md](stage-02-one-shot-credit.md) | One-shot credit |
| [stage-03-recommendation-authority.md](stage-03-recommendation-authority.md) | Recommendation authority |
| [stage-04-application.md](stage-04-application.md) | Application |
| [stage-05-quality-grade.md](stage-05-quality-grade.md) | Quality and grade |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Evidence, limits, queries |

## Finding counts

Critical 0 · High 1 · Medium 2 · Low 3 (see [findings-and-fixes.md](findings-and-fixes.md)).

## Enhancement pass

Every finding was re-derived from current source. Counts: 5 confirmed /
0 corrected / 0 invalidated / 0 superseded / 1 new (NEW-01, Low: the
`soil_test` handler applies the nitrate credit to the soil outside the one-shot
settlement marker). See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).
