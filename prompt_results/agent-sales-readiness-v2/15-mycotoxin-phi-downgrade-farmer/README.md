# Mycotoxin and PHI downgrade — agent-readiness audit

Lens: wet-held grain and harvest inside a spray interval force sample grade and
residue penalties. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** PHI violations force sample grade at harvest, wet
holding raises a mycotoxin index that forces sample grade at every outlet, and
residue/lineage gates refuse a sale. Gaps: the observed `mycotoxinRiskIndex` is a
display value while the settled grade uses the lot-carried inputs, so an agent
can see a number that differs from settlement; and the residue screen is drawn
per product/lot/day, so a retry on another day re-rolls.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | PHI, wet-hold and residue status are readable. |
| 2 | PHI breach | [02-phi-breach.md](02-phi-breach.md) | In-interval harvest sets grade `sample`. |
| 3 | Mycotoxin risk | [03-mycotoxin-risk.md](03-mycotoxin-risk.md) | Index ≥ 50 forces sample grade at every outlet. |
| 4 | Grade downgrade | [04-grade-downgrade.md](04-grade-downgrade.md) | Canonical table prices the downgrade. |
| 5 | Traceability | [05-traceability.md](05-traceability.md) | Incomplete lineage is a hard sale refusal. |
| 6 | Residue test | [06-residue-test.md](06-residue-test.md) | Failure rejects the sale and fines. |
| 7 | Avoidance payoff | [07-avoidance-payoff.md](07-avoidance-payoff.md) | Penalties are priced, but the preview differs. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real money; no committed probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
