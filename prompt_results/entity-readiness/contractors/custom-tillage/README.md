# The custom tillage contractor (FarmBench individual-entity audit)

Static, source-first audit of the `till` custom-hire service ("Custom tillage") for
`prompts/plan-prompt/contractors-07-custom-tillage.md`. Re-derived from the current
`src/farmbench` tree and `lat.md` on 2026-12-28; implementation status appended
2026-12-31.

## Overall verdict

**Implemented and verified**

All seven findings from the 2026-12-28 audit are fixed in the current tree and
covered by targeted regressions. The published contractor quote now equals the
charged rate on every read surface (F-01); contractor `till` stamps the
prepared-seedbed seam through `applyFieldOperationCompletion` (F-02) and obeys
the outdoor work-window gate (F-03); booked crew-days remain drawn down after
settlement (F-04); the trafficability gate is tile-aware (F-05); `get_shared_market`
uses the same own-booking authority as the contractor tools (F-06); and the
nine-week booking horizon matches the prompt and the eight-week quote surface
(F-07). The mandatory checks are recorded in
[verification.md](verification.md) and the per-finding implementation notes are in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

### Audit-time findings (2026-12-28, pre-fix)

The original audit classified the service as partially functional: it was
exposed once, reachable, booked through a state-derived quote, and it completed a
real `till` field operation through
`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (residue,
compaction, organic matter, weed seedbank, phosphorus stratification, failed-stand
clearing and lime incorporation) with one `contractor_expense` posting and a
persisted ±standing delta. The material gaps then recorded were: published quote
vs charged rate (F-01), missing prepared-seedbed seam (F-02), bypassed outdoor
work-window gate (F-03), booked crew-days returning to the weekly pool (F-04),
raw-soil trafficability disagreement (F-05), `get_shared_market` own-booking
mismatch (F-06), and the eight-week/nine-week horizon mismatch (F-07).

- **Technical support:** source-verified end-to-end loop present; all seven gaps
  now implemented and verified by targeted tests.
- **Economic result:** not established. A fixed-seed 365-day season was not
  re-probed; source arithmetic gives the 2500–6250¢/acre band with the seedbed
  establishment credit now reachable from a contractor till. Generic reference
  profitability is not evidence for this entity.

## Evidence context

| Item | Value |
|---|---|
| Seed | `contractors-custom-tillage` (README-level reference seed; all audit claims are source-derived) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Difficulty | `standard` |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` with the loaded catalog bundle |
| Horizon | 365 days / 1460 ticks |
| Runtime status | **Audit-time:** not re-probed. **Post-fix (2026-12-31):** targeted `bun test` regressions pass (CT-01…CT-23 and `tests/contractor-quote.test.ts`); see [verification.md](verification.md). |

Evidence classes used: `source-verified` (all stage claims), `committed-artifact`
(not used for current status), `runtime-probed` (none), `historical` (prior report
placeholders only; not relied on).

## Findings

| ID | Severity | Title | Status |
|---|---|---|---|
| F-01 | High | Published contractor quote diverges from the rate actually charged | Implemented and verified |
| F-02 | Medium | Contractor `till` never stamps the prepared-seedbed seam | Implemented and verified |
| F-03 | Medium | Contractor `till` bypasses the outdoor work-window gate | Implemented and verified |
| F-04 | Medium | Booked crew-days return to the weekly pool on settlement | Implemented and verified |
| F-05 | Medium | Contract till trafficability uses raw soil, disagreeing with tile-aware field state | Implemented and verified |
| F-06 | Medium | `get_shared_market` own-booking capacity differs from the contractor tools | Implemented and verified |
| F-07 | Low | Prompt says 9-week scan via `nextWeekWithCapacity`; code/tests implement an 8-week horizon | Implemented and verified |

Full detail, root causes, exact fixes and positive/negative regression scenarios are
in [findings-and-fixes.md](findings-and-fixes.md). Post-fix implementation notes
are appended as [Implementation status](findings-and-fixes.md#implementation-status-2026-12-31).

## Stage verdicts

| # | Stage | Verdict |
|---|---|---|
| 01 | Identity, service ID and discovery | Fully functional (implemented and verified) |
| 02 | Effect versus record | Fully functional (seedbed seam implemented and verified) |
| 03 | Seasonal capacity windows | Fully functional (quote/charge and trafficability parity verified) |
| 04 | Booking, lead time and capacity | Fully functional (capacity retention on settlement verified) |
| 05 | Pricing, rate curve and reputation | Fully functional (quote/charge parity verified) |
| 06 | Quality of service and enabling-tool gates | Fully functional (outdoor work-window gate verified) |
| 07 | Cancellation, penalties and failure modes | Fully functional (source-verified) |
| 08 | Fields, herds, machines and staff | Fully functional (tile-aware trafficability verified) |
| 09 | Settlement, ledger and NAV | Fully functional (source-verified) |
| 10 | Standing and reputation consequences | Fully functional (published rate parity verified) |
| 11 | Observation and next enabling tool | Fully functional (shared-market parity verified) |
| 12 | Profit, invariants and repeatability | Technical loop verified; economic profitability not established |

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
