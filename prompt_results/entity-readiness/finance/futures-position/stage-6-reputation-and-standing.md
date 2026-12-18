# Stage 6 — Reputation and standing

**Stage verdict: Partially functional.** All named reputation multipliers and default recording are state-derived and caller-proof; the futures maintenance floor reads persisted standing. However, it reads the processor key rather than a broker key, and no futures outcome writes that standing (FUT-07).

Persona: seed `1`, standard ruleset/scenario, 365-day horizon. All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence class |
|---|---|---|
| `COUNTERPARTY` keys published and persisted | Pass | source-verified |
| `reputationPriceMultiplier` / `reputationTermsMultiplier` / `reputationServiceFeeMultiplier` state-derived, no caller score | Pass | source-verified |
| `recordDefaultReputation` persists a remembered default | Pass | source-verified |
| Futures floor uses persisted score, not caller label | Pass | source-verified |
| Documented counterparty identity matches code (broker) | **Fail (FUT-07)** | source-verified |
| Futures activity builds/damages the driving standing | **Fail (FUT-07)** | source-verified |

## Complete trace

| Element | Current source reality |
|---|---|
| Public tool / action / exact schema | `get_reputation` / `get_buyer_standing` read standing; `get_futures_positions` publishes the resulting `maintenanceFloorCents`; `deposit_futures_margin` and `close_position` are the actions that respond to a call. No tool accepts a score, multiplier or standing label for futures. |
| Registration / availability | Single registry entries; reputation tools are read-only and phase-available; no shadow aliases for futures standing. |
| Handler / engine mutation | `reputation.ts#COUNTERPARTY` (lines 16–40) publishes keys (`elevator`, `elevatorStaff`, `processor`, `landlord`, … — no broker key); `#reputationPriceMultiplier` (103–106) = `0.95 + score/1000`, neutral 50 → 1.0; `#reputationTermsMultiplier` (109–111) = `0.9 + score/500`; `#reputationServiceFeeMultiplier` (119–121) = `2 - priceMultiplier`; `#getReputationScore` (150–155) reads `state.reputation.counterparties[key]` with a neutral fallback; `#recordDefaultReputation` (262–274) writes `adjustReputation(... -25/-30, 'forward contract defaulted')` — a persisted hit on a forward default. |
| Scheduler / Night caller | Option premium widening via `options.ts#standingPriceFactor` and the futures floor via `market-system.ts#futuresMaintenanceFloorCents` are read at mark time and Night enforcement; no Night pass rewrites a futures-driven standing. |
| Persisted state / invariants | `CounterpartyReputationState` carries `score`, `defaults`, `violations`, `lastUpdate*`, `lastReason`; `recordViolationReputation` uses absolute-day marks to dedupe; the floor is recomputed from the ledger-derived mark and persisted score. |
| Observation / alert | `get_futures_positions` reports the standing-aware floor (FUT-01 resolved); persona observation reports `marginCallRisk`, floor, equity and shortfall; `noticeEnablingTool` resolves `deposit_futures_margin`. |
| Ledger / NAV | Reputation changes no ledger posting and no NAV value (`reputation.ts` header, lines 1–4); it changes terms only. A futures liquidation posts a balanced settlement, not a reputation hit. |
| Exact symbols | `reputation.ts#COUNTERPARTY:16`, `#reputationPriceMultiplier:103`, `#reputationTermsMultiplier:109`, `#reputationServiceFeeMultiplier:119`, `#getReputationScore:150`, `#recordDefaultReputation:262`; `market-system.ts#futuresMaintenanceFloorCents:1231`, line 1237; `options.ts#standingPriceFactor:125`. |

## Reality vs intent

- `lat.md/finance.md` line 85 and `lat.md/events-markets.md` line 23 describe standing reaching market terms, with `standingPriceFactor` neutral at 50 and spanning ±10%, and a low-standing broker widening the futures floor. `futuresMaintenanceFloorCents` does exactly that from a persisted score: `standingFactor = round((1 + (50 - score)/500) × 1000)/1000`, floored with `_MAINTENANCE_MARGIN_RATE`. No caller value participates.
- A remembered default is implemented for forward contracts (`recordDefaultReputation`) and for lender keys (`LENDER_REPUTATION_KEY`), but a futures liquidation is handled purely as a balanced payable — no default hit. The design docs do not require a futures-side hit, so this is folded into FUT-07 rather than opened separately.
- The mismatch is the identity: the code reads `COUNTERPARTY.processor`, which is built by processor livestock/custom-work paths, while docs say "broker" and no futures path writes it. Small economic effect (±10% of the 6% floor), so Low. See [findings-and-fixes.md](findings-and-fixes.md).
