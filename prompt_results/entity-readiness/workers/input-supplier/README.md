# Input supplier counterparty — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — (Low) — Stale availability comment claims a 0.9 neutral factor.

## Recorded context

- Seed: `b041-reaudit` (fixed; no public-dispatcher probe authorized).
- Ruleset: shipped catalog (`reputation.ts`, `input-market.ts`, `input-supplier-standing.ts`).
- Opening scenario: day 1 morning from `buildStartingState(catalog)`; agent places input orders, checks availability/quote from standing, settles/cancels and re-reads the supplier score.
- Horizon: 365-day crop year / 1460 phase ticks; second-year paths source-only.
- Evidence: **source-verified** direct reads of current `src/`; runtime **not re-probed**; prior reports **historical**/**committed-artifact** leads only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and catalog | `stage-01-identity-and-catalog.md` | Mostly functional |
| 2 Discovery and interaction | `stage-02-discovery-and-interaction.md` | Fully functional |
| 3 Standing and effect | `stage-03-standing-and-effect.md` | Mostly functional |
| 4 Spatial and setback interaction | `stage-04-spatial-and-setback-interaction.md` | Mostly functional |
| 5 Reputation consequences | `stage-05-reputation-consequences.md` | Mostly functional |
| 6 Observation and alerts | `stage-06-observation-and-alerts.md` | Mostly functional |
| 7 Failure modes and recovery | `stage-07-failure-modes-and-recovery.md` | Mostly functional |
| 8 Profit, invariants and repeatability | `stage-08-profit-invariants-and-repeatability.md` | Not verifiable (source-only) |

## Open findings

| ID | Severity | Summary |
|---|---|---|
| I-02 | Low | Stale comment at `input-market.ts:622-623` claims a 0.9 neutral availability factor; code uses 0.5 and a 1.0 service fee |

## Now-fixed items

- **I-01 (was High, "one global supplier key cannot represent multiple input suppliers") — RESOLVED [source-verified].** `reputation.ts#inputSupplierReputationKey:309-313`, `#getInputSupplierReputationScore:315-324` and `#recordInputSupplierStanding:333-363` now resolve per-supplier keys (`input_supplier:<id>`). They are live at `input-market.ts:624-625` (availability + price), `input-market.ts:400-405` (cancellation dock) and `input-supplier-standing.ts:34-39` (settlement credit). Two suppliers can hold independent standing; the literal single-global-key gap no longer reproduces. Residual caveat: `recordInputSupplierStanding` also mirrors the delta onto the global key (`reputation.ts:356-362`), so id-less suppliers (global fallback at `:320-322`) still inherit deltas from id'd suppliers — documented, not a separate finding.
- **Availability no longer hard-coded full 1.0** [source-verified] — `input-market.ts#inputAvailability` consumes the persisted score (`:626`, `:631`).
- **Quote priced by standing** [source-verified] — `reputationServiceFeeMultiplier` applied at `input-market.ts:627-628,737`.
- **Standing writable once per settled order, docked once on cancellation** [source-verified] — `input-supplier-standing.ts#withSupplierSettlementStanding:24-53` (called `:918`) and `input-market.ts:392-413`.

See `findings-and-fixes.md` and `verification.md`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — (Low) — Stale availability comment claims a 0.9 neutral factor.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `I-02` — Low — Low — (Low) — Stale availability comment claims a 0.9 neutral factor

Resolved since the prior audit:

- I-01 (already resolved) — **Re-verified fixed:** `inputAvailability` consumes persisted standing; quotes apply `reputationServiceFeeMultiplier`; `recordInputSupplierStanding` is the single writer; `PESTICIDE_STORAGE_CENTS_PER_L`/`STORAGE_EFFICACY_HALF_LIFE_DAYS` (`sprayer-hygiene.ts`)

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
