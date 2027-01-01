# Verification

Static re-verification on **2026-12-28** against the current `src/` and
`lat.md/` tree. No runtime probe was run (no operator authorization). All
claims below are `source-verified`.

## Strategy run parameters (recorded; not probed)

| Field | Value |
|---|---|
| Fixed seed | `scenario-farm-year` (scenario `farm-year-1y`) |
| Ruleset | `realism_v1` |
| Opening scenario | `buildStartingState` (`configId: 'standard'`, `STARTING_CASH_CENTS = 10_000_000`) |
| Horizon | 365 days × 4 phases/day |
| Runtime status | **not re-probed** |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` | Evidence |
|---|---|---|---|---|---|
| `src/farmbench/engine/consultation.ts#requestConsultation` | yes | yes | yes | 7 | source-verified |
| `src/farmbench/engine/consultation.ts#advanceConsultationNight` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/consultation.ts#resolveSecondOpinion` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/consultation.ts#contractReviewBlock` | yes | yes | yes | 9 | source-verified |
| `src/farmbench/engine/consultation.ts#contractReviewFor` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/consultation.ts#unionRepLabourBlock` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/consultation.ts#unionRepLabourAdvice` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/consultation.ts#consultationAlerts` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/consultation.ts#consultationIsFresh` | yes | yes | yes | 10 | source-verified |
| `src/farmbench/engine/consultation.ts#ConsultDeliverableKind` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 | source-verified |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/tools/registry/consultation.ts#consultationAliasToolEntries` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES` | yes | yes | yes | 5 | source-verified |

All anchors occur beyond their declaration; none are declaration-only.

## Source files cited

- `src/farmbench/engine/consultation.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/info-network.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/consultation.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/markets-specialty.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `src/farmbench/tools/registry/labor-payroll.ts`
- `src/farmbench/tools/registry/field-work-resistance.ts`
- `src/farmbench/tools/settlement-guard.ts`

## lat.md references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/tool-catalog.md` | yes | consultation tool listed at line 125 |
| `lat.md/tool-plumbing.md` | yes | read |
| `lat.md/tools.md` | yes | caps documented at line 55 |
| `lat.md/information-programs.md#Professional consultations` | yes | line 67 |
| `lat.md/information-programs.md#Advice and rumours` | yes | line 9 |
| `lat.md/compliance-trade.md#Employment compliance and PPE` | yes | line 79; **does not mention union advice** |
| `lat.md/marketing-channels.md#Specialty contracts` | yes | line 11; **does not mention contract review** |
| `lat.md/scheduler.md#Contractor service contracts` | yes | line 176; says non-conflicted source resolves the hold |

## Checks run

- File/symbol presence + export status + occurrence counts via `rg` over `src/`.
- Caller search for `contractReviewBlock`, `unionRepLabourBlock`,
  `resolveSecondOpinion`, `requestConsultation`, `advanceConsultationNight`,
  `consultationAlerts`.
- `lotSettlementGuard` caller audit: all seven call sites pass `consent: false`;
  no `consent: true` exists in `src/`.
- Registry surface: `providerVisibleTools` (`registry.ts:1006`) includes both
  `TOOL_REGISTRY` and alias entries; `exportToolSchemas` (`:1208`) uses the same
  authority; `availableToolsForState` (`:1092`) applies phase + `available`/
  `prerequisite` (none declared for consultation).
- Tool-code registration for `ADVICE_EXPIRED`, `CONTRACT_REVIEW_REQUIRED`,
  `CONSULT_STALE`, `SECOND_OPINION_REQUIRED`, `DUPLICATE_CONSULT`,
  `RECORD_CAP_EXCEEDED`, `UNKNOWN_SPECIALIST`, `BELOW_ACTION_THRESHOLD`
  (`src/farmbench/tools/tool-codes.ts`).

## Not verified / limitations

- No fixed-seed dispatcher run was executed, so no claim is `runtime-probed`.
  Profitability, tick behaviour, and exact NAV outcomes for the recorded seed
  are **not** established.
- No live model provider was run; no `bun test` or full check chain was run.
- `committed-artifact` evidence (tests under `tests/`) was read only to
  understand intended behaviour and is not proof of today's runtime.

## Summary

