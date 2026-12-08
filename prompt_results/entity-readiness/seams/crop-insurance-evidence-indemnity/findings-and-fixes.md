# Findings - crop-insurance evidence/indemnity

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365
days. Runtime not re-probed.

## CIE-04 - Prevented-planting and crop-loss claims have no shared per-acre-year key

- Severity: **High**
- Evidence class: source-verified
- Location: `src/farmbench/engine/insurance-engine.ts:438`
  (`preventedPlantingClaimKey`), `:447` (`settleDuePreventedPlanting`),
  `src/farmbench/engine/finance/insurance-night.ts:268` (`indemnityCentsFromPolicy`)
- Why it matters: a policy can collect a prevented-planting payment on its
  scheduled item and still collect a day-365 shortfall indemnity, because the
  PP path never stamps `policy.settledYear` and the indemnity path never reads
  the PP markers. That is a double payment for the same insured acre-year.
- Fix: give both paths one claim identity, e.g. have `settleDuePreventedPlanting`
  stamp the policy `settledCents`/`settledYear` (or a shared
  `claim_paid:<policy>:<year>` fund key) and have `insuranceSettlementNight`
  skip a policy whose shared key is consumed; or net PP acres out of
  `indemnityCentsFromPolicy`'s planted-acre base.
- Positive regression: file PP on a policy, settle it, then run day-365
  settlement - no second indemnity posts.
- Negative regression: a policy with a PP claim for unplanted acres and a
  genuine shortfall on *other* acres still pays the difference, without
  double-counting the PP acres.

Re-verified (source-verified): `preventedPlantingClaimKey` `insurance-engine.ts:438-444`,
`settleDuePreventedPlanting` `:447-549` (no `settledYear` read/write),
`indemnityCentsFromPolicy` `:264-292` (no `pp_claim`/`pp_paid` read),
`insurance-night.ts:268-291`. Additional precision: `insuranceSettlementNight`
runs at `finance-system.ts:176` *before* `settlementSweepsNight` at `:195`, so a
prevented-planting item due on day 365 is paid after the crop-loss indemnity has
already been stamped - the same policy-year can pay both within one Night.
The zero-planted-acres branch (`insurance-night.ts:169-191`) denies the
indemnity only when nothing at all was planted; a partial planting keeps the
double-payment route open.

## CIE-05 - Prevented-planting payout does not re-check coverage-void at settlement

- Severity: **Medium**
- Evidence class: source-verified
- Location: `src/farmbench/engine/insurance-engine.ts:447-529`
- Why it matters: `insuranceSettlementNight` withholds the crop-loss indemnity
  when `coverageVoidForFilings` reports a late/missing acreage report or sales
  closing (`insurance-night.ts:277-308`), but `settleDuePreventedPlanting` pays
  the scheduled item without that check. A policy that became void after filing
  can still be paid.
- Fix: call `coverageVoidForFilings(state.programsState?.applications ?? [],
  clock.yearIndex)` at the top of the PP due loop and, when voided, drop the
  item with a denial notice instead of posting.
- Positive regression: valid filings -> PP posts once.
- Negative regression: file PP, then remove/late the acreage report -> PP item is
  dropped with `INSURANCE_COVERAGE_VOID`, no cash posted.

Re-verified (source-verified): `settleDuePreventedPlanting`
`insurance-engine.ts:447-549` never calls `coverageVoidForFilings` (defined at
`:916`), while the crop-loss path does at `insurance-night.ts:277-308`.
Improved fix: include the same policy-eligibility gate the crop-loss path uses
before paying: (1) `coverageVoidForFilings(state.programsState?.applications ??
[], clock.yearIndex)` and drop with an `INSURANCE_COVERAGE_VOID` notice when
voided; (2) also skip a policy whose `status === 'cancelled'`, since the PP
settler currently pays a scheduled item without looking at the policy at all
(the cancel tool blocks cancelling after a PP claim is filed at
`tools/registry/insurance.ts:141-164`, but a policy cancelled before filing -
or a crafted/replayed scheduled item - is still paid). Reuse the crop-loss
denial notice helper so the observation is identical. Regression scenario to
watch: a policy with a legitimately filed PP claim and complete filings must
still pay once; a void/cancelled policy must post nothing and leave the item
removed with a denial notice.

## CIE-06 - `cropClaimReadiness` admits a caller-supplied document boolean

- Severity: **Medium**
- Evidence class: source-verified
- Location: `src/farmbench/engine/insurance-engine.ts:864-894`
- Why it matters: `documentsFiled ?? policy.claimDocumentsComplete` lets any
  caller assert evidence. Current callers pass derived values
  (`insurance-night.ts:314`) or omit it (`insurance.ts:543`), so this is latent,
  but the engine API is not fail-closed against a future caller.
