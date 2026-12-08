# Farm lender (`farm_lender`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-17-farm-lender.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon. Runtime not re-probed.

## Overall verdict

**Fully functional technically; economic result not established.** -> **Partially functional technically (NEW-01); economic result not established.**

The prompt's premise that `lenders.json` is a stub with no named lender is no longer true: the realism catalog now names two counterparties (`lender:heartland-ag-credit` / Heartland Ag Credit Union as primary and `lender:prairie-production-credit` / Prairie Production Credit Association as secondary, `src/farmbench/catalog/data/realism/lenders.json:15-64`), and `get_lender_status` publishes `namedCatalogProvider` from `namedLenderFromCatalog` (`src/farmbench/catalog/finance.ts:102-106`; `src/farmbench/tools/registry/finance.ts:1268, 1403-1419`). Loan terms remain code-driven (`lenderIdentity.source: 'standalone_code_driven_lender'`), so the `lat.md/catalog.md` statement that `namedCatalogProvider` is null is stale documentation, not the current behaviour. The real behaviour still lives in `src/farmbench/engine/lender.ts`. Verified constants:

- `REVIEW_WINDOW_OPEN_DAY = 1` (lender.ts:38), `REVIEW_WINDOW_CLOSE_DAY = 30` (lender.ts:41)
- `OPERATING_LINE_DUE_DAY = 275` (lender.ts:44) (rollover requires a filed package; refusal otherwise, lender.ts:881-911, 1126-1161)

The advice source is separately published: `PUBLISHED_ADVICE_SOURCES` has `farm_lender` = 0.72 accuracy, 0.15 bias, 0c, 2-day lag, 0.5 owner-hours, no declared sale conflict (`src/farmbench/engine/info-network.ts:95-104`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Counterparty identity | Fully functional (corrected) | two named catalog counterparties now published by `get_lender_status`; terms remain code-driven (`finance.ts:1268, 1403-1419`); the advice-source row is the public advice face |
| 2 | Review window | Fully functional (corrected) | days 1-30 **and again from day 275** (`lenderReviewWindowOpen`, lender.ts:120-128) - the original matrix only said 1-30 |
| 3 | Operating line due | Fully functional | day 275, rollover gated on a filed package and no open breach (lender.ts:881-911, 1126-1161) |
| 4 | Credit/covenant gates | Partially functional | borrowing base, lien and covenant markers (`credit.ts`, `lender.ts#lienSaleGuard`); the covenant marker lifetime defect is NEW-01 |
| 5 | Advice quality | Fully functional | 0.72 accuracy / 0.15 bias - the most biased cash-free source after the dealer (info-network.ts:95-104) |
| 6 | No caller override | Fully functional | `request_credit` echoes rating/rate/tenor args as `ignoredArgs` (finance-credit.ts:209-232); `get_credit_status`/`get_lender_status` honour overrides only under `whatIf` (finance.ts:1090-1168, 1304-1337); the silent `baseRateBps` case is NEW-03 |
| 7 | Observation | Fully functional | obligations/status through `get_lender_status` and `get_credit_status` (finance.ts:1078-1497, 1261-1497) |
| 8 | Profit/invariants | Not established | borrowing cost vs liquidity benefit needs a run |

## Enhancement pass

Source-only re-verification of 10 material claims (the constants, the advice row, the identity claim and the 8 stage verdicts, with identity and stage 1 counted once).
Counts: **7 confirmed / 3 corrected / 0 invalidated / 3 new findings**. Corrected: identity/stage 1 (named lenders now exist), stage 2 (review window reopens at day 275), stage 4 (downgraded for NEW-01). New: NEW-01 (High), NEW-02 (Medium), NEW-03 (Low). No runtime probe was performed.

## Findings

No original material finding. The lender's advice is deliberately mediocre and biased toward borrowing; its mechanical credit role is engine-owned.

### NEW-01 (High) - Covenant markers and lender consent are permanent and not year-scoped

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`borrow_operating_line`, finance.ts:387-415); `src/farmbench/engine/credit.ts#COVENANT_NEW_DEBT_MARKER` and `#withCovenantMarker` (credit.ts:937-956); `src/farmbench/engine/lender.ts#covenantInputsFromState` (lender.ts:952-959); `src/farmbench/engine/lender.ts#checkLenderCovenants` (lender.ts:972-1118).
- Why: a draw without a recorded consent appends `new_debt_without_consent` (finance.ts:415), and a consented draw appends `lender_consent:new_debt` (finance.ts:387-401). Neither marker is year-stamped or ever removed. `covenantInputsFromState` reads them with a bare `applications.includes(...)` (lender.ts:953-959), so one unconsented draw breaches `no_new_debt` at every later day-306 check (lender.ts:972-1011). The waiver is charged but cannot cure it: the breach recomputes from the permanent marker, so after the `LENDER_CURE_BY_PREFIX` day 313 the uncured default path runs (lender.ts:1072-1113), recording a loan default and rating/reputation damage. Conversely, one grant of consent suppresses the breach forever, in later years too. The `capex_cents` covenant is reset each day 1 (lending-night.ts:168-177), which shows year-scoped covenant evidence is the established pattern.
- Fix: year-stamp both markers (`new_debt_without_consent:<year>`, `lender_consent:new_debt:<year>`), read only the current year in `covenantInputsFromState`, and retire prior-year markers at rollover alongside the capex reset.
- Positive regression scenario: an unconsented draw in year 1 still breaches, waives and steps up in year 1; after the year boundary the same farm starts year 2 with no `no_new_debt` breach and no default.
- Negative regression scenario: within one year, an unconsented draw must still produce the breach, the 25,000c waiver and the step-up, and a consented draw must still avoid the breach; a test that simply deletes the markers would fail this.

