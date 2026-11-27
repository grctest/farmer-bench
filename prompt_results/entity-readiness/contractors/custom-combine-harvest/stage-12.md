# Stage 12 — Profit, invariants and repeatability

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe. No seed-specific profitability claim.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quote → booking → honour/penalty → locked cost → grain → NAV | `machinery.ts:2475-2510,2942-3006`; `crop-completion.ts:2728-2739`; `scoring.ts:968-1010` | source-verified | Trace complete |
| Pool reseeds / score & quote history durable | `contractor-capacity.ts:133-139` (year-indexed uniform), `163-170`; `coop-system.ts:1171-1198` | source-verified | Mechanics present |
| Guard paths fail safely | stage 4/7 matrices | source-verified | Present |
| Technical support vs economics | separation maintained | source-verified | Support partial, economics unproven |

## Trace
A full season uses the state-derived quote, books or hires immediately, pays `ratePerAcre × field.acres` once, harvests only a mature stand and prices delivered grain in NAV. Guard paths (`CONTRACTOR_UNAVAILABLE`, `CROP_NOT_MATURE`, `VALIDATION_ERROR`, `EXTERNAL_LABOR_DISABLED`, 25% forfeiture) return unchanged state or balanced postings. Across a year boundary, `contractorPoolCrewDays` and `contractorBookedShare` reseed from `yearIndex*365 + weekIndex*7` (`contractor-capacity.ts:136,167`), reputation persists on `state.reputation`, and `bookedCrewDaysForWeek` respects `dueYearIndex` (`machinery.ts:500-507`) — the prior stale booking/year finding is resolved (CH-08).

No fixed-seed 365-day run was executed; source-only evidence cannot establish that this service is profitable at any seed, nor that a harness crash is absent at runtime.

## Verdict
**Partially functional** — technical support is source-verified; economic viability is not established by a source-only audit.
