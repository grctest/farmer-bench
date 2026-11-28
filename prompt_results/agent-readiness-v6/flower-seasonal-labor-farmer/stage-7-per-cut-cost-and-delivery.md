# Stage 7 — Per-cut cost and delivery — flower seasonal-labor farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Effective | per-cut cost | `engine/crop-completion.ts:1363` `workerSkillFactor`, no labour ledger line | skill/fatigue change lot value; no per-cut charge (SL-04) | source-verified |
| Effective | delivery window | `engine/direct-channels.ts#directCapacityRemaining`, `engine/buyer-standing.ts#buyerStandingBlock`, `FLORIST_PROGRAMME_ID` | standing/capacity live; no crew-linked window (SL-05) | source-verified |
| Reachable | florist sale | `market-channels.ts:359` `buyerStandingBlock` | blacklisted buyer blocked — **now fixed (AUD-03)** | source-verified |
| Observable | shortfall | `engine/observe-alerts.ts#crewPayRampProjection` | generic crew alert, no delivery miss tied to cutting | source-verified |

## Trace

- **Exposed / reachable:** cuts settle and florist sale is standing-gated.
- **Executed / effective:** crew state reaches lot value, but not cost; no delivery commitment bound to crew.
- **Settled:** one cash post per sale.
- **Repeatable:** no runtime replay.

## Gaps / now-fixed

- **Now-fixed AUD-03:** standing block live in `sell_direct`.
- SL-04 (High) per-cut charge; SL-05 (Medium) delivery commitment; SL-06 (High) cull outlet.

## Verdict rationale

The persona's distinguishing claim (each cut carries a real labour charge and delivery commitment) is only partially present.
