# Certification auditor program relationship audit (`certification_auditor`)

Fresh-campaign re-audit of FarmBench agentic readiness for one verification
counterparty: the six certification programs (transition years, audit
probabilities, premiums, per-acre costs), the seeded-audit design and the fact
that no inspector can be hired, the Night and sale audit paths, record
completeness, false-claim suspension, reinstatement, and resolution of a
certified sale.

## Fixed audit context

| Item | Value |
|---|---|
| Seed | `farmbench-audit-certification-auditor-02` |
| Ruleset | `realism_v1` (the only ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (one crop year) |
| Runtime probe | **None performed.** No operator authorisation; the run was not executed and runtime behaviour is marked *not re-probed*. |

The seed is the fixed context for a future probe; no fixed-seed run was executed
in this audit.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** Enrollment, dated records, the
  seeded Night audit, sale-time audit, suspension, paid reinstatement and
  certified-sale premium resolution all exist and are wired end to end
  (source-verified). The audit is evadable with repeated records, the run seed
  is returned by `compile_audit_packet`, that same tool is an on-demand audit
  with weaker consequences, and several status/outlet/schema paths diverge.
- **Economic: Not established** (no fixed-seed run). Source arithmetic shows the
  premium is not a stable function of enrolled acres: a token-acre livestock
  enrollment buys the full 8%/10% premium on every product sale (Critical),
  crop premiums divide acres by sale units per call (bulk sales lose almost
  everything; split sales recover the full rate), and three-year `organic`
  cannot certify inside 365 days so its fee is an in-year loss by design.

## Findings

18 open: **1 Critical, 4 High, 8 Medium, 5 Low**. Previous finding CERT-06
(prompt terms vs catalog) is resolved: the prompt's six program rows now match
`src/farmbench/catalog/data/certifications/certifications.json` exactly.

Full detail: [findings-and-fixes.md](findings-and-fixes.md).

## Documents

| §3 stage | Document | Result |
|---|---|---|
| 1 Identity, service ID and discovery | [01-identity-discovery.md](01-identity-discovery.md) | Pass with discovery gaps (CERT-04, CERT-05) |
| 2 What it does vs. records | [02-real-effects-vs-records.md](02-real-effects-vs-records.md) | Pass with outlet gap (CERT-16) |
| 3 Best time to engage | [03-best-time-engage.md](03-best-time-engage.md) | Partial (CERT-15, CERT-14) |
| 4 Worst time and audit consequences | [04-worst-time-audit-consequences.md](04-worst-time-audit-consequences.md) | Partial (CERT-01, CERT-02) |
| 5 Booking, lead time, capacity | [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) | Partial (CERT-09, CERT-19) |
| 6 Pricing and reputation | [06-pricing-reputation.md](06-pricing-reputation.md) | Partial technically; economic Fail (CERT-10, CERT-11) |
| 7 Service quality and gates | [07-service-quality-gates.md](07-service-quality-gates.md) | Partial (CERT-01, CERT-02, CERT-09) |
| 8 Cancellation, penalties, failure modes | [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md) | Partial (CERT-12, CERT-13, CERT-18) |
| 9 Fields, herds, machines, staff | [09-fields-herds-machines-staff.md](09-fields-herds-machines-staff.md) | Pass with caveats (CERT-16) |
| 10 Settlement, ledger and NAV | [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) | Pass with caveat (CERT-07) |
| 11 Standing and reputation | [11-standing-reputation.md](11-standing-reputation.md) | Pass; standing-neutral flagged (CERT-17) |
| 12 Profit and repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Not verifiable at runtime; economics not established (CERT-10, CERT-11, CERT-12) |
| 13 Invariants, guards, 365-day durability | [13-invariants-guards-durability.md](13-invariants-guards-durability.md) | Not verifiable at runtime; source paths hold (CERT-19) |

Method and claim limits: [verification.md](verification.md).

## Evidence classes

- **source-verified** - read directly in the current source tree; current status.
- **committed-artifact** - a checked-in test, catalog JSON, generated tool
  reference or changelog entry; dated evidence, not proof that today's source
  behaves identically.
- **runtime-probed** - none in this audit.
- **historical** - prior audit notes or prompt annotations; context only.

Output path: `prompt_results/entity-readiness/contractors/certification-auditor/`.
