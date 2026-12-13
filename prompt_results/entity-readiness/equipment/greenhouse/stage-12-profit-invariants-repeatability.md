# Stage 12 - Profit, invariants and repeatability

Verdict: **Not verifiable** (economic); technical support **partial** (source-verified).

## Claim under test

Reconcile a fixed-seed 365-day year through enabling and setpoint energy, water, scout and release labour, disease losses, storm/flood damage, repair, structure resale and postharvest/direct sales. Repeat a second cycle to prove climate, disease and beneficial memory are durable; prove guards fail safely. Confirm the seam, its crops, energy ledger entries and receivables survive the next tick and year boundary.

## Evidence

| Element | Evidence | Class |
|---|---|---|
| Tick/year boundary | `src/farmbench/engine/tick.ts#runTick` (87); climate records, fault ordinals, release records and structure condition persist | source-verified |
| Observation | `buildObservation` (`observe.ts` 3336); greenhouse status and alerts | source-verified |
| Ledger once | `postLedgerEntry` (`ledger.ts` 147); energy, scouting, beneficial, service, repair each post once | source-verified |
| Scoring | `scoreFarmRun` (`scoring.ts` 1320); structures 454-490/826; crop lots | source-verified |
| Invariants | `assertStateInvariants` (`state/invariants.ts` 121) | source-verified |
| Guard paths | duplicate enable, invalid setpoint, fault, invalid release, flood, double sale | source-verified |
| Second cycle | Structural: seam, degree-hours, release expiry, fault days | source-verified |
| Profitability | No run executed (seed `gh-audit-2026`, ruleset `standard`, 365 recorded only) | not verified |

## Economics (source-derived)

- Nightly energy: heat `2,400c x (1 + min(1, heating demand))` = 2,400-4,800c; vent 400-800c; closed 800-1,600c.
- Protected structure capital: `greenhouse 6,000,000c/acre`, `high_tunnel 2,400,000c`, `nursery 1,800,000c`, `cold_frame` (per `PROTECTED_STRUCTURES`).
- Yield uplift: greenhouse 1.35x, high tunnel 1.18x, nursery 1.1x on covered acres, plus a 90/45/30-day season extension.
- Scouting 1,000c per 3+ days; beneficial release `acres x profile cost`.
- **Not established** without a played season with crop margins.

## Notes

- Technical and economic results are reported separately; no reference or seed-1 profitability is assumed.
