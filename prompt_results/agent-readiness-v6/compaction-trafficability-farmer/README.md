# 59 — Compaction-and-trafficability farmer (source-only audit)

**Verdict: Partially functional.** Technical: Partial. Economic: Not established. Runtime **not re-probed**; claims labelled source-verified / committed-artifact / historical. Frame: 365-day horizon, `--seed 1` persona (§2); no run executed.

| Stage | Doc | Verdict |
|---|---|---|
| 1 Orientation | [1-orientation.md](1-orientation.md) | Partial — same persisted gate, but spray-window read diverges |
| 2 Wait-or-go | [2-wait-or-go.md](2-wait-or-go.md) | Partial — CT-01/CT-02 still open |
| 3 Drainage assist | [3-drainage-assist.md](3-drainage-assist.md) | Partial — live, but caller-designed coefficient at fixed price |
| 4 Tillage interaction | [4-tillage-interaction.md](4-tillage-interaction.md) | Partial — live via work orders; no `till_field` tool (by design) |
| 5 Compaction pricing | [5-compaction-pricing.md](5-compaction-pricing.md) | Partial — uplift is persisted state, but docs call it advisory-only |
| 6 Windows | [6-windows.md](6-windows.md) | Partial — default-true trafficability in reads |
| 7 Profit | [7-profit.md](7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Headlines: CT-03 resolved (blowout called from agronomy weather pass, `NOTICE-TILE-BLOWOUT`/`TILE_BLOWOUT` + queued repair). CT-01 (no single shared gate) and CT-02 (`trafficOverride` with no prerequisite) remain open in current source.
