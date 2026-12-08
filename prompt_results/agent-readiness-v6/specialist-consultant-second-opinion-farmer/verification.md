# Verification

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Verified (source-verified)

- `requestConsultation` derives the fee from `SPECIALISTS`, rejects duplicate briefs/keys and posts one balanced ledger entry.
- `advanceConsultationNight` resolves replies on the arrival day with bounded confidence/suggestion and never reads hidden farm truth.
- `contractReviewBlock` and `unionRepLabourBlock` are consumed in live sale/payroll handlers (`markets.ts`, `market-channels.ts`, `labor-payroll.ts`).
- `request_consultation` alias is provider-visible (`registry.ts:858`), so F111-02 from the dated note is resolved and not re-reported.
- `resolveSecondOpinion`'s `secondId` branch has no registry caller.

## Not verified

- Runtime confidence draws for a given seed (no dispatcher probe).
- Whether a 365-day season can book two same-topic replies given `MAX_CONSULTS_PER_SPECIALIST = 6` and lag - source says yes for 2-6 day lags, not run.

## rg queries used

- `contractReviewBlock|unionRepLabourBlock` in `src/farmbench`
- `consultationAliasToolEntries|consultationToolEntries|CONSULTATION_TOOL_ALIASES` in `src/farmbench`

## Evidence summary

Source-verified: 3 findings (2 Medium, 1 Low). No runtime-probed claims.

## Verdict

Partially functional - advice is buyable, bounded and gated into real sale/payroll outcomes; second-opinion reconciliation is not reachable and the contract gate is unscoped.

## Enhancement pass

Re-verified against current source (no runtime probe; `bun test`, harness, model provider and lat CLI were not run):

- F111-01: **confirmed**. `resolveSecondOpinion` two-reply branch `consultation.ts:1031-1069`,
  eligibility gate `:1019-1028`; registry caller omits `secondId`
  (`tools/registry/consultation.ts:279-284`).
- F111-02: **confirmed**. `contractReviewFor` `consultation.ts:1250-1276` has no
  contract/channel/lot scope; `contractReviewBlock` `:1284-1306` is called from
  `markets.ts:168,706,940` and `market-channels.ts:448`; `STALE_ADVICE_DAYS = 90` (`:105`).
- F111-03: **confirmed**. `unionRepLabourBlock` returns `null` for absent advice
  (`consultation.ts:1228-1229`); stale/low-confidence replies do block (`:1230-1245`).

Grep/read queries used in this pass: `resolveSecondOpinion|contractReviewFor|contractReviewBlock|
unionRepLabourBlock` over `src/farmbench`; `contractReviewBlock|unionRepLabourBlock` callers;
`consultationIsFresh|STALE_ADVICE_DAYS|expiresDay` within `engine/consultation.ts`; direct reads
of `engine/consultation.ts:990-1109`, `:1120-1324` and `tools/registry/consultation.ts:245-324`.

Could not re-verify: seeded confidence draws and a 365-day consultation season (need a runtime
probe). Evidence classes: all enhancement claims are **source-verified**.
