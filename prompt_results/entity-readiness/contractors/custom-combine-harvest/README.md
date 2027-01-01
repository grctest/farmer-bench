# Prompt: The custom-combine harvest contractor (FarmBench individual-entity audit)

Audit of `prompts/plan-prompt/contractors-01-custom-combine-harvest.md`, re-derived from the current tree on 2026-12-28.

## Verdict

**Fully functional (post-remediation, 2026-12-31)** — the `combine_harvest`
service is real, reachable through `hire_contractor` (immediate and booked),
charges the published `contractor_expense` once, harvests a mature stand
through `applyCropWorkOrderCompletion`, and now enforces the same harvest
boundary gates, combine loss/dock physics and grain-storage gate on both the
immediate and booked-Night paths. All nine findings (CH-01…CH-09) have been
implemented and verified; see the Implementation status section in
[findings-and-fixes.md](findings-and-fixes.md).

- **Technical support:** `combine_harvest` is exposed once, provider-visible,
  phase `M/A/E`; the core capacity/rate/reputation/penalty/settlement loop is
  wired end to end and the previously open parity/observation/storage defects
  are closed. Observation capacity now agrees with the live booking gate, and
  `get_shared_market` reports one consistent capacity per week.
- **Economic result:** not established. No fixed-seed 365-day dispatcher run was
  executed (only the one-day probes under `probes/`); neither the 3500¢/acre
  reference rate nor the existing unit suite establishes the service's
  profitability. Economic claims below are source-derived only.

### Post-remediation probe snapshot (2026-12-31)

- `probes/probe-booked-vs-immediate.ts`: immediate and booked harvest both
  harvest `7288` bu on the same mature corn stand; untrafficable field defers
  booked (`bookedStandAfter: "mature"`, `bookedCashDelta: 0`); full bin blocks
  immediate with `BIN_FULL` and defers booked (`binFullNotices: 1`, no cash).
- `probes/probe-cch-audit.seed-cch-audit-01.ts`: observation week 0 and both
  `get_shared_market` blocks now agree at `45.45% / 12 crew-days / 3500c`.

The original 2026-12-28 audit evidence is preserved below.

## Evidence classes

Claims are `source-verified` against the current working tree unless explicitly marked
`runtime-probed`, `committed-artifact` or `historical`. Two fixed-seed probes (seed
`cch-audit-01`) are recorded under [probes/](probes/): discovery plus one booking/cancel
cycle, and a one-day immediate-vs-booked harvest comparison. **No 365-day dispatcher run
was performed**, so source-derived arithmetic proves possibilities (for example peak-week
pool starvation) and the probes prove the spot checks they exercise, not that the full
season succeeds.

## Runtime probe summary (seed `cch-audit-01`)

| Probe | Result |
|---|---|
| `probes/probe-cch-audit.seed-cch-audit-01.ts` | 8-week quote surface; `contractorSource: npc_arena`; observation 100% / 27 crew-days vs `get_machinery_status` 45.45% / 12; `get_shared_market` two-block disagreement; `CROP_NOT_MATURE`; booking locks 140000¢ with zero cash; cancel 35000¢ and standing 50 → 47; pool week 30 = 26; share week 30 = 0.706; rate curve 3500/4820/8650/8750. |
| `probes/probe-booked-vs-immediate.ts` | immediate 7401 bu vs booked 7552 bu on one mature corn stand; untrafficable field: immediate refused, booked settles; full bin: both settle; repeat Night pass idempotent (52→52, cash unchanged). |

## Stage verdicts

The table records the 2026-12-28 audit snapshot. After the 2026-12-31
remediation every defect called out in these stage verdicts (CH-01…CH-09) is
closed; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

