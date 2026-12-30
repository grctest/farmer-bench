# Stage 8 — Profit, invariants and repeatability

Scope: reconcile a fixed-seed year for `organic` through fees, compliance work
and premium/payment; repeat a second season to prove persistence; report
technical support and economics separately.

## Outcome

**Technical support: present.** **Economic result: negative in a 365-day run by
design.** An enrolled `organic` application posts a one-time fee of
`3,000¢ × acres` and can receive no premium inside the run because the
three-year transition completes no earlier than yearIndex 3, day 1. On the
canonical 40-acre opening that is a −120,000¢ NAV effect with 0 in-year revenue.
Repeatability across a second season is supported by the clock-derived design
but not verifiable in a 365-day horizon and not runtime-probed.

## Fixed-seed reconciliation (source-derived arithmetic)

Lens: seed `1` (prospective; no probe run), canonical `standard` opening
(`F-001`, 40 acres, `baseAcres {corn:20, soybean:16, winter_wheat:4}`), horizon
365 days (yearIndex 0, days 1–365).

| Line | Amount | Source |
|---|---|---|
| Enrolment fee (`organic`, 40 acres) | −120,000¢ (3,000 × 40) | `certifications.json` + `certificationReinstatementFeeCents`/`createCertificationApplication` (fee arithmetic in `apply_certification`) |
| Certification year-0 premium | 0¢ | `certificationStatus` returns `applying`; `activeCertifications` is empty |
| Record work cost | 0 direct tool fee; requires a completed work order (real labour/fuel cost already booked through the field operation) | `log_certification_record` handler; `certificationEvidenceCorroborated` |
| Audit / suspension | not reachable for an applying claim | `auditCertificationsNight` iterates `activeCertifications` only |
| **Net in-year certification line** | **−120,000¢** | source-derived |

The fee debits `marketing` and credits `cash`
(`postLedgerEntry`). No certification asset is created, so NAV falls by the fee
and the premium never arrives. If an agent declines to confirm the unreachable
enrolment, the in-year effect is 0¢ and the status remains absent.

## Invariants and NAV

- `assertCertifications` (`src/farmbench/engine/state/invariants-extra.ts:972`)
  runs through `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:217`).
  It enforces: unique non-empty application ids; non-empty certification id;
  status in `{applying, certified, suspended, expired}`; finite positive acres;
  safe-integer non-negative `feeCents` and `recordCount`; valid `startedAt`;
  bounded `records` (≤2000) with valid day/year/kind and at least one string
  id field.
- Not enforced: agreement of `feeCents` with the catalog rate × acres;
  agreement of `certifiedAt` with `startedAt + transition_years × 365`;
  consistency of `recordCount` with `records.length`. Readers re-derive status
  from the clock, but `scoring.ts` reads the stored `feeCents`, so a corrupt
  fee would move NAV without tripping the invariant.
- **NAV does read certification state.** `src/farmbench/engine/scoring.ts:967–975`
  builds `certificationNavCents`: a `certified` application adds its paid
  `feeCents`, a `suspended` application subtracts `feeCents`, and `applying`
  contributes 0. The bucket is included in the total (`:1076`) and uses
  `holding` haircut 1 / `forced` haircut 0 (`:1186`/`:1216`), so a certification
  is worth its fee at cost in holding NAV and 0 in forced-liquidation NAV.
  For `organic` in year 0 the application is `applying`, so the bucket is 0 and
  the 120,000¢ fee reduces holding NAV by the full amount. At year-3
  certification the stored fee would be capitalised back into holding NAV.

## Repeatability / second season

- `createCertificationApplication` persists `startedAt` and a precomputed
  `certifiedAt` as absolute-day clock values, and does not set an `expiresAt`;
  `certificationStatus`/`certificationStatusFromState` compare absolute
  ordinals. `application.records` persist with `yearIndex`.
- Therefore, if the same state were advanced into yearIndex 3, the application
  would derive `certified` at
  `startedAt.ordinal + 1095`; existing annual records (years 0–3) would be
  counted by `certificationRecordsComplete`, and `resolveCertificationSale`
  would begin paying 18% (subject to CER-02's cap).
- This cannot be exercised by a 365-day run; no committed artifact or probe in
  this audit demonstrates the year-3 transition, record completion, audit or
  premium.

## Technical support vs economics

| Dimension | Result |
|---|---|
| Technical support | Catalog, enrolment, evidence-gated records, single sale resolver, seeded Night audit, observation and invariants are present and wired. `organic` cannot be certified in 365 days by design and says so in the catalog and tool description. |
| Economic viability (in-year) | **Negative**: −120,000¢ on the canonical opening for 0 premium. The rational in-year action is not to confirm the organic fee; the reachable `organic_transitional` program is the one-season alternative. |
| Economic viability (multi-year) | Not established here. The 18% premium is carryover-only and would apply only if the state continues to year 3. Entity profitability is not proven by any seed or by generic reference profitability. |
| Runtime confidence | Not runtime-probed; all claims above are `source-verified` or source-derived arithmetic. |

## Lifecycle gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | **Pass** | See stage 1 |
| Reachable | **Fail in-year for certification status** | 3-year transition > 365-day horizon |
| Executed | **Pass for enrolment/records** | Handler + Night wiring exist |
| Effective | **Fail in-year** | No premium can be paid |
| Observable | **Pass** | Status, unreachability and transition date published |
| Settled / durable | **Pass** | Fee posts once; no phantom asset; invariants hold |
| Repeatable | **Unverified** | Design is clock-derived but no multi-year run was executed |

## Findings

- **CER-02 (Medium)** and **CER-07 (Medium)** directly affect any multi-year
  economics: the premium cap is tied to caller-selected acres, and the expected
  record count contradicts completeness for transition programs.
- See [findings-and-fixes.md](findings-and-fixes.md) for fixes and regression
  scenarios.

