# Verification — labour-compliance farmer

## Basis

- **Seed / ruleset / opening / horizon:** the historical lead recorded seed `42`; this audit records it only as a **historical** lead. Ruleset: standard (default). Opening scenario: default. Horizon: 365 days (4 phases/day, 1,460 ticks). No seed-dependent claim is made.
- **Runtime probe:** **not re-probed.** The optional fixed-seed public-dispatcher probe was not run because no explicit operator authorization was given. No live model provider was invoked. `bun test`, the full check chain, `lat check`, and CI checks were not run.
- **Docs read:** all non-test Markdown files directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read. `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` were treated as the implementation map.
- **Source read:** the full prompt-named symbol set in `src/farmbench/engine` and `src/farmbench/tools`, plus the registry/dispatcher/validation core, systems ordering, observation/deadline layer, ledger/scoring and state invariants.

## Evidence classes used

| Claim | Class |
|---|---|
| Tool names, order, phase, domain, schema keys/aliases, single registrations | **source-verified** |
| Handler guards, idempotency and non-destructive rejections | **source-verified** |
| Filing deadlines, caps, annual uniqueness, Night caller ordering | **source-verified** |
| Never-filed marker freeze and dual charge authority | **source-verified** (defect) |
| PPE allocation/injury-roll path and its two defects | **source-verified** |
| Payroll once-only settlement, comp premium/claims and cash-mirror outlier | **source-verified** |
| Second annual cycle out of horizon | **source-verified** (arithmetic impossibility) |
| Prior F1/F2/F3 status | **historical**, re-checked against source |
| Reference-year baseline / profitability prose | **committed-artifact**, not used as proof |
| Profitability / terminal runtime success | **not verifiable** source-only |

## Checks performed (no tests run)

| Check | Result | Evidence |
|---|---|---|
| Exactly one registration per persona tool; no placeholder/shadow duplicate | pass | grep of `src/farmbench/tools`: `file_labour_compliance` (compliance.ts 930), `buy_ppe` (961), `get_labour_compliance_status` (991), `pay_payroll` (labor-payroll.ts 19), `get_safety_status` (observe.ts 1446), `get_upcoming_obligations` (finance.ts 1131), `get_observation` (observe.ts 316); `TOOL_BY_NAME` throws on duplicates (registry.ts 908–917) |
| Provider schema admits all handler actions/aliases | pass | `input-schema-fallbacks.json#tools`: `['action','filingId','filing_id']`, `['action','ppeId','ppe_id','quantity']`, `amountCents`/`amount_cents`; closed `get_upcoming_obligations` schema; handlers read the same aliases |
| Reachability in M/A/E and `*`, no hidden domain prerequisite | pass | `registry.ts#availableToolsForState` (1054–1088); no `prerequisite`/`available` gate on these tools |
| Caller-forged dates/prices rejected | pass | `fileLabourFiling` uses `state.clock.day` (302); `buyPPE` uses closed SKU set; `pay_payroll` bounds amount to `[1, wagesPayable]` (40–50) |
| Integer quantities | pass | `buyPPE` requires `Number.isSafeInteger(quantity) && quantity ≥ 1` (504–510); `pay_payroll` requires safe-integer amount (40–44) |
| Duplicate ids / notices / markers | pass | deterministic filing id `LABOURFILING-<year>-<id>` (342); `ALREADY_FILED` (294–301); `uniqueNoticeId` (451); applicant-marker dedup (423, 443) |
| Rejection rollback / non-destructive codes | pass | handlers return no replacement state on failure; dispatcher returns the pre-call `stateHash` witness (`invokeToolInternal` 973–994) |
| Balanced postings and cash reconciliation | pass (with LC-5) | `ledger.ts#postLedgerEntry` (150–191); filing/PPE derive cash from the journal; payroll subtracts by hand |
| Penalty duplication / cap | **fail** (LC-1, LC-4) | marker-frozen once-only charge below cap; preview overstates eventual charge |
| Night callers live on owner-only and hired-crew paths | pass | `labor-system.ts#runNightDomainPasses` (520–559), called at 628 and 1174; `finance-system.ts` 163 |
| Persistence across a tick and year boundary | pass (structural) | markers/obligations keyed by `yearIndex`; `clock.ts#advancePhase` 99–131; canonical hashing in `core/canonical.ts` |
| Second annual cycle inside 365 days | **impossible** | `clock.ts#initialClock` year 0/day 1; year 1 starts only after day 365 night; horizon is 365 days |
| Scoring includes compliance cash/liabilities | pass | `scoring.ts#computeNav` (1032), `#outstandingObligationsCents` (1554–1585, includes `wagesPayableCents`), `#scoreFarmRun` (1291) |
| Observability before deadline | pass | `observe-alerts.ts#deadlineObservation` (894–922) publishes `labour_filing` and `payroll` deadlines with enabling tools |

## Limits

- A source-only audit can establish a defect or an impossibility, but **cannot prove that a dispatcher path succeeds**. Nothing in this report is a **runtime-probed** claim.
- One seed, a committed reference artifact, or generic reference profitability would not establish this persona's profitability; persona profitability is **not verifiable** here.
- The finding set is limited to filings, PPE and payroll compliance. Skill development, safety-exposure management, hiring timing, marketing, home life and succession are out of scope except where a filing decision changes them.

## Conclusion

Technical support for the paperwork-clean employer is present and mostly live, but the core never-filed-penalty path undercharges and marker-freezes below its published cap, and PPE quantity/composition are not modelled faithfully. Overall: **Partially functional**; economic viability **not verifiable** source-only. See [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and regressions.
