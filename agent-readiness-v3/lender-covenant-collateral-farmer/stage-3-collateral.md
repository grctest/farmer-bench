# Stage 3 — Collateral

**Question:** can the agent pledge and release liens, are guarded sales actually blocked, and does pledged collateral unlock borrowing-base draws?

## Intended behavior (design docs)

`lat.md/finance.md#Lender covenants and collateral` says `borrowingBaseCents` and `eligibleCollateralCents` bound draws while `recordCollateralPledge`, `recordLienRelease` and `lienSaleGuard` govern pledged assets. `lat.md/tool-catalog.md#Money and risk` lists the pledge/release tools in the finance domain. `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` pins the 70% advance rate (`ADVANCE_RATE_PCT`).

## What works now (seed 1)

- `pledge_collateral` and `release_lien` are exposed, phase `M/A/E`, and mutate real state: the former appends `collateral_pledge:<id>` to `programsState.applications` plus a `collateral_value:<id>` funds entry and a `COLLATERAL_PLEDGED` notice; the latter appends `lien_release:<id>` (only when a pledge exists) with a `LIEN_RELEASED` notice (`src/farmbench/tools/registry/finance-credit.ts:424-497`, `:501-557`; `src/farmbench/engine/lender.ts:363-374`, `:407-421`).
- The lien guard is wired into real sell tools: `sell_spot` calls `lienSaleGuard(applications, lotId || crop)` and returns `SALE_REQUIRES_LIEN_RELEASE` before any pricing (`src/farmbench/tools/registry/markets.ts:172-186`), with the same pattern at `:1108-1115` and `src/farmbench/tools/registry/market-channels.ts:219-226`.
- **Probe:** pledging `CORN-LOT-1` at 2,000,000c reported `advancePct:60`, `borrowingHeadroomCents:1,200,000`; an evening `sell_spot { lotId:'CORN-LOT-1' }` returned `SALE_REQUIRES_LIEN_RELEASE` ("lender is co-payee on pledged proceeds"); `release_lien` then let the sale proceed to normal validation ("no inventory lot for corn"). State passed `assertStateInvariants`.
- Pending pledges from `request_credit { collateralId }` are promoted to real pledges at disbursement by `settleDueCreditDisbursements` (`src/farmbench/engine/finance.ts:451-467`), so the credit-disbursement path also encumbers collateral correctly.

## What is broken or missing now

- **LC-5a (High): pledged collateral never unlocks credit.** The reported 1,200,000c headroom comes from `pledgedCollateralHeadroomCents(funds)` (`finance-credit.ts:489-491`; `src/farmbench/engine/credit.ts:624-632`) and is only echoed in the tool response. `borrowOperatingLine` caps draws solely on `state.finance.operatingLineCents` (`src/farmbench/engine/finance.ts:37-42`), and `get_lender_status.borrowingBaseCents` is a caller argument (stage 1). Probe: line was 5,000,000c before and after the pledge. The only live consequence of pledging is a liability — the sale guard blocks the agent's own grain until a release is recorded. A covenant keeper gains nothing and risks blocking sales.
- **LC-5b (High): two conflicting advance rates.** `lender.ts` pins `ADVANCE_RATE_PCT = 0.7` and computes the borrowing base at 70% (`src/farmbench/engine/lender.ts:25`, `:145-147`), while `credit.ts` pins `COLLATERAL_ADVANCE_PCT = 60` for the headroom actually reported to the agent (`src/farmbench/engine/credit.ts:608`, `:624-632`). The engine and the readout disagree by ~17%.
- **LC-5c (Medium): collateral values are caller-stated and unverified.** `pledge_collateral` stores whatever `collateralValueCents` the caller supplies (`finance-credit.ts:443-465`), with no check against the lot's recorded value in inventory or land state. The provider-facing schema for this tool does not even include `collateralValueCents` (stage 3 schema note below), so a conforming native caller cannot state a value at all; the stored value is then `undefined` and headroom silently becomes 0.
- **LC-2a (schema, High): `pledge_collateral` provider schema omits the value argument.** `exportToolSchemas()` builds the schema from `fallbackArgKeysFor`/`toolArgSchema` (`src/farmbench/tools/registry.ts:238-243`, `:370-390`, `:584-602`), and the generated key table for `pledge_collateral` contains `collateralId`/`collateral_id` but no `collateralValueCents` or `collateral_value_cents` (`src/farmbench/tools/input-schema-fallbacks.json`). Dispatch stays permissive (`src/farmbench/runner/tool-validation.ts:39-46`), which is why the probe could pass the value, but a native tool caller sees a closed schema without it.
- **LC-15c (Low): stale comment.** `lienSaleGuard`'s doc comment still says "Nothing pledges collateral in the current catalogue, so the guard is a no-op until a pledge writer exists" (`lender.ts:444-448`) even though `pledge_collateral` is that writer.

## Exact fixes

1. **LC-5a:** feed `pledgedCollateralValueCents(state.programsState?.funds)` into a state-derived borrowing base (`min(tierCap, base + headroom)`) and make `borrowOperatingLine` honour it (with a matching invariant/ledger posting), or remove `borrowingHeadroomCents` from the tool response and document pledges as consent records only. Add a probe that pledging then drawing above the old cap succeeds if real headroom is intended.
2. **LC-5b:** use one constant — import `ADVANCE_RATE_PCT` (as a percent) in `credit.ts` and delete `COLLATERAL_ADVANCE_PCT`, or make `lender.ts` import the credit constant.
3. **LC-5c:** derive the pledge value from the referenced inventory lot / parcel / machine record instead of trusting `collateralValueCents`; if caller overrides remain, report them in `ignoredArgs`.
4. **LC-2a:** add `collateralValueCents` and `collateral_value_cents` to the generated key table (or give `pledge_collateral` a hand-written `inputSchema`) so a native caller can state the value; regenerate `input-schema-fallbacks.json`.
5. **LC-15c:** update the `lienSaleGuard` comment and cite `pledge_collateral` in `lat.md/finance.md#Lender covenants and collateral`.
