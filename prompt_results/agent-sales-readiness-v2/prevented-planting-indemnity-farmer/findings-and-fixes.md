# Findings and fixes - prevented planting indemnity

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Low

### F69-1 - No catch-up for a missed prevented-planting settlement day
- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (`:653-659`) filters `item.dueDay === clock.day`; an item whose day passed unsettled is never paid.
- Fix: select `dueDay <= clock.day` (same-year) and rely on the existing claim/paid keys for once-only payment.

### F69-2 - APH backfill uses the latest observed yield
- `aphYieldFromHistory` (`:453-456`) fills short histories with `replacementYield ?? last observed yield`; the replacement is a documented RMA practice, but the latest-yield fallback can raise the guarantee after one good year.
- Fix: prefer an explicit published replacement yield for every crop and disclose the basis used on the policy.

## Passing checks (no finding)

- APH from persisted history, no caller yield (`insurance-engine.ts:425-493`; caller `insurance.ts:367`).
- Premium split from published subsidy rates; only farmer share bills (`insurance.ts:22`; `insurance-engine.ts:497-508`; `insurance-night.ts:75`).
- One claim per policy/event/year plus acre pools and planted/harvested block (`insurance-engine.ts:533-646`).
- Settlement pays once with a notice on duplicates (`:649-780`).
