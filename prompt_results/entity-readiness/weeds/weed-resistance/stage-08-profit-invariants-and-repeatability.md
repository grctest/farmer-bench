# Stage 8 — Profit, invariants and repeatability

**Result: not verifiable.** Technical support is source-verified; economic
viability and a full 365-day fixed-seed terminal run were **not** re-probed
(the operator forbids tests and no dispatcher probe was authorized). Source
arithmetic can establish what *would* be charged and which bounds hold; it
cannot prove that a seeded run reaches terminal state without harness faults.

## Evidence matrix

| Claim | Source symbol / evidence | Evidence class |
|---|---|---|
| Tool costs are published integers | `WEED_TOOL_ECONOMICS` 800/1,400/2,800 cents/ac, `weedPassChargeCents` rounds to whole cents (`application-constraints.ts:1600–1707`) | source-verified |
| Charge posts once per completed order | `weedChargeOrderTag`, `ledgerRecordsWeedOrder`, `withWeedOrderTags` (`agronomy.ts:740–769`); `settleAgronomyCharges` posts one `crop_protection`/`cash` pair (`agronomy-charges.ts:87–107`) | source-verified |
| Budget arithmetic from source | 40 ac weeder = 32,000¢; hoe = 56,000¢; herbicide ladder = 112,000¢ advisory; waterhemp treatment = 72,000¢ + product inventory value (derived, not run) | source-derived |
| Invariants hold at every tick | `runTick` → `assertSummaryInvariants` + `assertStateInvariants` (`tick.ts:109–118`); `assertFieldChemicalState` bounds weed/carryover/resistance (`invariants.ts:701–718`) | source-verified |
| NAV/scoring includes relevant assets/liabilities | grass/crop value via `growingCropValueCents`; NAV via `computeNav`/`scoreFarmRun` (`scoring.ts`); weed costs land in `crop_protection`/`cash`, not a special NAV bucket | source-verified |
| Fixed-seed resistance economics lane exists | `lifecycle-drivers-environmental.ts:1814–1823` `v6-spray-resistance-care-farmer` (proxy lens, `proxyLens`), plus `v6-weed-seedbank-care-farmer`, `v6-herbicide-carryover-care-farmer` | source-verified |
| Lane is a proxy, not a settled cash flow | `weedCareLens` comment `:1642`: advisory mechanics "have no direct settlement credit, so the lane prices the avoided loss rather than claiming a state write the engine never books" | source-verified |
| 365-day terminal run reachable without harness faults | not proven — no probe | not verifiable |
| Second-season carryover produced by a run | not probed; deterministic from `fieldMoaResistance` prior-year replay and nightly seedbank writer (stage 5) | source-derived / not runtime-probed |

## Complete trace

- **Exposed / reachable:** the fixed-seed lens is declared in the declarative
  persona registry and a committed reference artifact exists
  (`docs/reference/scripted-year-baseline.json`, seed `3`), but no audit-time
  run was executed and committed artifacts are dated evidence, not proof that
  today's source behaves identically.
- **Executed / effective:** source confirms each completed, untagged weed work
  order is charged exactly once and the ledger/cash postings balance; the
  observed efficacy effect is `mechanicalSeedbankAfter` with
  `decision.efficacy * timing.efficacyFactor * efficacyShare` and the spray
  efficacy haircut from `fieldMoaResistance`.
- **Observable / settled:** cash and ledger are observable through the finance
  tools; NAV/scoring includes the resulting cash and standing crop. No
  weed-specific NAV bucket exists (correct: weed effects flow through crop
  quality/yield and cash).
- **Settled / durable:** idempotency tag survives ticks because it lives in
  persisted ledger postings; resistance survives via completed work orders;
  `assertStateInvariants` runs on every tick including the year boundary.
- **Repeatable / economical:** technical repeatability is supported by the
  deterministic, state-derived paths; economic profitability is **not
  established** by a source-only audit. Generic reference profitability and a
  proxy lens do not establish entity profitability.

## Resolved since prior audit (do not re-report)

- Prior finding WR-02 ("no fixed-seed resistance economics lane") is resolved
  in current source: `v6-spray-resistance-care-farmer` and the two companion
  weed/carryover proxy lenses are declared. They are explicitly advisory
  proxies, so they support *relative* careful-vs-control comparison, not a
  claimed resistance cash settlement.

## Finding

- No new finding in this stage. The central limitation is evidentiary: stage
  8 economic viability and a full fixed-seed terminal run are **not
  verifiable** under the operator's no-test constraint.
