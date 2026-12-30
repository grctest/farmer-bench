# Stage 08 — Profit, invariants and repeatability

**Verdict: Partially functional (source-verified for mechanics; economics not probed).**

- **Technical support:** the fee, records, premium, audit, suspension, fine, observation and NAV paths are implemented and connected (partial: OT-01, OT-02).
- **Economic result:** **not probed** — no fixed-seed 365-day run was executed. The arithmetic below is a source-derived projection only.

## Source-derived economics (projection, not a result)

Opening state (`buildStartingState`): corn 20 ac, soybean 16 ac, winter_wheat 4 ac, cash 10,000,000¢.

| Item | Formula | Value |
|---|---|---|
| Enrolment fee (40 ac, default) | `1,500¢ × 40` | 60,000¢ = $600 |
| Annual eligible volume | `40 ac × 200 units/ac` | 8,000 units |
| Premium if all 8,000 units sold at 500¢/bu | `9% × 8,000 × 500¢` | 360,000¢ = $3,600 |
| Premium : fee | — | ≈ 6 : 1 at full eligible volume |
| Audit risk (records incomplete) | `35% × 50,000¢` | expected 17,500¢ per caught claim-year |
| Audit risk (records complete) | `0` | never audited |
| Records cost | 0 cash; requires 2 corroborated completed-work records per year | — |

The fee is 1,500¢/acre regardless of crop; the premium cap is `acres × 200 units/year`, so the ratio holds at any constant enrolled acreage provided the agent sells at least 200 units/acre. For kg-denominated forage (alfalfa/cover_mix) or lb-denominated oilseed the 200-unit cap is mis-scaled (OT-04) and can reduce realized premium below the projection.

## Settlement and durability

| Concern | Mechanism | Evidence |
|---|---|---|
| Fee posted once | `postLedgerEntry` marketing debit / cash credit in `apply_certification`; duplicate -> `ALREADY_ENROLLED` | source-verified |
| Premium paid once per unit | `cert_premium_units:<appId>:<year>` ledger in `programsState.funds`; `used` read from `input.state` | source-verified |
| Invariants survive ticks | `assertCertifications` in `assertStateInvariants` (dispatcher + persistence) checks ids, status enum, acres, feeCents, recordCount, startedAt, records | source-verified |
| Phase boundary | application state is not phase-scoped; status is clock-derived | source-verified |
| Year boundary | `certificationRecordsComplete` becomes false at day 1 of year 1 until 2 new-year records are filed; certification remains certified (no expiry writer) | source-verified |
| NAV | `certificationNavCents` = +fee while certified, −fee while suspended; `reconcileNavBreakdown` includes it | source-verified |
| Persistence | `extendedSystems.certifications`, `programsState.funds`/`applications`, `ledger`, `finance.cashCents` all hash-persisted | source-verified |

## Second-season repeatability

- `certificationStatus` keeps returning `certified` across the year boundary (transition 0, no `expiresAt`).
- `certificationRecordsComplete` requires records for every year `startedAt.yearIndex .. clock.yearIndex`; a second year needs 2 more dated records (yearIndex 1).
- `certificationPremiumUnitsKey` is year-scoped, so the annual cap resets on the year boundary.
- `certificationAuditFires` is keyed by `yearIndex`, so each season gets one independent 35% draw.
- `certificationExpectedRecords` at the start of year 1 reports 2 instead of 4 until the enrolment anniversary (OT-03) — a visible but recoverable readout defect.
- The certifications' `feeCents` remains on NAV forever (no amortization/expiry); that is a design choice, not a defect for a durable status.

## Known gaps affecting profit/invariants

- **OT-01 (High)**: co-op, neighbour and negotiated sales pay no 9% premium on covered crops, so the projected premium is unattainable there.
- **OT-04 (Medium)**: unit-blind 200-units/acre cap reduces forage/oilseed premium.
- **OT-02 (High)**: reinstatement loses dated records, forcing rework and risking further audit findings.
- **OT-05 (Medium)**: observation cannot reconcile the cap because enrolled acres and sale units are not published.

## Fixed-seed status

No fixed-seed run (`scenario-crops-only` / `realism_v1` / 365 days) was executed in this pass; this section establishes technical wiring and source arithmetic only.