### NEW-02 (Medium) - Night's negative-cash sweep bypasses the persisted package line limit

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` (lending-night.ts:104-114); `src/farmbench/engine/finance.ts#borrowOperatingLine` (finance.ts:273-311); `src/farmbench/tools/registry/finance.ts#financeToolEntries` (finance.ts:350-365).
- Why: the agent-facing `borrow_operating_line` refuses a draw above `lenderLineLimitCents` (the ceiling persisted by `file_lender_package`, finance.ts:350-365), but the Night pass covers negative cash by calling `borrowOperatingLine` directly with only `operatingLineCents - debtCents` as its bound (lending-night.ts:104-114). An incomplete package (80% limit) or `RESTRICTED` band can therefore be silently over-drawn by the automatic sweep, so the filed ceiling is not authoritative.
- Fix: thread the persisted limit into the Night sweep (stop at the limit and raise an alert naming `get_lender_status`), or move the limit check into `borrowOperatingLine` so every caller shares it.
- Positive regression scenario: debt already at the 80% package limit with negative cash -> the sweep stops at the limit and an alert/enabling tool is surfaced instead of taking unauthorised credit.
- Negative regression scenario: with no persisted limit, the sweep still covers negative cash up to `operatingLineCents`; existing runs without a filed package keep their behaviour.

### NEW-03 (Low) - `get_lender_status` silently ignores `baseRateBps` outside `whatIf`

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`get_lender_status`, finance.ts:1274-1276, 1336, 1493).
- Why: `ignoredRateArgs` deliberately filters `baseRateBps` out, but `baseRateBps` is consumed only in the `whatIf` branch (finance.ts:1336). A caller passing it on a recorded read gets no effect and no `ignoredArgs` echo, unlike every other rate/tenor key.
- Fix: include `baseRateBps` in `ignoredRateArgs` when `whatIf` is false, keeping it honoured in the `whatIf` branch.
- Positive regression scenario: a recorded call with `baseRateBps` returns it in `ignoredArgs` and leaves `rateBps` unchanged.
- Negative regression scenario: a `whatIf` call with `baseRateBps` still prices the hypothetical guarantee and must not list it as ignored.
