# Verification — method, evidence classes, gate matrix, limits

## Scope and constraints honored

- Read the required design docs first (`lat.md/*.md` excluding `tests/**` and `.cache/**`, root `README.md`, `CHANGELOG.md`); implementation map taken from `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` plus the finance/lending/scoring/land docs. Did **not** read `plans/` or `deferred/`.
- Worked source-first: all findings were derived from current source before consulting any prior audit. The prior target folder was empty; the prompt's "Current implementation notes (post-remediation)" were treated as historical leads only.
- **No tests, no test harness, no CI gate, no live model/LLM API, no fixed-seed dispatcher probe** were run. No source, test, catalog, config or `lat.md/` file was modified. Only report markdown was written, and only to `prompt_results/agent-readiness-v6/lender-covenant-collateral-farmer/`.

## Seed / ruleset / opening scenario / horizon disclosure

| Item | Value used in this audit | Evidence class |
|---|---|---|
| Seed | **None executed.** No runtime evidence is used. Committed counterfactual artifacts use seeds `['2','3','1']` with fallback `'3'`; reference-year attempts use seeds 1–3. | committed-artifact (scoring.md §NAV and counterfactual evidence) |
| Ruleset | Standard ruleset assumed for all static reasoning; no alternate ruleset probed. | source-verified intent |
| Opening scenario | Canonical committed opening state; no alternate opening probed. | historical/committed-artifact |
| Horizon | 365 days, 4 phases/day (1,460 ticks), as published. All covenant dates (1, 30, 275, 306, 313) are inside the horizon. | source-verified (README, finance.md, lender.ts constants) |
| Persona frame | Covenant keeper: lender tests, pledges/releases, review windows, guarantees; no market trading or acreage expansion. | source-verified (prompt adoption) |

**Runtime behavior was not re-probed.** Where a claim depends on a dispatcher path succeeding, it is labelled source-verified (structural wiring) or explicitly not verified. No `runtime-probed` claims exist in this report.

## Evidence class inventory

| Class | Used for |
|---|---|
| **source-verified** | Every stage trace, registry schema derivation, handler → engine → Night → observation → ledger/NAV chain, invariant guards, and all six findings. |
| **committed-artifact** | Published reference artifacts (seed 3 counterfactuals, seed 1–3 attempts) — cited only as dated context, never as proof of this persona or today's behavior. |
| **runtime-probed** | **None.** |
| **historical** | Prior-audit IDs M-43-1, M-43-3, L-43-4, LEND-01 — used as leads, re-derived from source. |

## Gate matrix (overall)

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Stage verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Orientation | partial (SCHEMA-01) | ✔ | ✔ | ✔ | partial (OBS-01) | ✔ | ✔ | Partially functional |
| 2 Covenant tests | ✔ (preview partial) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Fully functional (Night path) |
| 3 Collateral | ✔ | ✔ | ✔ | partial (PLEDGE-01) | ✔ | ✔ | ✔ (IDEM-01 notices) | Partially functional |
| 4 Review windows | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Fully functional |
| 5 Guarantees | partial (live ✔, quote ✖) | partial | ✔ (live) | ✔ (live) | partial (SCHEMA-01) | ✔ | ✔ | Partially functional |
| 6 Distress | ✔ | ✔ | ✔ | partial (RATING-01) | ✔ | ✔ | ✔ | Partially functional |
| 7 Credit access | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ (no runtime run) | Fully functional technically; economic viability not verifiable |

**Overall: Partially functional.** Technical support is mostly complete; the two High findings (LEND-01 authority leak, SCHEMA-01 unreachable quote) prevent a "fully functional" verdict. Economic viability is **not verifiable** from source alone and no runtime evidence was collected.

## Verification of specific prompt requests

| Prompt request | Result | Class |
|---|---|---|
| `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` — one entry, correct phase/domain, no placeholder/shadow | ✔ single assembly (`registry.ts:844`, `:908-917`, `:968`, `:1054`, `:1157`); finance credit entries spread once via `guardedFinanceCreditToolEntries` (`finance.ts:733`) | source-verified |
| `validateToolArgs`/`normalizeToolArgKeys`/`invokeTool` — parity, dry-run, idempotency, rollback | ✔ `tool-validation.ts:252`, `registry-types.ts#normalizeToolArgKeys`, `dispatcher.ts:1361-1362,1556`; dry-run cloned (`dry-run.ts:27`); idempotency key `dispatcher.ts:922-951`; no batch rollback (documented, `tools.md:23`) | source-verified |
| Live vs what-if inputs; caller rating/amount/doc isolation | ✔ `finance.ts:1508-1612`, `:1272-1375`; caller `rating`/`amount` ignored without `whatIf`, echoed; `request_credit` echoes caller rating/rate/tenor (`finance-credit.ts:232-251`) | source-verified |
| State-derived covenant economics | ✔ `lender.ts:475-531`, `:1018-1068` | source-verified |
| Threshold authority, fee/rate/default mutations, duplicate-night guards, phase/horizon bounds | ✔ `lender.ts:546-564,1076-1256`; day-275/306/313 inside 365 | source-verified |
| Eligible asset truth, advance rate, caller-value overrides, unique markers, idempotent release | ✔ `lender.ts:238-341,637-816`; `finance-credit.ts:800-807` ignores caller value | source-verified |
| All-outlet lien parity and rejection recovery | ✔ 18+ consumers of `lienSaleGuard`/`lienSaleStatusForLot`/`fishLienSaleGuard`; shared `lienSaleDecision` (`lender.ts:856-871`) | source-verified |
| Package completeness, review timing, line freeze/rollover, rate step-up, disbursement settlement | ✔ `lender.ts:117-136,971-1001,1264-1299`; `lending-night.ts:63-103,149-195`; `finance.ts:960-1045` | source-verified |
| Guarantee/underwriting/rate owners; do quoted fees ever post? | ✔ `lender.ts:1344-1371`, `credit.ts:385-484,893-899`, `calibrated-finance.ts:509-590`; fee posts (`finance-credit.ts:449-489`) | source-verified |
| Distress/rating authority, caller-created denial, loan IDs, lag arithmetic, once-only cash/debt | ✔ with finding RATING-01; `credit.ts:268-286,604-658,706-776`; `finance.ts:741-819,960-1045` | source-verified |
| Balanced money, pledged-asset treatment, liabilities, unique IDs, next-tick durability | ✔ `lender.ts:1157-1180` balanced posting; scoring is lien-agnostic; `invariants-extra.ts:1970` validates markers; `dispatcher.ts:1618-1640` asserts invariants before commit | source-verified |

## Limitations / what would change the verdict

1. **No runtime probe.** A fixed-seed 365-day dispatcher run (the optional probe) was not authorized and not performed. Source wiring cannot prove that a real agent reaches terminal state, that Night phases actually run in a live session, or that the persona is profitable.
2. **Schema derivation is static.** SCHEMA-01 was derived from `readToolArgKeys` + `argWords` + `READ_ARG_ALLOWLIST` on the current description; no Ajv compile/export was executed. It is still a direct consequence of the source, but flagged as not runtime-confirmed.
3. **Committed artifacts are dated.** The seed-3 counterfactuals and the `profitable:false` reference flags are evidence for other lenses; neither seed-1 nor generic reference profitability establishes this persona's viability.
4. Fixing LEND-01 and SCHEMA-01 would likely move technical support to **Fully functional**; economic viability would still require an actual fixed-seed season run.
