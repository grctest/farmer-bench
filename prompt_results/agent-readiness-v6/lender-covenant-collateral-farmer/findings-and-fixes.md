# Findings and fixes — lender-covenant and collateral farmer

Ranking: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

All findings are **source-verified** from current source. No test or dispatcher probe was run; "runtime behavior not re-probed" applies throughout.

---

## LEND-01 — High — Global, unscoped `lender_consent:new_debt` permanently bypasses the no-new-debt covenant

**Location:** `src/farmbench/tools/registry/finance.ts:435` (`borrow_operating_line` handler), with the write/consent decision at `:449-467`; authority consumed by `src/farmbench/engine/lender.ts:1054-1058` and `:1145-1156`.

**Evidence:** `const consentKey = 'lender_consent:new_debt';` is a bare, unscoped key in `programsState.applications`. `consentGranted = consentRequested && publishedConditionsMet` checks *this year's* package completeness, open breaches, rating ≠ D and no collateral-sale marker. Once granted in any year, `consented = nextApplications.includes(consentKey)` is true for **every later draw**, including draws with `consent` omitted/false and with none of those conditions met. A consented draw returns `borrowed` without `withCovenantMarker(borrowed, COVENANT_NEW_DEBT_MARKER)`; an unconsented draw writes the marker and pays the waiver fee at day 306. The economic effect is a permanent, one-time-purchased exemption from a 25,000c-per-breach waiver fee and the 1-point rate step-up — materially misleading (the tool describes per-year conditions) and economically exploitable.

**Scope note:** the prior-audit wording ("permanent `new_debt_without_consent` marker that keeps breaching later years") is **not reproduced**: the marker itself is year-scoped (`covenant-markers.ts:35-46,68-81`), read year-scoped (`lender.ts:1054`), and cleared on cure or charge (`lender.ts:1110-1114`, `:1149-1156`). The durable defect is the **consent** marker, not the breach marker.

**Exact fix:** in `src/farmbench/tools/registry/finance.ts#borrow_operating_line`, replace the bare key with a crop-year-scoped one and re-evaluate conditions on every draw:
```ts
import { covenantMarkerKey } from '../../engine/covenant-markers.ts';
const consentMarker = 'lender_consent:new_debt';
const consentKey = covenantMarkerKey(consentMarker, state.clock.yearIndex);
const consented = consentRequested && publishedConditionsMet; // re-evaluate; never trust a prior marker
const nextApplications = consented
  ? [...applications, consentKey] // dedupe before pushing
  : applications;
return {
  state: consented
    ? { ...borrowed, programsState: { applications: nextApplications, funds: borrowed.programsState?.funds ?? {} } }
    : withCovenantMarker(borrowed, COVENANT_NEW_DEBT_MARKER),
  ...
};
```
Optionally expose `consentGranted`/`consentYear` in `data` so the agent can see that consent is per-year. `assertProgramsState` (`invariants-extra.ts:1960-2007`) already validates `new_debt_without_consent:<year>`; add `lender_consent:new_debt:` to `COVENANT_MARKER_PREFIXES` so the new scoped key is validated too.

**Positive regression:** in year 0, file a complete package, call `borrow_operating_line` with `consent:true` → `consentGranted:true`, no `new_debt_without_consent:0`; in year 1, clear the package/covenant conditions and draw with `consent:false` (or `consent:true` but conditions unmet) → `new_debt_without_consent:1` is written and day 306 charges the waiver fee.

**Negative regression:** a year-0 consented draw must not suppress a year-1 breach; `get_lender_status` in year 1 must show `no_new_debt` breached at day 306 and a `lender_spread_step_up_pts` of 1; a bare `lender_consent:new_debt` key left in legacy state must fail `assertProgramsState` or be ignored by the draw handler.

---

## SCHEMA-01 — High — `get_lender_status` generated schema drops every what-if/guarantee argument, so the stage-5 quote is unreachable

