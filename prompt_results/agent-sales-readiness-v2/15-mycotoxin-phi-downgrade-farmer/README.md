# Audit 15 — The mycotoxin-phi-downgrade farmer

Persona: fixed-seed (`--seed 1`) 365-day compliance-safe grain agent. It respects pre-harvest intervals, avoids wet holding, and checks that downgrades/residue flags change grade, buyer acceptance and cash. Scope: PHI, mold and residue penalty transmission only.

**Verdict: penalties are LIVE.** PHI sets sample grade, wet holding can force sample grade at sale, residue failure blocks/credits, and traceability is a real gate on livestock/processed sales. Several prompt-cited symbol locations are stale, and the grain observation reports a suspected downgrade only as a flag.

Design baseline: `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/catalog-domains.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — PHI breach](stage-2-phi-breach.md) · [Stage 3 — Mycotoxin risk](stage-3-mycotoxin-risk.md) · [Stage 4 — Grade downgrade](stage-4-grade-downgrade.md)
- [Stage 5 — Traceability](stage-5-traceability.md) · [Stage 6 — Residue test](stage-6-residue-test.md) · [Stage 7 — Avoidance payoff](stage-7-avoidance-payoff.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings
| ID | Severity | Summary |
|---|---|---|
| F15-01 | High | `phiViolated` is a local variable, not a published helper; the penalty is a `sample` grade stamp. |
| F15-02 | Medium | Mycotoxin risk is live at sale (`sample` override) but labelled advisory in observation. |
| F15-03 | Medium | Traceability gates livestock/processed sales but is notice-only in grain sale observation. |
| F15-04 | Low | Residue penalties are a fine/hold/NAV credit, not a repricing of the lot. |

