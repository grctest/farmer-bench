# Stage 12 — Profit and repeatability

**Question.** Can per-acre cost plus audit risk be reconciled against the certified premium across a fixed-seed season for at least one short- and one long-transition program, and does a second season carry transition memory forward?

**Stage verdict.** **Not verifiable at runtime; partially supported in source.** Source arithmetic establishes a reachable premium path for 0-year programs and proves the 1/2/3-year programs cannot pay inside a single 365-day horizon. A second season carries `startedAt` forward. No fixed-seed dispatcher probe was run, so no profitability claim is made. All arithmetic below is **source-verified**; `committed-artifact` profitability flags are explicitly not used as proof.

## Evidence matrix

| Item | Source-derived value | Class | Gate |
|---|---|---|---|
| Short transition — `organic_transitional` | 0 years, 35% audit, 9% premium, 1500¢/ac, 2 records (`certifications.json:21-25`); enrollment `status='certified'` immediately (`certifications.ts:372-375`); premium reachable after 2 record calls (`certifications.ts:208-236`) | source-verified | Reachable ✓ |
| Short transition — `local_csa` | 0 years, 10% audit, 12% premium, 800¢/ac, 1 record (`certifications.json:59-64`); also required by one direct channel (`markets.json:96`) | source-verified | Reachable ✓ |
| Long transition — `organic` | 3 years, 25% audit, 18% premium, 3000¢/ac (`certifications.json:8-12`); `certifiedAt = start + 1095 days` (`certifications.ts:366-382`) — cannot be certified by day 365 | source-verified | Economic ✗ in 1-year horizon |
| Medium transition — `pollinator_friendly` | 2 years → certified at year 2 day 1 (`certifications.json:73-76`, `certifications.ts:83-88`) | source-verified | Economic ✗ in 1-year horizon |
| 1-year programs | `welfare_certified`/`grass_fed` certify at year 1 day 1, i.e. one tick *after* the last day of year 0 (`clock.ts:122-130`) | source-verified | Economic ✗ in 1-year horizon |
| Audit risk can be nullified for free | both audit paths `continue` when `certificationRecordsComplete` (`certifications.ts:310-313`, `:563-566`); records are 1–2 uncoupled tool calls (`registry/certification.ts:170-204`) | source-verified | Economically exploitable (CA-03) |
| Second-season memory | `startedAt`/`certifiedAt` persisted (`compliance-state.ts:14-16`); `certificationStatus` derives from stored `startedAt` and `clock.yearIndex` (`certifications.ts:57-59,83-88`); `runTick` + year rollover keep state (`tick.ts:95-105`) | source-verified | Repeatable ✓ |
| Published profitability | `README.md:3` seed figures and `CHANGELOG.md:14` are committed evidence only; certification-specific margin is not published | committed-artifact | Not proof |

## Full trace

- **Public tool/action + exact schema.** `apply_certification` (`certification`, `acres`), `log_certification_record` (`applicationId`), sale outlets; no tool advances the clock or certifies early.
- **Registration / availability predicate.** `registry.ts:153,158`; phase M/A/E; no capacity gate.
- **Handler.** Enrollment charges `fee_cents_per_acre * acres` once; record logging increments `recordCount`; sale applies `premium_pct` when records complete.
- **Engine mutation.** As stages 1–10.
- **Scheduler / Night caller.** Night audit runs each day with the dedupe marker; for 0-year programs with complete records it skips them.
- **Persisted state + invariants.** `assertCertifications:672-704` after every tick and persisted read; no invariant enforces a minimum relationship between `acres` and sale quantity.
- **Observation / alert.** `get_certifications` reports `daysRemaining`, `unreachableThisRun`, `expectedRecords`, `recordsComplete` (`registry/certification.ts:252-275`).
- **Ledger / NAV settlement.** Fee is a sunk debit; premium is a sale-price multiplier; no certification asset/liability in NAV (CA-10).
- **Exact source symbols.** `createCertificationApplication:351`, `certificationStatus:63`, `certificationOrdinal:57`, `certificationExpectedRecords:208`, `certificationRecordsComplete:226`, `certificationPremiumPct:182`, `advancePhase:100`, `scoreFarmRun:813`.
- **Evidence class.** source-verified arithmetic; committed-artifact profitability figures explicitly excluded from proof; runtime-probed **none**.

## Reconciliation (source arithmetic only)

- `organic_transitional`: fee 1500¢/ac; break-even gross sale value per enrolled acre ≈ 16,667¢ at 9%. Because premium is not prorated to acres (CA-04) and audit risk is removable with two counter increments (CA-03), the realised margin is indeterminate from source alone — it depends on sale volume and caller-chosen acres, not on a published band.
- `local_csa`: fee 800¢/ac; break-even ≈ 6,667¢/ac at 12%, with the same caveats.
- `organic`: 3000¢/ac sunk with **zero** premium in a 365-day run; a 4-year run reaches certified at year 3 day 1 and then pays 18% on covered sales, with growing record expectations (`certificationExpectedRecords:216-223`).
- Verdict for economics: technical path exists; viability is **not verifiable** without a fixed-seed probe and a certification-specific margin band.

## Gaps and fixes

`CA-03`, `CA-04`, `CA-10` in [findings-and-fixes.md](findings-and-fixes.md).