**Location:** `src/farmbench/tools/registry/finance.ts:1500-1512` (no `inputSchema` declared) → `src/farmbench/tools/registry.ts:346 readToolArgKeys`, `:435 fallbackInputSchema`, `:882` (`validationInputSchema: aliasExpandedSchema(inputSchema)`).

**Evidence:** `get_lender_status` is a read tool (`isReadTool`, `registry.ts:330` matches `get_`). Its generated schema is narrowed to `READ_ARG_ALLOWLIST` (`registry.ts:304-328`) plus keys whose words appear in the description "Return borrowing base and covenant status." (`finance.ts:1504`). The handler reads `whatIf`, `guaranteePct`, `guaranteedAmountCents`, `baseRateBps`, `debtCents`, `ebitdaCents`, `maxRatio`, `filedDocuments`, `day`, `openBreaches`, `tierCapCents`, `rating`, `receivablesCents`, `inventoryCents`, `haircutPct` (`finance.ts:1508-1612`) — none are in the allowlist or described, so they are absent from both the provider schema and the read tool's closed `validationInputSchema`. `validateToolArgs` (`tool-validation.ts:290-316`) therefore rejects `whatIf=true, guaranteePct=0.9` with `VALIDATION_ERROR` before the handler runs. By contrast `get_credit_status` declares a hand-written schema via `schemaWithExtraArgs` (`finance.ts:1268`) and can express its what-if keys. This is an advertised-capability/dead-path defect: the prompt's required `get_lender_status whatIf=true guaranteePct=...` comparison cannot be issued.

**Exact fix:** give `get_lender_status` a hand-written schema in `src/farmbench/tools/registry/finance.ts` mirroring `get_credit_status`:
```ts
inputSchema: schemaWithExtraArgs('get_lender_status', 'finance', {}),
```
`schemaWithExtraArgs` (`registry/schema-extras.ts:17`) already includes all fallback keys (which contain `whatIf`, `guaranteePct`, `guaranteedAmountCents`, `baseRateBps`, `filedDocuments`, etc. via `input-schema-fallbacks.ts:1076-1084`). Add a short description naming `whatIf`/`guaranteePct` so a text-only agent knows they exist, and keep dispatch validation on the declared schema (hand-written entries set `validationInputSchema` to `inputSchema`, `registry.ts:868-874`).

**Positive regression:** provider schema for `get_lender_status` includes `whatIf`, `guaranteePct`, `guaranteedAmountCents`, `baseRateBps`; `validateToolArgs` accepts `{whatIf:true, guaranteePct:0.9, guaranteedAmountCents:10000000, baseRateBps:1200}` and the result carries `basis:'hypothetical'` plus a `guarantee` object with `feeCents > 0` and reduced `effectiveRateBps`, while `stateHash` is unchanged.

**Negative regression:** a non-what-if call carrying `guaranteePct` returns `basis:'recorded'`, no `guarantee` object, and lists the key in `ignoredArgs`; `pledgedCollateral`/`covenantInputs` still come from state, not caller.

---

## PLEDGE-01 — Medium — `request_credit collateralId=...` records a pending pledge for an unvalidated id

**Location:** `src/farmbench/tools/registry/finance-credit.ts:492-514` (`request_credit` records `recordPendingPledge`) and `src/farmbench/engine/finance.ts:998-1015` (`settleDueCreditDisbursements` converts it to a real pledge).

**Evidence:** `collateralId` is taken from `stringArg(input,'collateralId') || stringArg(input,'collateral_id')` and passed to `recordPendingPledge` (`lender.ts:651-663`), which only rejects blank strings. Unlike `pledge_collateral` (`finance-credit.ts:808-845`), there is no `resolveCollateralValueCents` check, no warehouse-receipt check and no `INELIGIBLE_COLLATERAL`/`UNKNOWN_COLLATERAL` rejection. At settlement, `recordCollateralPledge` writes `collateral_pledge:<id>` for the phantom id. No `collateral_value:` funds key is created by this path, so headroom is not minted (money-safety gate holds), but a permanent, unresolvable pledge marker is persisted: `get_lender_status` shows it with `valueCents:null`, the lot badge/guard cannot act on it, and clearing it requires `pay_off_lien`/`release_lien` on a non-existent asset. Hidden state and material agent friction.

