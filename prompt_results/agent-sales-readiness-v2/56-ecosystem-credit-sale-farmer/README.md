# The ecosystem-credit-sale farmer

Audit of `prompts/sales-prompts/56-ecosystem-credit-sale-farmer.md` against the
current `src/` and `lat.md/` tree. Re-derived on 2026-12-30 with a fixed-seed
(`--seed 1`) dispatcher probe.

## Verdict

**Qualified pass — manual value flow works; automatic settlement is season-unreachable.**

> Superseded by the **Implementation verdict (2026-12-31)** at the bottom of
> this file: all findings F1–F10 are now implemented and verified, and both
> settlement paths are reachable in-season.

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

## Implementation verdict (2026-12-31)

**Pass — every finding in this audit is implemented and verified; no blocker remains.**

Re-derived against the current tree after the implementation pass:

- **F1** A one-season enrollment now ends at the current crop year's last day
  (`endsYearIndex: yearIndex`, `endsDay: 365`), and the Night auto-settlement
  fires on day 365 inside the 365-day horizon (3,150c posted, once-key honoured).
- **F2** The `sales.ecosystem` slice reaches `get_observation`: budget raised to
  10,000 characters and `ecosystem` is in `SALES_SLICE_FLOOR`. The slice
  publishes terms, evidence count, quote and next tool per record.
- **F3** `get_ecosystem_markets` and the observation slice now expose
  `evidenceLogged` and `requiredActions` computed through the same year-scoped
  `practiceEvidenceAction` gate the verifier uses.
- **F4** `catalogues.ecosystemPrograms` publishes `seasonContractYears: 1` and
  `seasonEnablingTool: 'enroll_ecosystem_market_season'`.
- **F5** An `invalid_evidence` rejection no longer latches the crop year; a
  corrected retry verifies the paid enrollment.
- **F6** Enrolled `cropId` is bound to the field's crop stand through
  `cropStandConflicts`.
- **F7** A permanence clawback lowers a dedicated `ecosystem_registry`
  counterparty standing; processor buyer standing is untouched. The cancel tool
  reports `ecosystemRegistryStandingBefore/After`.
- **F8** One settlement price: the verification-time `settlementQuoteCents` is
  used by the explicit tool and both Night passes; `advanceFinancialLifecycles`
  no longer requires catalog programmes to pay.
- **F9** The legacy `verifyEcosystemCredits` helper is deprecated and enforces
  state-backed evidence when a state is supplied.
- **F10** `lat.md/marketing-channels.md#Ecosystem markets` now states that the
  registry fee is a sunk cost, not netted from the NAV receivable.

**Forced NAV basis note:** report 28's shared liquidation-haircut authority
values verified `ecosystemCredits` at par (`1`) because they settle at the
programme price. The seed-1 probe confirms holding = forced = 3,150c; the
original "0.5 haircut" observation is superseded.

Fresh evidence: [probes/probe-ecosystem-credit-loop.seed1.v2.ts](probes/probe-ecosystem-credit-loop.seed1.v2.ts)
and its captured output
[probes/probe-ecosystem-credit-loop.seed1.v2.out](probes/probe-ecosystem-credit-loop.seed1.v2.out),
plus [tests/unit/engine/ecosystem-sales-readiness.test.ts](../../../tests/unit/engine/ecosystem-sales-readiness.test.ts).
The original audit evidence in `stage-*.md`, `findings-and-fixes.md` and the
seed-1 probe remains intact above.
