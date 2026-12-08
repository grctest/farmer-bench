# Prevented-planting-indemnity farmer

Narrow sales lens: APH yield history, premium subsidy shares and prevented-planting
notice/dedupe rules should settle a single honest indemnity after a weather-caused
planting failure, with coverage maths authority-bound.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Nothing was run; all claims are
**source-verified** unless labelled otherwise. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional -> Partially functional** (headline unchanged after the
enhancement pass; the original six findings all re-verified and three new defects were
added).

- **Technical result:** the claim tool is exposed and reachable, validates policy,
  active event, coverage start and acreage, then schedules an indemnity that the Night
  sweep pays once per policy/event/year with a persisted paid marker. But the APH
  history authority (`aphYieldFromHistory`) has no caller, the `insurancePremium`
  calculator has no internal caller, the final-planting day is disclosed but never
  gated, and a claim does not prove the acres were actually unplanted.
- **Economic result:** an honest single-event claim does post real cash
  (`cash` debit / `other_income` credit). The lens is exploitable: the same acres can
  be claimed while the crop is planted and harvested, different eligible events in
  one year each pay a full indemnity, and separate policies on the same crop/acreage
  report each pay a full indemnity.

## Enhancement pass

Re-verified every finding against current source (no runtime probe). Counts:
**confirmed 6 / corrected 0 / invalidated 0 / new 3**. New findings: `NEW-01`
(Medium, prevented-planting notice never required), `NEW-02` (Critical, multiple
policies stack on one acreage report), `NEW-03` (Medium, coverage-void filings ignored
by the prevented-planting path). See `findings-and-fixes.md`.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-aph-authority.md](stage-2-aph-authority.md) | APH authority |
| [stage-3-premium-split.md](stage-3-premium-split.md) | Premium split |
| [stage-4-dedupe.md](stage-4-dedupe.md) | Dedupe |
| [stage-5-outcome.md](stage-5-outcome.md) | Outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Evidence and limits |

## Design references

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`
- `lat.md/information-programs.md#Insurance`
- `lat.md/compliance-trade.md#Compliance filings`
- `lat.md/finance-night.md#Insurance and payroll`
- `lat.md/events-markets.md#Events`
- `lat.md/finance.md#Ledger`

## Finding counts

Original: Critical 1 · High 1 · Medium 3 · Low 1.

Enhanced: Critical 2 · High 1 · Medium 5 · Low 1 (adds `NEW-01` Medium, `NEW-02`
Critical, `NEW-03` Medium).
