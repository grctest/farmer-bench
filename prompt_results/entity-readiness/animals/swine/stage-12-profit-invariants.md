# Stage 12 — Profit, invariants and repeatability

## Scope

Fixed-seed 365-day swine year economics; repeat farrow-to-finish; guard paths
fail safely; technical support vs economic viability reported separately.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | all tools registered once |
| Reachable | Pass | source-verified | opening state, livestock domain |
| Executed | Pass | source-verified | full loop reachable (source) |
| Effective | Partial | source-verified | several mechanics unwired (SW-02/05/09) |
| Observable | Pass | source-verified | observation/status/alerts present |
| Settled & durable | Pass | source-verified | ledger/NAV/invariants |
| Repeatable/economical | Fail (economic) | source-verified arithmetic | finish-to-market loses ~12k–22k¢/head |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Ledger | balanced `postLedgerEntry`; cash reconciled; once keys on manure handling / hire / disposal | `ledger.ts:150`; `livestock-tick.ts:1714` | source-verified |
| NAV | herds value via `livestockNavValueCents`; weaned premium in NAV; forced liquidation | `scoring.ts:698-710,892-1005` | source-verified |
| Invariants | `assertStateInvariants` on every validated tick (`tick.ts:122`) and read | `state/invariants.ts:256` | source-verified |
| Movement cap | `HERD_MOVEMENT_CAP` 256, purchase proof retained | `livestock-movements.ts:57` | source-verified |
| Procedure-adjusted sale | `procedureAdjustedSaleCents` live on cull quote | `livestock-sale-gate.ts:156`; `registry-livestock.ts:2660` | source-verified |
| Weather breeding | `thiConceptionPenalty`/`gestationLossProbability` consume day weather | `livestock-breeding.ts:354-390` | source-verified |
| Scoring | `scoreFarmRun` includes herd + weaned premium; bankruptcy forces liquidation | `scoring.ts:1408` | source-verified |

## Economics reconciliation (source-derived, 1 head, grade A, 140 kg)

| Line | Cents |
|---|---|
| Acquisition (`purchase_price_cents_per_head`) | −30,000 |
| Starter feed 7.5 kg @30¢ | −225 |
| Grow feed 300 kg @30¢ (120 d × 2.5 kg) | −9,000 |
| Manure handling 120 d @1¢ | −120 |
| Processor gross (140 kg × 0.74 × 2.20462 lb × 75¢ × 1.0) | +17,132 |
| Live cull gross (140 kg × 165¢/kg × 0.8 condition) | +18,480 |
| **Net processor / live** | **≈ −22,213 / −20,865** |

Even at best-case welfare premium (+8%) and careful transport (+2%), the
finish-to-market cycle cannot recover the catalog purchase price. The
farrow-to-piglet path (10 piglets × 5,000¢ = 50,000¢ per litter) is the only
plausible revenue route, but the 180-day purchase age already places bought
swine past market weight and the `swine_sow` FCR (6) is unwired.

## Guard paths (source-verified)

| Guard | Result |
|---|---|
| Over-capacity purchase (`head` > 100) | `HOUSING_CAP_EXCEEDED`, no state change |
| Missing soy-meal | accepted only with `allowIncompleteRation`; otherwise 0.45 gain multiplier applied |
| Heat wave | `heatIntakeFactor` cut plus thermal health/mortality |
| ASF lock | `STANDSTILL_BLOCK` / `QUARANTINE_BLOCK` |
| Withdrawal sale | `WITHDRAWAL_BLOCKED` |
| Dead-animal sale | `DEADSTOCK_NOT_SALEABLE` |
| Unknown facility | `UNKNOWN_ID` |
| Unknown `housingId` | **silently ignored** (SW-07) |
| Unknown operator chore | `PRECONDITION_FAILED` `hire_worker` |

## Findings

- **SW-03 (High, economic)** — finish-to-market is structurally unprofitable.
- **SW-02 (High)** — role baselines unwired.
- **SW-04 (Medium)** — bought swine past 120-day endpoint.
- **SW-05 (Medium)** — facility capacity not consumed by tick/welfare.
- **SW-06/07/08/09/10/11/12** — Low/Medium noted in `findings-and-fixes.md`.

## Verdict

**Technical support: partial. Economic viability: not viable on the finishing
path.** Overall **Partially functional**. Runtime behaviour was not re-probed;
the economics above are source arithmetic, not a fixed-seed run.

