# Crop consultant / agronomist specialist (`agronomist`) — FarmBench individual-entity audit

Audit of the hireable Crop consultant specialist ("Agronomist") described by
`prompts/plan-prompt/contractors-11-crop-consultant-agronomist.md`, and of the
`crop_consultant` information source that sells the same advice.

- Re-derived from current source on **2026-12-28** (`src/`, `lat.md/`).
- Fixed probe frame (recorded for reproducibility, **not executed**):
  seed `contractors-crop-consultant-agronomist`, ruleset `standard`, opening
  scenario `buildStartingState(loadCatalogBundle())` (40-acre starting lease,
  `home_place_40`), horizon 365 days / 1,460 ticks.
- Evidence classes used: **source-verified** (all claims here),
  **committed-artifact** (none used for status), **runtime-probed** (none this
  pass), **historical** (none used for status).
- No `bun test`, full check chain or live provider was run. Runtime behaviour is
  **not re-probed**.

## Verdict

**Fully functional (technical support, post-remediation 2026-12-31)** — the
agronomist's identity, 15,000¢ fee, 3-day lag, 0.86/0.12 band, declared conflict,
`crop` scope, 24/6 annual budget, 12-character brief gate, `consult.reliability`
reply stream, `CONSULT_REPLY_READY` notice, bounded suggestion set,
conflict-driven `seek_second_opinion`, ledger posting, standing movement,
observation alerts and the `crop_consultant` information source all resolve in
source and are wired end to end. All seven findings from the original audit
(AGRO-01, AGRO-02 Medium; AGRO-03..AGRO-07 Low) are now implemented and
verified by targeted runtime tests: the cleared second opinion names a callable
next tool, the free second opinion charges owner hours and respects its 3-day
delivery lag without daily re-roll, the standing readout is fixed-fee-consistent,
the pre-rewrite advice intent survives clearance, the spray hold is field-scoped
when requested, the duplicate-brief rejection publishes its retry day, and the
alias test asserts routing. See `findings-and-fixes.md` "Implementation status".

- **Technical support:** Fully functional. The consult tool, schema,
  availability, Night resolver, observation alerts and notices, ledger, NAV and
  invariants all resolve in source; AGRO-01..AGRO-07 are implemented and
  verified.
- **Economic result:** Not probed. Source-derived reconciliation is in
  `13-profit-invariants-repeatability.md`: at most 6 agronomist consults/year
  (90,000¢ cap), 15,000¢ per consult = 375¢/acre on the 40-acre starting lease.
  Neither the fee nor one seed establishes entity profitability.

Original audit evidence below is retained unchanged; the post-remediation
implementation status is appended to `findings-and-fixes.md` and
`verification.md`.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| AGRO-01 | Medium | After `resolve_second_opinion` clears, `consultEnablingTool` still names `resolve_second_opinion` (which then returns `PRECONDITION_FAILED`) and the `advice` alert still says `seek_second_opinion` |
| AGRO-02 | Medium | `resolveSecondOpinion` draws from the `extension_bulletin` source (3-day lag, 0.25 owner-hours) but charges neither time nor attention and re-rolls daily until cleared |
| AGRO-03 | Low | `cropConsultantStanding().price`/`.terms` are published but never applied to the 15,000¢ fee; `COUNTERPARTY.cropConsultant` is written but never read |
| AGRO-04 | Low | The conflict conversion makes fresh agronomist `treat`/`change_plan` replies unreachable, so the `treat`→`spray_field` / `change_plan`→`record_crop_plan` enabling hints and the `conflictHold` spray gate only apply to legacy/synthetic records |
| AGRO-05 | Low | The crop-consult spray gate is farm-wide, not field-scoped: a consult about one field holds a spray on any field |
| AGRO-06 | Low | The 90-day duplicate-brief window rejects a paid re-ask of the identical brief after a failed or stale reply |
| AGRO-07 | Low | Entity-readiness test `AGRO-006` expects alias object identity with the canonical tool; current source returns a distinct provider-visible alias entry (`test drift`) |

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 15 checked, 0 missing |
| Additional wired symbols | 11 checked, 0 missing |
| Cited source files | 20 checked, 0 missing |
| `lat.md` references | 17 checked, 0 unresolved |
| Runtime probes | 0 |
| Findings | 2 Medium, 5 Low |

## Report contents

- [verification.md](verification.md) — anchor resolution, source/test drift, method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions
- [01-identity-discovery.md](01-identity-discovery.md) — specialist ID, catalog, aliases and tool exposure
- [02-records-vs-does.md](02-records-vs-does.md) — advice record vs. real crop state changes
- [03-timing-lag-scouting.md](03-timing-lag-scouting.md) — 3-day lag, reply timing, scouting windows
- [04-booking-lead-time-capacity.md](04-booking-lead-time-capacity.md) — brief gate, 24/6 annual caps, queueing
- [05-pricing-rate-curves-reputation.md](05-pricing-rate-curves-reputation.md) — fee, accuracy/bias, brief quality, standing
- [06-quality-service-enabling-gates.md](06-quality-service-enabling-gates.md) — topic scope, conflict disclosure, label/PHI/REI gates
- [07-cancellation-penalties-failure-modes.md](07-cancellation-penalties-failure-modes.md) — refusals, cancellation, conflict/low-confidence paths
- [08-interaction-fields-crops-machines-staff.md](08-interaction-fields-crops-machines-staff.md) — spray/plan/scout reach, sprayer and operator gates
- [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md) — `professional_fees`, cash, NAV and durability
- [10-standing-reputation.md](10-standing-reputation.md) — `COUNTERPARTY.agronomist`/`crop_consultant` persistence
- [11-observation-next-enabling-tool.md](11-observation-next-enabling-tool.md) — observation, alerts, `CONSULT_REPLY_READY`, next tools
- [12-information-source-duality.md](12-information-source-duality.md) — specialist vs `crop_consultant` source
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md) — season reconciliation, invariants, repeatability

## Method

- Every stage follows the same trace: public tool/action and schema →
  registration/availability → handler and engine mutation → Night/scheduler
  caller → persisted state and invariants → observation/alert → ledger/NAV →
  exact source symbol → evidence class.
- `lat.md` docs read for this audit: `README.md`, `CHANGELOG.md`,
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `lat.md/lat.md`, `lat.md/information-programs.md`,
  `lat.md/precision-agronomy.md`, `lat.md/crop-operations.md`,
  `lat.md/nutrient-herd-detail.md`, `lat.md/crops.md`, `lat.md/weather.md`,
  `lat.md/finance.md`, `lat.md/finance-night.md`,
  `lat.md/community-welfare.md`, `lat.md/tool-domains.md`,
  `lat.md/scheduler.md`, `lat.md/providers.md`.
- The original audit pass modified no source, test, catalog, config or
  `lat.md/` file; `prior/` and `probes/` (absent) were left untouched. The
  post-remediation implementation changes are listed in
  `findings-and-fixes.md` "Implementation status".