**Exact fix:** in `src/farmbench/tools/registry/finance-credit.ts#request_credit`, before `recordPendingPledge`, validate:
```ts
const value = resolveCollateralValueCents(state, collateralId);
if (value === null) {
  return { state, code: 'UNKNOWN_COLLATERAL', data: { collateralId,
    reason: 'collateral must resolve to a real machine, structure or receipted lot',
    enablingTool: 'record_warehouse_receipt' } };
}
```
and guard `settleDueCreditDisbursements` (`finance.ts:1000`) with the same `resolveCollateralValueCents(next, pledgeId) !== null` test before recording the pledge, so a stale marker from an older state cannot become a live pledge.

**Positive regression:** `request_credit product=government_direct amountCents=... collateralId=<real receipted lot>` → pending pledge recorded; at due day the lot carries `collateral_pledge:<lotId>` and `lienSaleStatusForLot` reports `pledged:true, saleBlocked:true`.

**Negative regression:** a made-up `collateralId` returns `UNKNOWN_COLLATERAL` with no scheduled row and no application marker; a lot without a warehouse receipt returns an ineligible-collateral code; no `collateral_pledge:FAKE` appears in `get_lender_status`.

---

## OBS-01 — Medium — `get_upcoming_obligations` hides lender deadlines when there is no term loan

**Location:** `src/farmbench/tools/registry/finance.ts:273-280` (`upcomingNamedDeadlines`).

**Evidence:** the `line_due` (day 275) and `covenant_check` (day 306) deadlines are added inside `if ((state.finance.termLoans ?? []).length > 0)`. A covenant keeper running on the operating line alone has no term loan, so `get_upcoming_obligations` — the tool the prompt names for orientation — omits the two most important lender dates. Observation alerts do publish them (`src/farmbench/engine/observe-alerts.ts:1061-1084`), so this is a partial mechanic / material agent friction, not a total blackout.

**Exact fix:** in `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines`, move the two `add('line_due', ...)` and `add('covenant_check', ...)` calls outside the `termLoans` guard and gate them instead on `state.finance.operatingLineCents > 0 || state.finance.debtCents > 0 || termLoans.length > 0`. Keep per-loan `loan_due:` entries inside the guard.

**Positive regression:** on day 270 with an operating-line balance and no term loan, `get_upcoming_obligations(horizonDays:45)` returns deadlines containing `line_due` (275) and `covenant_check` (306), each with `enablingTool:'get_lender_status'`.

**Negative regression:** with no debt and no line, the two lender deadlines are absent (no phantom deadline); with a term loan, `loan_due:<id>` rows still appear in addition to the two shared deadlines.

---

## RATING-01 — Medium — `record_returned_payment` lets the agent self-inflict a rating downgrade, fee and supplier hold without corroboration

**Location:** `src/farmbench/tools/registry/finance-credit.ts:1128-1205` (`record_returned_payment`).

**Evidence:** any provider call posts a 3,500c `fines`/`cash` fee, applies `applyReturnedPaymentEvent` (one rating step down) and writes a supplier-hold marker. No payment record, event id or evidence is required. By contrast `record_credit_denial` (`:738-776`) is explicitly `ADVISORY_ONLY` and cannot unlock government credit. The asymmetry means a mis-called or strategically-called provenance tool creates genuine adverse credit state that later underwriting consumes. Material agent friction / caller-created denial risk.

