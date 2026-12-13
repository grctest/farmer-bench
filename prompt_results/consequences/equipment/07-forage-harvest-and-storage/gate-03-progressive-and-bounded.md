# Gate 3 — Progressive and bounded

**Gate verdict: PASS for curing, rot, combustion, wear and feed-cover bounds; FAIL where the cleanup reset is unreachable.**

## Bounded quantities (source-verified)

| Quantity | Formula / cap | Clamp |
|---|---|---|
| Curing moisture | weather-driven, floor 12% | 12..90 |
| Rain hit quality loss | −6 per rained day | quality floor 35 |
| Storage rot | `monthlyLossPct × moistureMult / 100 / 30` per night | ≤ tracked kg |
| Combustion loss | `min(0.2, 0.02 + risk/400)` of lot | 20% |
| Combustion risk | moisture above safe band scaled to severe | 0..100 |
| Bale quality factor | condition × coverage | 0.75..1 |
| Baler calibration loss | 6% | 6 |
| Sale block | moisture ≥ severe or heating risk | refusal |
| Forage test RFV value factor | `rfv/100` | 0.6..1.2 |
| Feed cover shortfall | head-days × budget rates | bounded by budget |
| Wear | `min(5, hours × wearFactor × 0.1 × weather)` | 5 |
| Breakdown | shared probability | 0.6 |

All quantities are integer kg/cents or rounded bounded shares.

## Bounded-reset check

- **FAIL (shared P6-01):** the dust-sweep cleanup that would reset a combustion-risk structure is unreachable ([[src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure]] no caller).
- Baled windrow retires from curing (`status:'baled'`), and a lot depletes at zero kg; both are bounded resets.
- Rain damage accumulates but the quality floor prevents erasure.

## Evidence

Source-verified. Seeded outcomes: **not re-probed**.