- Fix: remove the optional parameter and derive evidence inside the function
  from `state` (pass `FarmState` instead of a boolean), or require the boolean to
  be `AND`-ed with `claimDocumentsFiledForCrop`.
- Positive regression: a properly filed claim returns `ready`.
- Negative regression: a caller passing `documentsFiled: true` with no filed
  documents still returns `missing_documents`.

Re-verified (source-verified): `cropClaimReadiness` `insurance-engine.ts:864-894`;
the override is the `documentsFiled ?? policy.claimDocumentsComplete` expression
at `:884`. Current callers remain safe: `insurance-night.ts:310-315` passes the
derived boolean and `tools/registry/insurance.ts:543-547` omits it.

## CIE-07 - `reportCropLossNotice` stores a caller attestation as `claimDocumentsComplete`

- Severity: **Low**
- Evidence class: source-verified
- Location: `src/farmbench/engine/insurance-engine.ts:834`
- Why it matters: the engine helper trusts `input.documentsComplete`. The tool
  currently derives it (`insurance.ts:507-532`), but the invariant
  (`invariants-insurance.ts:116-127`) validates only the stored boolean, so a
  direct engine caller could persist an unearned assertion.
- Fix: drop `documentsComplete` from `CropLossReportInput`; have the caller set
  it via `claimDocumentsFiledForCrop`, or have the invariant re-derive it.
- Positive regression: a documented loss persists `claimDocumentsComplete: true`.
- Negative regression: calling the helper with `documentsComplete: true` and no
  filed documents throws or persists `false`.

Re-verified (source-verified): `reportCropLossNotice` `insurance-engine.ts:799-845`,
caller attestation consumed at `:834`; the invariant at
`engine/state/invariants-insurance.ts:116-127` validates only the stored
`claimDocumentsComplete` boolean for a paid policy; the tool derives it at
`tools/registry/insurance.ts:507-532`.

## New findings (enhancement pass)

## NEW-01 - Prevented-planting identity is per event, so several PP events can pay the same acres

- Severity: **High**
- Evidence class: source-verified (reachability of two eligible events in one
  policy year at runtime not re-probed)
- Location: `src/farmbench/engine/insurance-engine.ts:438-444`
  (`preventedPlantingClaimKey` includes `eventId`), `:447-457`
  (`settleDuePreventedPlanting` pays each scheduled item independently),
  `src/farmbench/tools/registry/insurance.ts:650-706` (acres are capped per
  claim at the filed acreage and insured acres, never cumulatively)
- Why it matters: the claim key and the `pp_paid` marker are both scoped to
  `policy/event/year`. The filing tool rejects only the same item id or the
  same event's consumed key (`insurance.ts:697-706`), and the settler has no
  record of how many acres a policy-year has already had paid. An agent can
  therefore file prevented-planting on event A for N acres and on event B (e.g.
  flood and drought - both in `PREVENTED_PLANTING_EVENT_IDS`,
  `insurance-engine.ts:92-100`) for the same N acres, and both scheduled items
  pay `acres * guarantee * factor`. The unplanted acre pool is paid once per
  event instead of once per acre-year.
- Fix: persist a per-policy-year claimed-acre total (e.g. a
  `pp_acres:<policy>:<year>` fund/ledger value written on filing and on
  settlement) and cap every new PP claim at `insuredAcres - claimedAcres` (and
  at the unplanted acreage), rejecting with a specific code when the pool is
  exhausted; alternatively key the paid marker on `policy/year` and settle a
  single item per policy-year.
- Positive regression: 100 unplanted insured acres - file flood for 40 acres and
  drought for 40 acres; both settle, total PP indemnity covers exactly 80
  acres.
- Negative regression: after 80 acres are paid, a third event claims 40 - it is
  rejected (or settled at 20), never paying a 120th acre.

## Enhancement pass summary

| id | disposition |
| --- | --- |
| CIE-04 | Confirmed (High) - re-verified at `insurance-engine.ts:438-444`, `:447-549`, `insurance-night.ts:268-291`; ordering detail added |
| CIE-05 | Confirmed (Medium) - re-verified at `insurance-engine.ts:447-549`; improved fix extends the gate to cancelled policies |
| CIE-06 | Confirmed (Medium) - re-verified at `insurance-engine.ts:864-894` (`:884`) |
| CIE-07 | Confirmed (Low) - re-verified at `insurance-engine.ts:799-845` (`:834`) |
| NEW-01 | New (High) - multi-event prevented-planting double payment |

Counts: 4 confirmed / 0 corrected / 0 invalidated / 0 superseded / 1 new.
Runtime was not re-probed; all claims above are source-verified.