**Exact fix:** in `src/farmbench/tools/registry/finance-credit.ts#record_returned_payment`, require corroboration before the authoritative effects — accept an `eventId` and resolve it through a persisted payment-failure event (the same seam `applyOverdraftDistress`/`mandatoryPaymentFailure` uses); otherwise return `ADVISORY_ONLY` with `authoritative:false`, no fee, no rating marker and no hold, mirroring `record_credit_denial`. If a fully advisory mode is undesirable, at minimum echo the caller's claim as `unverified_returned_payment:<supplier>` and require a second explicit `authoritative:true` flag that is disclosed as self-declared.

**Positive regression:** a returned payment backed by a persisted event id posts the fee, downgrades the rating once and places the hold; `creditProductAvailable('supplier_credit')` then reports `SUPPLIER_HOLD`, and `clear_supplier_hold reinstate:true` removes it.

**Negative regression:** a bare `record_returned_payment` call with no event returns `ADVISORY_ONLY`, leaves `cashCents`, rating markers and hold markers unchanged, and does not change a later `request_credit` decision.

---

## IDEM-01 — Low — Repeated pledge/release calls re-emit duplicate notices

**Location:** `src/farmbench/tools/registry/finance-credit.ts:858-878` (`pledge_collateral` notice) and `:974-987` (`release_lien` notice).

**Evidence:** `isCollateralPledged`/`recordCollateralPledge` and `recordLienRelease` are idempotent on markers (`lender.ts:637-648`, `:794-816`), but the handlers always append a `COLLATERAL_PLEDGED`/`LIEN_RELEASED` notice with a fresh `uniqueNoticeId`. A repeated call therefore grows `state.notices` with identical semantic events while the marker list is unchanged — harmless to money, but it pollutes observation and can crowd the bounded notice slice (`providers/prompt.ts#selectPromptAlerts`).

**Exact fix:** gate notice emission on the change: in `pledge_collateral`, only append the notice when `alreadyPledged === false`; in `release_lien`, only append when `!hasLienRelease(applications, collateralId)` before the call. Return the existing state unchanged when no marker changed (or return `OK` with `alreadyPledged`/`released:false` and no notice).

**Positive regression:** first `pledge_collateral(collateralId:<lot>)` appends one `COLLATERAL_PLEDGED` notice; second identical call returns `alreadyPledged:true` and notice count is unchanged.

**Negative regression:** a genuinely new pledge or a first release still emits exactly one notice with a stable, replay-safe id.

---

## Resolved since prior audit (re-verified against current source)

| Prior ID | Status now | Source evidence |
|---|---|---|
| **M-43-3** (guarantee fee preview only) | **Fixed / re-verified** — the guarantee fee is posted at request time, not merely quoted. | `finance-credit.ts:449-489` posts `professional_fees`/`cash` behind `guarantee_fee_paid:<scheduledId>`; `:471-488` re-derives `cashCents` from the ledger; `:553-561` reports `guaranteeFeePostedCents`. [source-verified] |
| **L-43-4** (duplicate package-status path) | **Fixed / re-verified** — one owner for package status. | `lender.ts:117 lenderPackageStatus` is the single implementation; both mutation (`finance-credit.ts:688`) and status read (`finance.ts:1667`, `:1704`) call it; no second status helper found. [source-verified] |
| **M-43-1** (collateral from state) | **Does not reproduce** — livestock and insured-crop collateral are computed from state. | `lender.ts:238-311 eligibleCollateralFromState` derives livestock-with-id from herds with `animalTag` (`:260-265`) and insured growing crops from stands + policies (`:266-303`); `borrowingBaseFromState` uses it (`:314`). [source-verified] |
| **LEND-01** (prior wording) | **Re-characterized** — the breach marker is year-scoped and cleared; the real defect is the global, sticky consent key. See LEND-01 above. | `covenant-markers.ts:35-46,68-81`; `lender.ts:1054,1110-1114,1149-1156`; `finance.ts:435,449-467`. [source-verified] |

No runtime behavior was re-probed for any of the above; these are static source conclusions.
