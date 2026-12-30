# The custom tillage contractor (FarmBench individual-entity audit)

Static, source-first audit of the `till` custom-hire service ("Custom tillage") for
`prompts/plan-prompt/contractors-07-custom-tillage.md`. Re-derived from the current
`src/farmbench` tree and `lat.md` on 2026-12-28.

## Overall verdict

**Partially functional**

The service is exposed once, reachable, booked through a state-derived quote, and
it completes a real `till` field operation through
`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (residue,
compaction, organic matter, weed seedbank, phosphorus stratification, failed-stand
clearing and lime incorporation) with one `contractor_expense` posting and a
persisted ±standing delta. However, the current source has material gaps in the
round-trip contract: the published quote differs from the charged rate whenever
contractor standing is not 50 or the farm already holds crew-days in that week
(F-01); a contractor till never stamps the prepared-seedbed seam (F-02); the
outdoor work-window gate is bypassed for till (F-03); booked crew-days return to
the weekly pool on settlement (F-04); the trafficability gate disagrees with the
published tile-aware field flag (F-05); and `get_shared_market` computes own
bookings differently from the contractor tools (F-06).

- **Technical support:** source-verified end-to-end loop present, with the defects
  above. No runtime probe was performed, so dispatcher success is not claimed.
- **Economic result:** not established. Source arithmetic gives the 2500–6250¢/acre
  band and shows the missing seedbed establishment credit (F-02), but no fixed-seed
  365-day season was re-probed. Generic reference profitability is not evidence for
  this entity.

## Evidence context

| Item | Value |
|---|---|
| Seed | `contractors-custom-tillage` (README-level reference seed; all audit claims are source-derived) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Difficulty | `standard` |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` with the loaded catalog bundle |
| Horizon | 365 days / 1460 ticks |
| Runtime status | **Not re-probed.** No public-dispatcher probe was executed (no operator authorization). |

Evidence classes used: `source-verified` (all stage claims), `committed-artifact`
(not used for current status), `runtime-probed` (none), `historical` (prior report
placeholders only; not relied on).

## Findings

| ID | Severity | Title |
|---|---|---|
| F-01 | High | Published contractor quote diverges from the rate actually charged |
| F-02 | Medium | Contractor `till` never stamps the prepared-seedbed seam |
| F-03 | Medium | Contractor `till` bypasses the outdoor work-window gate |
| F-04 | Medium | Booked crew-days return to the weekly pool on settlement |
| F-05 | Medium | Contract till trafficability uses raw soil, disagreeing with tile-aware field state |
| F-06 | Medium | `get_shared_market` own-booking capacity differs from the contractor tools |
| F-07 | Low | Prompt says 9-week scan via `nextWeekWithCapacity`; code/tests implement an 8-week horizon |

Full detail, root causes, exact fixes and positive/negative regression scenarios are
in [findings-and-fixes.md](findings-and-fixes.md).

## Stage verdicts

| # | Stage | Verdict |
|---|---|---|
| 01 | Identity, service ID and discovery | Fully functional (source-verified) |
| 02 | Effect versus record | Partially functional (seedbed seam missing) |
| 03 | Seasonal capacity windows | Partially functional (quote/charge and trafficability parity) |
| 04 | Booking, lead time and capacity | Partially functional (capacity release on settlement) |
| 05 | Pricing, rate curve and reputation | Partially functional (quote/charge divergence) |
| 06 | Quality of service and enabling-tool gates | Partially functional (work-window bypass) |
| 07 | Cancellation, penalties and failure modes | Fully functional (source-verified) |
| 08 | Fields, herds, machines and staff | Partially functional (trafficability parity) |
| 09 | Settlement, ledger and NAV | Fully functional (source-verified) |
| 10 | Standing and reputation consequences | Partially functional (published rate parity) |
| 11 | Observation and next enabling tool | Partially functional (shared-market parity) |
| 12 | Profit, invariants and repeatability | Not verifiable economically; technical loop source-verified |

## Report contents

- [verification.md](verification.md) — method, anchors, arithmetic, what was not verified
- [findings-and-fixes.md](findings-and-fixes.md) — F-01 … F-07 with fixes and regressions
- [01-identity-discovery.md](01-identity-discovery.md)
- [02-effect-vs-record.md](02-effect-vs-record.md)
- [03-seasonal-capacity.md](03-seasonal-capacity.md)
- [04-booking-lead-time.md](04-booking-lead-time.md)
- [05-pricing-reputation.md](05-pricing-reputation.md)
- [06-quality-enabling-gates.md](06-quality-enabling-gates.md)
- [07-cancellation-failure-modes.md](07-cancellation-failure-modes.md)
- [08-field-herd-machine-staff.md](08-field-herd-machine-staff.md)
- [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md)
- [10-standing-reputation.md](10-standing-reputation.md)
- [11-observation-next-tool.md](11-observation-next-tool.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Scope guardrails honoured

Only the `till` custom-hire service and the systems it depends on are audited. The
`tiling` drainage installation, `plant`, `drill`, `combine_harvest`, `spraying`,
`hauling`, `baling` and `trucking` services are discussed only to confirm the `till`
contract is distinct. No source, test, catalog, configuration or `lat.md` file was
modified.
