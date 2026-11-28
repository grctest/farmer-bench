# Stage 03 — Night failure and notices

Verify the Night risk model, automatic caller and specific notices, and check notice repetition. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Night caller | automation.ts:385 `advanceInfrastructureNight(state, clock, seed)` | source-verified | live |
| Night risk | infrastructure-assets.ts:1410 `min(0.9, ((100-condition)/100)*0.2 + overdueDays*0.002)` | source-verified | exact formula |
| Notices | infrastructure-assets.ts:1457-1474 `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` | source-verified | emitted |
| Notice id | `uniqueNoticeId(NOTICE-INFRA-...year-day-index)` at 1460 | source-verified | fresh daily id |

## End-to-end trace

- **Exposed**: Night system, not a public tool
- **Reachable**: runs every Night for assets with `clock.day >= dueDay`
- **Executed**: failure draw mutates `failed` and condition -15
- **Effective**: failed asset blocks work and derates service
- **Observable**: notices carry codes and enabling tool
- **Settled / durable**: failure reduces NAV once
- **Repeatable**: guard `lastInspectedYearIndex === clock.yearIndex` prevents re-failure that year

## Verdict

Partially functional — failure itself is live; the due notice repeats nightly. Finding: LANE-04 (Medium, open).
