# Certification auditor — FarmBench individual-entity audit

## Verdicts

| Axis | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — enrollment, records, query, reinstatement, seeded sale audit and a Night audit hook all have live callers, but five of six programs are unaudited at Night and audit consequences leak into rejected sales. |
| Economic viability | **Not verifiable at runtime** — source proves a 0-year premium path and proves that 1/2/3-year transitions cannot pay inside a single 365-day horizon; no fixed-seed dispatcher probe was run, so no profitability claim is made. |

All findings are **source-verified** against the current tree. **No runtime probe was executed** (no `bun test`, no full check chain, no live provider, no dispatcher probe). Prior audits were consulted only to preserve finding IDs; any statement imported from them is **historical** and never used to establish current status.

## Persona / evidence envelope

- **Entity**: the `certification_auditor` verification counterparty — six certification programs, seeded audits, record completeness, false-claim suspension, reinstatement, certified sale.
- **Declared seed**: `1` (recorded for reproducibility only; **not re-probed**).
- **Ruleset**: `standard` (leaderboard default per root `README.md:13`).
- **Opening scenario**: default tool-driven opening state — `createRun` farm with fields (non-zero `totalAcres`), `extendedSystems.certifications` absent until first `apply_certification`, no hired hands, no active domains beyond baseline.
- **Horizon**: 365 days (one crop year); multi-year reasoning uses `yearIndex` carry-over only where documented as source-derived arithmetic.
- **Agent choice recorded**: pursue `organic_transitional` (0 years / 35% / 9% / 1500¢ per acre) as the only long-horizon-independent premium path; treat `local_csa` (0 / 10% / 12% / 800) as the alternative; treat `welfare_certified`, `grass_fed` (1 year), `pollinator_friendly` (2 years) and `organic` (3 years) as multi-year-only.

## Design map read first

`lat.md/{compliance-trade,provenance-integrity,marketing-channels,events-markets,finance,finance-night,catalog-loaders,providers,tool-catalog,tool-domains,tool-plumbing,tools,navigation,scheduler,scoring,invariants,agent-readiness,remediation-state,code-quality-improvements}.md`, root `README.md`, root `CHANGELOG.md`. `plans/` and `deferred/` were not used for status.

## Evidence classes used in every stage

- **source-verified** — derived by direct read of current `src/` during this audit.
- **committed-artifact** — dated committed doc/artifact evidence (e.g. `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`).
- **runtime-probed** — reserved for an executed probe; **none** in this audit.
- **historical** — prior audit only, used for ID continuity, not status.

## Gate verdict summary

| # | Stage | File | Gates passed / failed |
|---|---|---|---|
| 1 | Identity, service ID, discovery | [stage-1](stage-1-identity-and-discovery.md) | Exposed ✓, Observable ✗ (terms hidden) |
| 2 | Does vs only records | [stage-2](stage-2-does-versus-records.md) | Effective ✓ on sale, Observable ✗ |
| 3 | Best time to engage | [stage-3](stage-3-best-time-to-engage.md) | Reachable ✓, Effective ✓ |
| 4 | Worst time / audit consequences | [stage-4](stage-4-worst-time-and-audit-consequences.md) | Effective ✗ on rejected sale, Recoverable ✗ |
| 5 | Booking, lead time, capacity | [stage-5](stage-5-booking-lead-time-capacity.md) | Exposed ✓ (no inspector by design), Economical ✗ |
| 6 | Pricing and reputation | [stage-6](stage-6-pricing-and-reputation.md) | Effective ✓, Economical ✗ |
| 7 | Service quality and gates | [stage-7](stage-7-service-quality-and-gates.md) | Executed ✗ for 5/6 at Night |
| 8 | Cancellation, penalties, failure | [stage-8](stage-8-cancellation-penalties-failure-modes.md) | Recoverable ✓, Settled ✗ (probabilistic fine) |
| 9 | Fields, herds, machines, staff | [stage-9](stage-9-interaction-fields-herds-staff.md) | Effective ✓ (3/4 outlets), Observable ✗ |
| 10 | Settlement, ledger, NAV | [stage-10](stage-10-settlement-ledger-nav.md) | Settled ✓ via cash, Scoring ✗ |
| 11 | Standing and reputation | [stage-11](stage-11-standing-and-reputation.md) | Standing-neutral (explicit gap) |
| 12 | Profit and repeatability | [stage-12](stage-12-profit-and-repeatability.md) | Repeatable ✓ source-only, Economic ✗/unverified |
| 13 | Invariants, guards, 365-day durability | [stage-13](stage-13-invariants-and-durability.md) | Durable ✓, Guard paths ✗ |

## Finding index

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **Critical 0 / High 4 / Medium 7 / Low 3**. Top findings: `CA-01`, `CA-02`, `CA-03`, `CA-04`, `CA-13`.

## Verification

See [verification.md](verification.md) for the exact source trace, callers searched, what was and was not re-probed, and the gate-by-gate evidence classes.
