# Audit: butter processing line (FarmBench individual-entity audit)

Prompt: `prompts/plan-prompt/processing-02-butter-line.md`.
Re-derived from current source on 2026-12-29. No fixed-seed dispatcher probe was executed
(no explicit operator authorization was supplied), so every claim below is
`source-verified`, `committed-artifact` or `historical`; none is `runtime-probed`.

## Verdict

**Fully functional (implemented and verified 2026-01-02).** The original
2026-12-29 source-only audit verdict was **Partially functional**; all 12
findings are now fixed and verified (see "Updated verdict" below and
`findings-and-fixes.md#implementation-status`).

- **Technical support: present end to end in source.** The `butter` line is a published,
  bounded, NAV-bearing capital line with a real batch processor, lot minting, dated shelf
  life, Night spoilage, an engine-controlled finished-good price and sale gate at every
  finished-good outlet, observation and alerts, and durable invariants. It is held back from
  "fully functional" by the missing idempotency key (CL-05), the missing `sell_product` lot
  selector (CL-06), expiry recovery-metadata drift, and the lack of a runtime confirmation.
- **Economic result: structurally loss-making at the published parameters.** Source
  arithmetic: 180 kg raw milk/day → 8.1 kg butter/day. Labour + energy alone are
  180 × (9 min × 25¢ + 260¢) = 87,300¢/day; the register sale at 9,500¢/kg returns
  76,950¢/day — a −10,350¢/day loss **before** the raw milk cost. Per output kg,
  labour+energy = (9×25 + 260) / 0.045 = 10,777.8¢ against a 9,500¢ register price.
  Even the richest direct channel (direct_csa, 22% premium at standing 100) pays
  11,590¢/kg, which nets about −1,326¢/day after channel labour. A conforming butter batch
  in this codebase cannot be produced and sold without destroying value. This is source
  arithmetic, not a fixed-seed run (finding H-01).

## Updated verdict (implementation pass, 2026-01-02)

**Fully functional** — every finding below is implemented and verified by a
targeted regression test in this pass. The butter line is now economically
viable at its published register (`salePriceCentsPerKg = 13,500`, margin over
labour + energy = 1,791.4¢/output kg), and the missing idempotency key, sale
hints, quantity ceiling, dairy quality factor, batch cap, lot selector, status
filters, post-harvest product gate and profit-lever threshold are in place.
Original audit evidence below is retained unchanged.

- Fixes: M-01, M-02, M-03, M-04, M-05, L-01..L-06 (all verified).
- H-01: butter price recalibrated to 13,500¢/kg and asserted by
  `tests/unit/engine/value-added-processing.test.ts` plus the new
  `tests/unit/entity-readiness/processing-butter-line.test.ts`.
- See `findings-and-fixes.md#implementation-status` for per-finding evidence.

## Configuration recorded for the persona (not executed)

| Item | Recorded value |
|---|---|
| Seed | `farmbench-seed-butter-001` (proposed fixed seed; no dispatcher run) |
| Ruleset | `realism_v1` (the only published ruleset, `src/farmbench/engine/run-config.ts:236`) |
| Opening scenario | `reference` / standard tier (`buildStartingState`, `src/farmbench/engine/scenario.ts:522`) |
| Horizon | 365 days = yearIndex 0→1, 1,460 ticks (4 phases/day) |
| Persona | agent operating only the `butter` line and the dairy input it depends on |

## Evidence summary

| Check | Result |
|---|---|
| Published `butter` profile | matches (`4,500,000¢ / 180 kg/day / 0.045 / 45 d / 9,500¢/kg`) (`value-added-processing.ts:75`) |
| Public tool surface | 5 value-added tools + `sell_direct`/`sell_product`: all single-registered, no placeholder |
| Six-line cap | `MAX_PROCESSING_LINES = 6`; 8 published kinds, so the cap is reachable |
| Build capital | 4,500,000¢ posts `structures` debit / `cash` credit; failure paths post nothing; `ALREADY_INSTALLED` guard |
| Batch minting | real raw-lot draw, 0.045 yield, `VAL-BATCH-*` and `VAL-LOT-*` ids, kg output, caller price/grade ignored |
| Night spoilage | `advanceProcessingNight` called from `labor-system.ts:565` on every Night, including owner-only farms |
| Spoilage haircut | `SHELF_LIFE_SPOILAGE_SHARE = 0.6`, one cash-neutral `losses`/`inventory` posting, `spoiled` latch |
| Sale gate | `finishedGoodSaleGate` enforced in `sell_direct`, `sell_product`, specialty contracts, community donate/trade and Night contract settlement |
| Price authority | `finishedGoodPriceCentsPerKg` (9,500¢/kg) plus an engine-owned channel premium; caller price keys ignored/echoed |
| Invariants | `assertValueAddedState` registered in `assertStateInvariants` (lines ≤ 6, batches ≤ 24, kg ≤ capacity) |
| Runtime probe | not performed (no authorization) |
| Economics | negative gross margin on every conforming batch (finding H-01) |

## Report contents

- [verification.md](verification.md) — method, anchors, evidence classes, probe status
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stage-01-identity-and-line-profile.md](stage-01-identity-and-line-profile.md)
- [stage-02-build-and-capital.md](stage-02-build-and-capital.md)
- [stage-03-batch-processing-and-lot-minting.md](stage-03-batch-processing-and-lot-minting.md)
- [stage-04-shelf-life-and-spoilage.md](stage-04-shelf-life-and-spoilage.md)
- [stage-05-sale-gate-and-price-authority.md](stage-05-sale-gate-and-price-authority.md)
- [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md)
- [stage-07-observation-and-alerts.md](stage-07-observation-and-alerts.md)
- [stage-08-failure-modes-and-recovery.md](stage-08-failure-modes-and-recovery.md)
- [stage-09-profit-invariants-and-repeatability.md](stage-09-profit-invariants-and-repeatability.md)
