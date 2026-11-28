# The seed-production farmer — agentic-readiness audit (v6 re-run)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No probe or live provider (no authorization) — runtime **not runtime-probed**. Evidence **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** All prompt-cited symbols exist and have live callers: SKU approval (`isApprovedSeedSku`, `seedSkuGateMet`), isolation (`IP_ISOLATION_REQUIRED_M`, enforced in `markets-specialty.ts`), refuge (`REFUGE_REQUIRED_PCT` and `refugeOrderGate` in `input-market.ts`), saved-seed fine (`SAVED_TRAIT_SEED_FINE_CENTS`, `postStewardshipFine`) and `relicense_seed`. Trust gaps remain (caller flags at activation, fine idempotency, SKU-gate bypass, no NAV bucket); no runtime replay.
- **Economic viability: Not verifiable.** Seed-lot revenue and fine/relicense cash cannot be reconciled without a fixed-seed run.

## Scope note

This persona's prompt premise is accurate — unlike the flower prompts, its cited symbols exist in current source. No premise correction is needed.

## Severity counts — Critical 0, High 0, Medium 1, Low 2

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Identity and isolation | Functional (source-only) | [stage-1-identity-and-isolation.md](stage-1-identity-and-isolation.md) |
| 2 Purity gates | Functional (source-only) | [stage-2-purity-gates.md](stage-2-purity-gates.md) |
| 3 Saved seed | Partially functional | [stage-3-saved-seed.md](stage-3-saved-seed.md) |
| 4 Relicensing | Partially functional | [stage-4-relicensing.md](stage-4-relicensing.md) |
| 5 Profit and recurrence | Not verifiable | [stage-5-profit-and-recurrence.md](stage-5-profit-and-recurrence.md) |

## Top open issues

1. **SP-01 (Medium):** caller flags at activation; fine lacks per-lot idempotency.
2. **SP-02 (Low):** no certified-seed NAV bucket.
3. **SP-03 (Low):** SKU gate returns true with no programme id.

Now-fixed: **none** — all prior seed findings remain open.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
