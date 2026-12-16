# Postharvest DON mycotoxin sample grade — agent-readiness audit

Lens: field Fusarium risk plus warm wet holding composes a mycotoxin index that forces a grain
lot to `sample` grade at every sale outlet. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Field DON persists onto the lot, the index composes moisture,
temperature and hours, and the sample-grade gate runs at the outlets; one lot-quality readout
still prices the index at a hardcoded 20 °C.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Lot readout exposes moisture, temp, wet hours, DON risk. |
| 2 | Field risk | [02-field-risk.md](02-field-risk.md) | Harvest stamps `donRiskPct` from disease pressure. |
| 3 | Storage composition | [03-storage-composition.md](03-storage-composition.md) | Bounded index from moisture, bin temp and hours. |
| 4 | Grade gate | [04-grade-gate.md](04-grade-gate.md) | ≥50 forces `sample` at every outlet. |
| 5 | Profit | [05-profit.md](05-profit.md) | Dockage settles once; no paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
