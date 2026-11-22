# Stage 3 — Follow-ups

Intended behavior: a late employment record attracts one bounded follow-up charge per crop year, so continued lateness within the same year does not compound without limit. The intent is in `lat.md/compliance-trade.md#Employment compliance and PPE`: `advanceLabourComplianceNight` "charges a bounded once-per-year follow-up on late records".

## What works now

- **The follow-up is real, bounded and settled.** `advanceLabourComplianceNight` (`src/farmbench/engine/labour-compliance.ts:214-264`) walks every filing, skips records filed on/before the due day or already penalized this year (`:223-229`), prices the follow-up with `compliancePenaltyCents` (`:230-234`), posts a `fines`/`cash` ledger line and resyncs `finance.cashCents` (`:236-249`), then appends the current `yearIndex` to `penalizedYears` (`:250-253`). Cap enforcement comes from `compliancePenaltyCents` (`src/farmbench/engine/compliance-system.ts:5-11`).
- **It is wired into the Night domain pass on both farm shapes.** `runNightDomainPasses` calls it at `src/farmbench/engine/labor-system.ts:554`, and that helper runs for the hired-crew path at `:926-928` and for the owner-only path at `:594-595` (the post-v2 fix noted in `lat.md/machinery-labor.md#Labor`).
- **Seed-1 probes confirm one charge per year.** Owner-only farm, filing late on day 61: ledger gained exactly one `POST … "Overdue labour filing: minimum_wage_report"` of 1500c and `penalizedYears: [0]`; four subsequent day advances produced no further filing postings. Hired-crew farm, same late filing: one 3000c follow-up posting and `penalizedYears: [0]`.
- **`compliancePenaltyCents` is linear and capped**, so even a filing hundreds of days late cannot exceed `penaltyCapCents` per charge (`compliance-system.ts:10`).

## What is broken or missing now

- **The "Night" follow-up is not Night-only for owner-only farms.** `createLaborSystem` calls `advanceLabourComplianceNight` in the *non-night* `else` branch at `src/farmbench/engine/labor-system.ts:597` in addition to the Night helper at `:554`. On an owner-only farm the follow-up therefore fires on the first interactive phase after the filing: the seed-1 posting landed at day 61 **afternoon**, tick 241, immediately after the day-61 morning filing — the same day, not at Night. On a hired-crew farm the same filing's follow-up landed at day 62 **morning**, tick 244. Finding **LC-2**.
- **The follow-up amount drifts with when the pass runs, not with the filing.** It prices `state.clock.day - requirement.dueDay` (`labour-compliance.ts:230-234`), so the same late filing produced 1500c owner-only versus 3000c with a hired crew purely because the pass ran one day later. A bounded "follow-up" should be a fixed fraction of the filing's own lateness (or a fixed top-up), not a re-read of the clock at an arbitrary phase. Finding **LC-2**.
- **Double charge and disclosure** — see stage 2 / **LC-3**: the follow-up is a second full `penaltyCents`, not a capped top-up, and the tool description/status never mentions it.
- **Cross-year behavior is unverifiable in one season.** `penalizedYears` is keyed on `clock.yearIndex`, and a 365-day run only reaches year 0→1; the once-per-year reset on later years is coded but not exercised by these probes.

## Exact fixes

- Remove the duplicate non-night call in `src/farmbench/engine/labor-system.ts:597-600` so `advanceLabourComplianceNight` is invoked only through `runNightDomainPasses` (`:554`) for both farm shapes. This makes the follow-up genuinely Night-only and removes the same-day double hit on owner-only farms.
- Re-price the follow-up from the filing's own record rather than the live clock: in `src/farmbench/engine/labour-compliance.ts:230-234`, use `Math.max(0, record.filedDay - requirement.dueDay)` (or `record.lateDays`) and then top up against `record.penaltyCents` as described in stage 2, keeping the `penalizedYears.includes(state.clock.yearIndex)` guard at `:226`.
- Add a focused regression test that files late on day 61 on an owner-only farm, advances one phase, and asserts no filing posting appears until the Night tick.

**Stage verdict:** exposed (via the engine pass, not a tool), reachable, functional and bounded once per year — but mis-timed on owner-only farms and priced from the wrong clock. See LC-2/LC-3.
