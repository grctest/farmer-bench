# Audit index — Waste duty (`waste duty`)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: M-09 — Pollution-rider liability has no live activation path; M-04 — No field-scout read of the storage seam; M-10 — Expired dead-stock Night poster is realism-gated, not universal; M-05 — Storage invariant hardcodes facility/windrow/haul caps; M-06 — Prompt identity premise is stale: facility, species and duty tables are distinct

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Entity scope

`waste duty` is the duty layer (`WASTE_DUTY_REGULATIONS`, `waste-system.ts:552`, eleven duty kinds; `WASTE_SPILL_BASE_PENALTY_CENTS = 500`) on the priced storage seam `MANURE_STORAGE_KINDS` (`manure-storage.ts:85-89`). `POLLUTION_RIDER_DEFAULT_CAP_CENTS = 0` (`waste-system.ts:648`) makes the rider a claim to verify (M-09). `MANURE_PROFILE_BANDS` is a separate species table (M-06).

## Stage verdicts

| Stage | Document | Verdict | Open findings |
|---|---|---|---|
| 1 Identity and registration | `stage-01-identity-registration.md` | Partially functional | M-04, M-05, M-06 |
| 2 Daily generation and storage | `stage-02-daily-generation-storage.md` | Partially functional | M-05 |
| 3 Hauling, composting, land return | `stage-03-hauling-composting-land-return.md` | Partially functional | M-06 |
| 4 Compliance and deadlines | `stage-04-compliance-deadlines.md` | Partially functional | M-09, M-10 |
| 5 Application gates and setbacks | `stage-05-application-gates-setbacks.md` | Partially functional | M-06 |
| 6 Live path versus advisory | `stage-06-live-path-advisory.md` | Partially functional | M-09, M-10 |
| 7 Observation and alerts | `stage-07-observation-alerts.md` | Partially functional | M-04 |
| 8 Failure modes and recovery | `stage-08-failure-modes-recovery.md` | Partially functional | M-10, M-06 |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-repeatability.md` | Partially functional | M-05 |

## Finding count

**5 open (0 Critical, 1 High, 2 Medium, 2 Low), 3 now fixed.**

Top open findings: M-09 (High, pollution rider never activated), M-04 (Medium, no field-scout read), M-10 (Medium, dead-stock fine realism-gated).

## Now-fixed items

- **M-01 (was High)** — review notices map to `file_report`: `observe-alerts.ts:2310-2311`, validated at `:2319-2324`.
- **M-02 (was Medium)** — filing invariant no longer requires non-empty `facilityInstanceIds`: `manure-invariants.ts:207`.
- **M-03 (was Medium)** — facility condition now decays (`finance/household-night.ts:13,42-50`) and NAV is condition-priced (`scoring-nav-helpers.ts:58-70`).

## Supporting documents

`findings-and-fixes.md`, `verification.md`.