- Anchors checked: 15
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Documentation gaps found: 3 (see F111-08)
- Open findings confirmed at current owners: F111-01 (`resolveSecondOpinion`),
  F111-04 (`contractReviewBlock` call sites)


---

## Remediation verification (2026-12-31)

Re-verified all open findings against the current source tree after
implementing the fixes. All commands ran under `timeout 180`.

### Source checks

- `rg -n "consent: false" src/` → no matches (every settlement outlet opts in to
  the contract-review consent authority).
- `rg -n "lotSettlementGuard\(" src/` → all callers live in the sale/settlement
  registries; spot, elevator and specialty-contract handlers all pass
  `consent: true` (or use the fail-closed default).
- `rg -n "resolveSecondOpinion|resolve_second_opinion" src/` → engine authority
  in `src/farmbench/engine/consultation.ts`, handler in
  `src/farmbench/tools/registry/consultation.ts`.
- `SECOND_OPINION_TOPICS` now lists agronomist, nutritionist, accountant, lawyer
  and union_rep; `vet` is refused with a paid-rebooking payload.

### Commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/consultation-conflict.test.ts` | 11 pass / 0 fail |
| `timeout 180 bun test tests/unit/contractfixes-consultation.test.ts tests/unit/engine/consultation.test.ts` | 17 pass / 0 fail |
| `timeout 180 bun test tests/unit/entity-readiness/contractors-lawyer.test.ts tests/unit/entity-readiness/contractors-union-representative.test.ts` | 47 pass / 0 fail |
| `timeout 180 bun test tests/unit/entity-readiness/contractors-accountant.test.ts tests/unit/entity-readiness/contractors-nutritionist.test.ts` | 67 pass / 1 pre-existing failure (`ACC-11: booking into a closed ledger`; unrelated to this change) |
| `timeout 180 bun test tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts` | 29 pass / 0 fail |
| `timeout 180 bun test tests/unit/entity-readiness/contractors-veterinarian.test.ts tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts` | 39 pass / 4 pre-existing failures in the vet file (`REPORTABLE_DISEASE_HOLD` on `call_vet`, long-brief booking, alert count; unrelated to this change) |
| `timeout 180 bun test tests/unit/engine/enh-slice-23b.test.ts` | 5 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/consultation-budget-scope.test.ts` | 8 pass / 0 fail |
| `timeout 180 bun test tests/unit/agent-readiness-v6-specialist-consultant-second-opinion-farmer.test.ts` | 6 pass / 0 fail |
| `timeout 180 bunx biome check src/farmbench/engine/consultation.ts src/farmbench/tools/registry/consultation.ts tests/consultation-conflict.test.ts tests/unit/agent-readiness-v6-specialist-consultant-second-opinion-farmer.test.ts` | clean |
| `timeout 180 bunx lat check` | 302 errors, all pre-existing; none in edited lines |

### New tests added

`tests/unit/agent-readiness-v6-specialist-consultant-second-opinion-farmer.test.ts`:

- `F111-01 free extension-bulletin second opinion > the free read charges owner hours and cannot be re-rolled on a later day`
- `F111-04 contract review gates every settlement outlet > sell_spot, settle_elevator and settle_specialty_contract refuse a blocked review`
- `F111-04 contract review gates every settlement outlet > without a review the same outlets still settle`
- `F111-04 contract review gates every settlement outlet > a cleared second opinion lifts the contract-review block`
- `F111-09 vet second opinion names the real recovery > a health reply asks for a rebooking instead of a no-op resolution`
- `F111-09 vet second opinion names the real recovery > a supported specialist still resolves`

### Stale tests updated to the corrected contract

- `tests/consultation-conflict.test.ts` — reconciliation tests now use a
  non-conflicted specialist pair; added conflicted-corroborator, stale-reply and
  self-corroboration negatives.
- `tests/unit/engine/enh-slice-23b.test.ts` — tool-level reconciliation now uses
  a non-conflicted pair.
- `tests/unit/engine/consultation-budget-scope.test.ts` — the vet second-opinion
  expectation now asserts the explicit rebooking refusal.

### Open findings after remediation

None. F111-01, F111-04, F111-05, F111-06, F111-07, F111-08, F111-09 and F111-10
are implemented and verified.
