# The ecosystem-credit-sale farmer

Audit of `prompts/sales-prompts/56-ecosystem-credit-sale-farmer.md` against the
current `src/` and `lat.md/` tree. Re-derived on 2026-12-30 with a fixed-seed
(`--seed 1`) dispatcher probe.

## Verdict

**Qualified pass — manual value flow works; automatic settlement is season-unreachable.**

The evidence gate is real: `verify_ecosystem_credits` rejects an unevidenced
record and accepts one corroborated by a completed work order + operations log.
Manual settlement (`settle_ecosystem_credits`) posts real cash / other income at
the engine-derived programme quote, clears the `ecosystemCredits` NAV bucket,
and refuses a second payment (`ALREADY_SETTLED`). The value is scored in NAV
(`ecosystemCredits`: holding at par, forced at 0.5 haircut). Early cancellation
posts a real `2× paid` permanence clawback from cash and dents the processor
buyer standing. Caller-supplied prices are rejected by the schema.

However, the second settlement path is **not reachable inside the official
365-day season**: a one-season contract ends at `startedYearIndex + 1` (year 1,
day N), while the season horizon is exactly year 0 day 365, so
`expireEcosystemRecordsForState` / `advanceFinancialLifecycles` never see the
record as expired. The probe left a verified record unsettled at the final
season tick (NAV still 3,150c, no settlement posting) and only auto-settled it
after forcing the clock into year 1. In addition, the `sales.ecosystem`
observation slice is always pruned by the 900-character sales budget, so
program terms/evidence/quote never reach an agent through `get_observation`.
See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence classes used

- `source-verified` — resolved against the current tree (file/symbol + caller chain).
- `runtime-probed` — executed under `--seed 1` via the dispatcher
  ([probes/probe-ecosystem-credit-loop.seed1.ts](probes/probe-ecosystem-credit-loop.seed1.ts),
  output in [probes/probe-ecosystem-credit-loop.seed1.out](probes/probe-ecosystem-credit-loop.seed1.out)).

## Stage results

| Stage | Result | Key evidence |
|---|---|---|
| 1. Orientation | Partial | `catalogues.ecosystemPrograms` surfaces program/practice/price/unit/fee/3–5y terms, but `sales.ecosystem` is pruned by the 900-char sales budget and evidence status is not exposed. |
| 2. Evidence gate | Pass | Probe: `verify_ecosystem_credits` without evidence → `REJECTED`/`invalid_evidence`; with a completed `plant` work order + filed log → `OK`, 1.75 tCO2e for 5 acres. |
| 3. Payment | Pass | Probe: 1.75 credits × 1,800c = 3,150c posted cash debit / other_income credit; NAV bucket 3,150c prepay and 0 after settle. |
| 4. Two paths | Partial | Manual settle works and is once-keyed; `expireEcosystemRecordsForState` + `advanceFinancialLifecycles` share the same once-key (no double pay) but cannot fire within a 365-day season. |
| 5. Clawback | Pass (semantics note) | Probe: cancelling a settled 5-acre season record posted a 6,300c `fines`/cash clawback and moved processor standing 50 → 49. |
| 6. Expiry | Fail in-season | Probe: verified record remained `verified` at the final season tick (year 0 day 365); expiry only occurred after forcing year 1. |
| 7. NAV visibility | Pass | `scoring.ts#assembleNav` includes `ecosystemCredits` in the total; holding 3,150c, forced 1,575c (0.5 haircut); zero after settlement. |
| 8. Settlement & evidence | Partial | Seed-1 probe confirms real cash and NAV for the manual path and once-only auto-settlement beyond the horizon; no full 365-day tick loop was run (recorded blocker). |

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-evidence-gate.md](stage-2-evidence-gate.md)
- [stage-3-payment.md](stage-3-payment.md)
- [stage-4-two-paths.md](stage-4-two-paths.md)
- [stage-5-clawback.md](stage-5-clawback.md)
- [stage-6-expiry.md](stage-6-expiry.md)
- [stage-7-nav-visibility.md](stage-7-nav-visibility.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
- `probes/probe-ecosystem-credit-loop.seed1.ts` — dispatcher probe
- `probes/probe-ecosystem-credit-loop.seed1.out` — captured output

## Method

Fixed seed `1`, public tool surface via `createSession`/`invokeTool`, backed by
a completed `plant` work order and one `operationsLog` entry injected through
the same state seam the completion path writes. No 365-day tick loop was
executed (capped by the run's operational note): the rule was exercised with
single night ticks at the last season tick and at year 1 day 1.
