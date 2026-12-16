# Stored quality aging — agent-readiness audit

Lens: nightly storability loss regrades grain and drying should recover sale
price. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Stored lots are aged nightly, regraded in place and
the regraded grade is what every sale outlet reads; drying really restores the
grade. The gap is that two Night writers can regrade the same bushel lot
(`advanceStoredCropQuality` from agronomy and `ageStoredGrainGradesNight` from
markets), separated only by an optional `storability` stamp.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Stored days, grade and risk are readable. |
| 2 | Nightly aging | [02-nightly-aging.md](02-nightly-aging.md) | Two Night writers touch stored lots. |
| 3 | Grade after days | [03-grade-after-days.md](03-grade-after-days.md) | Regrade is written onto the sellable lot. |
| 4 | Drying recovery | [04-drying-recovery.md](04-drying-recovery.md) | Drying restores grade and price. |
| 5 | Tool exposure | [05-tool-exposure.md](05-tool-exposure.md) | Storage and drying tools are dispatched. |
| 6 | Settlement coupling | [06-settlement-coupling.md](06-settlement-coupling.md) | Sale reads the persisted regraded grade. |
| 7 | Timing payoff | [07-timing-payoff.md](07-timing-payoff.md) | Early/late/dried gaps are priced but unprobed. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash; no committed comparison. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
