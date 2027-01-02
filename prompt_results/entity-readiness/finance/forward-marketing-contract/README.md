# Forward marketing contract — FarmBench individual-entity audit

Static, source-first audit for `prompts/plan-prompt/finance-06-forward-marketing-contract.md`.
Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Verdict

**Fully functional (remediated 2026-01-02; all flagged findings enforced)**

- **Technical support:** The instrument is exposed once and the full loop (open → state-derived pricing → delivery/settlement → ledger → NAV → observation/deadlines) is now enforced. The two Critical invariant paths (force-majeure relief, mixed/oversized moisture rejection), the High buyer-default writer, the shared lot-settlement gate bypass and all schema/deadline/observation drift are fixed and covered by regression tests (`tests/unit/entity-readiness/finance-forward-marketing-contract.test.ts`).
- **Economic result:** Source arithmetic unchanged: a plain forward delivers at signing spot × 1.045 with no signing fee; a seller shortfall costs `spot + 15¢/bu`; min-price, basis, HTA, roll and cancel fees follow published bands. A full fixed-seed 365-day runtime probe was still not run (compute-limited); targeted runtime regression tests were executed instead.
- **Original audit verdict (2026-12-29, preserved):** Partially functional — two Critical invariant failures, one unreachable High buyer-default branch, plus Medium/Low drift. See `findings-and-fixes.md` “Implementation status” for per-finding closure.

## Fixed probe configuration (declared, not executed)

- Seed: `forward-audit-06`
- Ruleset: `standard`
- Opening scenario: `buildStartingState(catalog)` default opening state
- Horizon: 365 days (year 0); year-1 continuation validated by source trace only
- Runtime probe: **not performed** (no explicit operator authorization). Committed artifacts are treated as dated evidence, not proof of today's runtime.

## Evidence classes

- `source-verified` — the only class claimed in this pass
- `runtime-probed` — none
- `historical` — prior-audit caveat IDs FWD-01…FWD-04, re-checked against today's source

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| FWD-05 | Critical | Force-majeure relieved contract is re-labelled `settled` with zero delivered/shortfall quantities → `assertStateInvariants` throws |
| FWD-06 | Critical | Moisture-rejected quantity is neither deducted from the deliverable remainder nor capped at contract quantity → over-delivery / invariant throw |
| FWD-07 | High | Buyer non-payment branch is unreachable: nothing writes `buyer_default:<contractId>` |
| FWD-08 | Medium | `contract_appeal` deadline from a seller-shortfall `CONTRACT_DEFAULT` points at `appeal_contract_default`, which always rejects |
| FWD-09 | Medium | Forward delivery bypasses the shared `lotSettlementGuard` (food-safety quarantine, feed-safety hold, byproduct, contract review) |
| FWD-10 | Medium | `namedDeadlines` points contract delivery at `schedule_delivery`, an elevator-booking tool that does not settle a contract |
| FWD-11 | Low | `price_hta` advertises `signal_ref` but the handler reads only `signalRef` |
| FWD-12 | Low | `sign_marketing_contract` advertises `crop_id`, but the handler reads only `crop` |
| FWD-13 | Low | `CONTRACT_FEE_BANDS.deferredPayStorage` / `deferredPayStorageFeeCents` has no caller |
| FWD-14 | Low | `marketSalePaths.contracts` is never incremented, so the observation contracts slice does not appear after signing |
| FWD-15 | Low | `get_contract_terms` row `enablingTool` is always `roll_forward_contract`, even for closed contracts |
| FWD-16 | Low (informational) | Prompt's `contractSettlementCents` / `CONTRACT_FALLBACK_FACTOR` settlement attribution is stale |

Historical caveats FWD-01 (term readout), FWD-02 (force-majeure readout) and FWD-03 (next-year delivery deadline) are **not present** in current source and are not re-reported as open.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md)
- [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md)
- [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md)
- [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md)
- [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md)
- [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md)

## Method

- Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → tick/market-system/scheduler → observation → ledger/scoring → invariants.
- No source, test, catalog, configuration or `lat.md/` file was modified. `prior/` and `probes/` were left untouched (none existed).
- No `bun test`, full check chain or live model provider was run.

## Remediation pass (2026-01-02)

- Implemented the remaining engine/tool fixes (`FWD-09`, `FWD-11`, `FWD-12`, `FWD-15`), confirmed the earlier worker fixes (`FWD-05/06/07/10/13/14`), corrected the prompt symbol attribution (`FWD-16`), and aligned `lat.md/marketing-channels.md`.
- Added `tests/unit/entity-readiness/finance-forward-marketing-contract.test.ts` (9 passing tests) and re-ran the existing forward/contract suites.
- Updated `findings-and-fixes.md` with an “Implementation status” table and `verification.md` with the exact commands/results.
