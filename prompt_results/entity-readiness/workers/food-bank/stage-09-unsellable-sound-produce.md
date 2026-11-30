# Stage 9 — Specific duty: unsellable but sound produce

## Claim under audit

Is the outlet specifically for sound unsellable produce (not a premium channel), can a grade-rejected lot still be donated, and is the standing effect distinct from a sale price?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts:1266-1269` | source-verified | safety check independent of grade; no `buildSettlementTicket` |
| `engine/community.ts#neighbourSaleBlock` | source-verified | sale-grade block reused for safety only, not a price gate |
| `tools/registry/community.ts:1297-1317` | source-verified | fixed +8 standing gain, no cash price |
| `engine/scoring.ts:407-420` | source-verified | donated standing neutralized in NAV (no premium credit) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `donate` graded-out lot | safety gate passes | inventory debited, +8 standing | n/a | receipt with lotId | transferId | no revenue | `community.ts:1281-1317` | source-verified |
| Separation | `buildSettlementTicket` | sale path only | never invoked by donate | n/a | — | — | no dockage/price on gift | `engine/elevator.ts#buildSettlementTicket` | source-verified |

## Verdict

**Mostly functional.** The gift is safety-gated, not grade/price-gated, and never inherits a settlement ticket; NAV neutralization prevents a premium backdoor. Runtime not re-probed.

## Regression scenarios

Positive: a lot rejected by a spot buyer for grade donates if sound and traceable, granting +8 with zero revenue. Negative: a forged `price`/settlement argument on `donate` is ignored or rejected.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
