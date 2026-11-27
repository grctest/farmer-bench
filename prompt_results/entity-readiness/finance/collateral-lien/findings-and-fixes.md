# Findings and fixes — collateral and lien

## F-08 — Low — live call-site count is 16, not 17

The header of `plan-prompt/finance-07-collateral-lien.md` states 16 call sites; stage 3 states 17. Source enumeration of `lienSaleGuard(...)` invocations (excluding imports/comments) yields exactly **16**: `market-system.ts:1074`, `perennial-blocks.ts:536`, `crop-animal-expansion.ts:556`, `leases.ts:583`, `logistics.ts:1285`, `machinery-auction.ts:164,388`, `machinery.ts:1493`, `manure.ts:51`, `market-channels.ts:338`, `markets-specialty.ts:880`, `markets-tool-sell-spot.ts:153`, `markets.ts:130,539,700`, `structures.ts:173`. All return `SALE_REQUIRES_LIEN_RELEASE` via `lender.ts#pledgedSaleAllowed:668`.
**Fix:** correct the stage-3 count to 16 in the prompt (do not modify the prompt during an audit), or, if a genuinely unguarded sale outlet exists, add `lienSaleGuard` there and update both counts.
**Positive:** a grep count test asserts 16 guards and 16 corresponding `SALE_REQUIRES_LIEN_RELEASE` branches. **Negative:** a new sale tool without a guard fails a registry-containment check.

## F-15 — Low — cited tool aliases absent

Prompt cites `record_collateral_pledge`/`record_lien_release` tool names; `grep -rnw` finds 0 hits. The real tools are `pledge_collateral` (`finance-credit.ts:640`) and `release_lien` (`finance-credit.ts:730`), backed by engine helpers `recordCollateralPledge`/`recordLienRelease` (`lender.ts:490,602`).
**Fix:** correct the citations; if aliases are wanted, add alias entries to `TOOL_ARG_ALIASES` (aliases are for argument keys, not tool names) or register alias tools that forward to the same handlers.
**Positive:** each cited tool name resolves to exactly one registry entry. **Negative:** no duplicate tool name is introduced.

## F-16 — Medium — no per-asset pledge/lien status readout

`src/farmbench/tools/registry/finance.ts#get_lender_status:1040-1080` returns borrowing base, covenants, line limit, term loans and defaultedLoanId, but never enumerates which collateral ids are pledged or released. Pledge/release markers live in `programsState.applications` and are only reachable via the generic `get_programs` tool.
**Fix:** add `pledgedCollateral: [{ collateralId, valueCents, lienRelease, payoff }]` to `get_lender_status` result, derived from `isCollateralPledged`/`hasLienRelease`/`hasLienPayoff`/`resolveCollateralValueCents` in `src/farmbench/engine/lender.ts`.
**Positive:** an agent can see which asset is encumbered and what unblocks it from one status call. **Negative:** an unpledged asset never appears as pledged.

## F-01 — High — `loanId` absent from exported schema

`input-schema-fallbacks.ts` has 0 hits for `loanId`; `pledge_collateral` reads it (`finance-credit.ts:657-658`) only to echo it in a notice. Low impact for this entity but part of the same cross-cutting Exposure gap.
**Fix:** add `loanId` to `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`.
**Positive:** exported schema includes `loanId`; the notice carries it. **Negative:** caller-supplied collateral value remains ignored.

## F-09 — Medium — covenant/line days omitted from observation

`src/farmbench/engine/observe-alerts.ts#namedDeadlines:378` does not publish `OPERATING_LINE_DUE_DAY = 275` or `COVENANT_CHECK_DAY = 306`. Fix: add `line_due`/`covenant_check` deadline pushes with `enablingTool: 'get_lender_status'`.
**Positive:** a day-300 observation names the day-306 check. **Negative:** no phantom deadline when no loan activity exists.

## F-13 — Medium — standing not wired to lender terms

`src/farmbench/engine/lender.ts` imports no reputation symbol; `lenderStandingBand` derives from open breaches/package/rating, not `COUNTERPARTY` score. Recorded cross-cutting; see F-02/F-13 in the term-loan pack for the proposed fix.

## Non-findings (verified)

- `lienSaleGuard` is state-derived from `collateral_pledge:`/`lien_release:` markers and all 16 live call sites return the canonical code.
- `release_lien` requires `pay_off_lien`; `pledge_collateral` ignores caller value.
- No duplicate registrations for collateral tools.
- `GUARANTEE_FEE_BPS = 150`, `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY = 306` exist with live callers.
