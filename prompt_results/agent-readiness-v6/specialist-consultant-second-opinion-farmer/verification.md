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

