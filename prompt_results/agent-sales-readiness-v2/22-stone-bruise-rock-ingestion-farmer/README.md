# Stone, bruise and rock ingestion — agent-readiness audit

Lens: stone load docks root-crop value and rock without a trap bills repair and
downtime. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Stone load reduces harvested quantity at
completion, and an untrapped rock strike posts repair cash, machine condition
loss and real out-of-service downtime. The gap: the posted repair is
`8,500 × stoneLoad` (max 25,500) while the published `ROCK_INGESTION_DAMAGE_CENTS`
is 25,000, and the damage is gated by an extra seeded roll, so the documented
damage bill is not the amount actually charged.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Stone load, risk and machine condition are readable. |
| 2 | Stone scoring | [02-stone-scoring.md](02-stone-scoring.md) | `stoneBruiseDockagePct` reduces harvested quantity. |
| 3 | Dockage at sale | [03-dockage-at-sale.md](03-dockage-at-sale.md) | Fewer bushels reach the sale, so revenue falls. |
| 4 | Rock ingestion | [04-rock-ingestion.md](04-rock-ingestion.md) | Untrapped rock → repair cash and condition loss. |
| 5 | Downtime | [05-downtime.md](05-downtime.md) | `applyHarvestDowntime` marks the machine out of service. |
| 6 | Wiring | [06-wiring.md](06-wiring.md) | Both helpers are called inside harvest completion. |
| 7 | Mitigation payoff | [07-mitigation-payoff.md](07-mitigation-payoff.md) | Stone-pick and rock trap change the outcome. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash; no committed probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
