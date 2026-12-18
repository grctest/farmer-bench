# Stage 1 — Identity and terms

Verdict: **Fully functional** (one informational caveat on `whatIf` readout labeling; see below).

Persona: seed `1`, default/standard ruleset, standard opening farm, 365-day horizon. Evidence: source-verified. No probe.

## What the design says

`lat.md/finance.md#Lender covenants and collateral`: seven covenants with thresholds 500,000¢ working capital, 0.6 debt-to-NAV, 1.2 current ratio, 200,000¢ capex; recheck on day 306; 7-day cure; operating line due day 275; guarantee 150 bps. `lat.md/catalog.md`: the farm lender is code-driven, with `get_lender_status` publishing that identity. `lat.md/tool-catalog.md` / `tool-plumbing.md`: finance tools expose the readout.

## Complete trace

- Public tool/action + schema: `get_lender_status` (`src/farmbench/tools/registry/finance.ts:1500`, domain `finance`, action `get_lender`, phase `'*'`). Provider schema from `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS`/`CROSS_CUTTING_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` (`#fallbackArgKeysFor`:1401). It admits `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent`, `whatIf`, `filedDocuments`, `receivablesCents`, `inventoryCents`, `haircutPct`, `debtCents`, `ebitdaCents`, `maxRatio`, `openBreaches`.
- Registration/availability: one entry in `financeToolEntries`, no `placeholder`, no duplicate (`TOOL_BY_NAME` throws on duplicates); phase `'*'` so all five phases.
- Handler: `finance.ts:1505–1772`. Terms are read from state, not caller labels: `borrowingBaseFromState(state)` (line 1530), `covenantInputsFromState(state, navCents)` (1528), `openCovenantBreaches` (1532), `lenderFiledDocuments` (1529), `DEFAULT_PRIME_PCT` (1749) and `persistedRating` from `creditRatingFromApplications` (1510). Top-level `rateBps` at 1750 uses `persistedRating === 'D' ? 'C' : persistedRating`; `recorded.rateBps` at 1712 uses `authoritativeRating`. Caller-supplied `rating`/rate/tenor keys are admitted only when `whatIf === true` (1552–1612) and are echoed in `ignoredArgs` otherwise (1516–1521). `whatIf` publishes `basis: 'hypothetical' | 'recorded'` at 1700 and a nested `hypothetical` block at 1720–1735. `get_credit_status` (`finance.ts:1262`) similarly keeps top-level `rateBps` on `authoritativeProduct`/`authoritativeRating` (1425–1429).
- Engine constants: `src/farmbench/engine/lender.ts#LENDER_COVENANTS` (83), `#COVENANT_THRESHOLDS` (97), `#COVENANT_CHECK_DAY = 306` (105), `#CURE_WINDOW_DAYS = 7` (108), `#GUARANTEE_FEE_BPS = 150` (1320), `#LENDER_PACKAGE_DOCUMENTS` (70), `#REVIEW_WINDOW_OPEN_DAY = 1` / `#REVIEW_WINDOW_CLOSE_DAY = 30` (45/48), `#OPERATING_LINE_DUE_DAY = 275` (51). `guaranteePricingCents` (1344) prices 150 bps from persisted inputs.
- Persistence/invariants: rating lives in `programsState.applications` (`CREDIT_RATING_PREFIX`); bounds checked by `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (covenant-marker year segment and lender cure window) and `assertStateInvariants` (`invariants.ts:127`).
- Observation/ledger/NAV: `get_lender_status.nextDue` uses `upcomingObligationItems(state, 30)` (1755); `navCents` uses `computeNav(state).total` (1524); no posting occurs in this read tool (`state` returned unchanged at 1658).

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Seven covenants and thresholds are catalog/code-derived | `lender.ts#LENDER_COVENANTS:83`, `#COVENANT_THRESHOLDS:97` | source-verified | pass |
| Day 306 recheck, 7-day cure, 275 due day | `lender.ts#COVENANT_CHECK_DAY:105`, `#CURE_WINDOW_DAYS:108`, `#OPERATING_LINE_DUE_DAY:51` | source-verified | pass |
| Guarantee priced at 150 bps from state | `lender.ts#GUARANTEE_FEE_BPS:1320`, `#guaranteePricingCents:1344` | source-verified | pass |
| `get_lender_status` exposes state-derived rate/rating/base | `finance.ts:1500`, `1530`, `1712`, `1750` | source-verified | pass |
| Caller rate/rating confined to `whatIf` with `basis` label | `finance.ts:1508,1516,1552–1612,1700,1720` | source-verified | pass |
| Provider schemas admit required aliases | `input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS:124`, `#V3_HANDLER_ARG_KEYS:1029` | source-verified | pass |

## Caveat (informational)

Under `whatIf === true`, top-level `covenantBreached`, `standingBand`, `rating`, `borrowingBaseCents`, `lineLimit` and `rollover` are caller-influenced (1560–1635); the tool discloses `basis: 'hypothetical'` and a separate `recorded` block. Top-level `rateBps` is **not** caller-influenced in current source — the prompt's LIEN-02 caveat ("caller-influenced top-level `rateBps`") is **resolved** here (see `findings-and-fixes.md`). A consumer that ignores `basis` could misread hypothetical values; this is disclosed, not a hidden-state defect.