| Stage | Verdict | Primary evidence |
|---|---|---|
| 1. Identity, service ID, discovery | Partially functional | Service ID/constants/tools/schema verified; `get_shared_market`'s two capacity blocks disagree (`CH-04`) |
| 2. Real effect vs record | Partially functional | Immediate harvest real; booked Night path skips gates/physics (`CH-01`, `CH-02`, `CH-05`, `CH-06`) |
| 3. Seasonal capacity windows | Partially functional | Pool/share/Gaussian verified; observation quotes miss NPC share and marker drawdown (`CH-03`) |
| 4. Booking, lead time, capacity | Partially functional | Field/phase/acres/crewDays/quote/refusal verified; bookable horizon is 8 weeks, not 9 (`CH-09`) |
| 5. Pricing, rate curve, reputation | Fully functional | 3500 × (1+1.5·share²), 2.5× ceiling, 0.8–1.2 capacity-only factor verified |
| 6. Quality and enabling gates | Partially functional | Immediate path gates verified; booked path loses `contractorCombine`, hand-labour, window/frost/trafficability |
| 7. Cancellation and failure modes | Fully functional | 25% forfeiture, −3 standing, payable fallback, structured refusal codes verified |
| 8. Fields, herds, machines, staff | Fully functional | Field-scoped, no owned-machine/operator use, no herd/hive damage |
| 9. Settlement, ledger, NAV | Fully functional | One `contractor_expense` debit, +2 once, inventory persists |
| 10. Standing and reputation | Fully functional | Persisted score drives capacity and is surfaced in observation/status |
| 11. Observation and next tool | Partially functional | Booking/stand/cost/score/enabling tools published; capacity view and year/seed drift (`CH-03`, `CH-07`) |
| 12. Profit, invariants, repeatability | Partially functional | Pool reseeding and invariants verified in source; no 365-day runtime or economics proof |

## Findings summary

| Id | Severity | Finding | Status (2026-12-31) |
|---|---|---|---|
| CH-01 | High | Booked Night harvest skips the shared harvest boundary gates (`harvestGateOutcome`/`workWindowBlock`) | Implemented and verified |
| CH-02 | Medium | Booked Night harvest omits `contractorCombine`, dropping combine loss/dock parity | Implemented and verified |
| CH-03 | Medium | Observation capacity ignores NPC arena share, immediate-hire markers and booking `yearIndex` | Implemented and verified |
| CH-04 | Medium | `get_shared_market` reports two disagreeing capacities in one response | Implemented and verified |
| CH-05 | Medium | Immediate and booked contractor harvest bypass the `BIN_FULL` storage gate | Implemented and verified |
| CH-06 | Low | Booked settlement persists no completed work order | Implemented and verified |
| CH-07 | Low | Observation falls back to the `farmbench` seed where callers omit the run seed | Implemented and verified |
| CH-08 | Low | `CONTRACTOR_SERVICES` duplicates the exported `CONTRACTOR_SERVICE_IDS` list | Implemented and verified |
| CH-09 | Low | The bookable horizon is 8 weeks, not the 9 weeks stated in the prompt | Implemented and verified |

## Report contents

- [verification.md](verification.md) — anchors, evidence matrix, re-verification method
- [findings-and-fixes.md](findings-and-fixes.md) — every finding with fix and regression scenarios
- [01-identity-discovery.md](01-identity-discovery.md)
- [02-real-effect-vs-record.md](02-real-effect-vs-record.md)
- [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md)
- [04-booking-lead-time-capacity.md](04-booking-lead-time-capacity.md)
- [05-pricing-rate-reputation.md](05-pricing-rate-reputation.md)
- [06-quality-enabling-gates.md](06-quality-enabling-gates.md)
- [07-cancellation-penalties.md](07-cancellation-penalties.md)
- [08-fields-herds-machines-staff.md](08-fields-herds-machines-staff.md)
- [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md)
- [10-standing-reputation.md](10-standing-reputation.md)
- [11-observation-next-tool.md](11-observation-next-tool.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)
- [probes/](probes/) — `probe-cch-audit.seed-cch-audit-01.ts` and `probe-booked-vs-immediate.ts` with their `.out` outputs

## Fixed-seed persona and horizon (used by the probes)

- Seed: `cch-audit-01`; ruleset: default `createRun` config; opening scenario:
  `createRun({ seed: 'cch-audit-01' })` (fresh 365-day crop year, week 30 in March);
  horizons probed: day 1 (discovery), day 100 (booking/cancel), day 150 (immediate vs
  booked settlement on an injected mature corn stand).
- What was recorded: `get_machinery_status`, `get_shared_market`, observation
  `contractor.quotes.combineHarvest`, `hire_contractor` (copy of the committed test's
  mature-stand fixture), `cancel_contractor_booking`, `settleDueContractorBookings`, and
  the resulting ledger/cash/standing deltas.
- Not recorded: a 365-day run, `scoreFarmRun` terminal NAV, a live model provider, and
  `bun test`.

## Scope guardrails

Only the `combine_harvest` service and the field/crop/machine/worker/buyer seams it depends on are in scope. Other custom-hire services (`spraying`, `hauling`, `tiling`, `baling`, `trucking`, `till`, `plant`, `drill`) were inspected only where they share capacity/pricing/settlement code. Owned-combine work orders, elevator haul booking and grain marketing were not audited.

No source, test, catalog, configuration or `lat.md/` file was modified by this audit.
