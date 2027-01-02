# The food bank — FarmBench individual-entity audit

Static audit report for `prompts/plan-prompt/workers-15-food-bank.md`.
Re-derived from current source on 2026-12-30; implementation status re-verified
2027-01-02.

## Outcome

**Overall verdict: Functional.** All 12 findings (2 High, 4 Medium, 6 Low)
are implemented and verified by targeted runtime tests; nothing is left
partially implemented or blocked. See `findings-and-fixes.md` "Implementation
status" and `verification.md` for the command list.

- **Technical support: Functional.** The food-bank loop is wired end to end
  (catalog identity, `donate`, shared safety/traceability/crop-quality gate,
  replay guard, daily intake cap, Night reset, standing/reputation, NAV
  neutralisation), and the held-lot dispatcher seam, `product_id` alias,
  reservation guard, bounded receipts, phase code, disposal refusal,
  observation alert and clamped standing gain are all enforced.
- **Economic result: Not established.** No fixed-seed 365-day run was executed;
  source analysis shows no cash/receivable mint and no NAV credit from a
  donation.
- **Runtime:** targeted `bun test` runs on the food-bank acceptance suite and
  related suites; no live provider.

*(Audit-time verdict 2026-12-30, preserved: **Partially functional** — the two
High defects and four Medium gaps listed below then remained open.)*

## Findings summary

| ID | Severity | Summary | Status |
|---|---|---|---|
| FB-H1 | High | `RESIDUE_HOLD_ACTIVE` is unregistered → a held-lot donation is a `HARNESS_ERROR` at the dispatcher | Implemented and verified |
| FB-H2 | High | Donation does not re-run the crop-quality refusal (`DON`, severe moisture); `withPersistedRefusalReason` has no caller | Implemented and verified |
| FB-M1 | Medium | `donate` ignores the schema-admitted `product_id`/`productId` alias and can fall into the cash branch | Implemented and verified |
| FB-M2 | Medium | A lot reserved for a pending haul or crop-share settlement can be donated | Implemented and verified |
| FB-M3 | Medium | Donation receipts grow without bound and can trip the 10,000 invariant | Implemented and verified |
| FB-M4 | Medium | A caller product label can disagree with the resolved lot | Implemented and verified |
| FB-L1 | Low | The donation phase lock reports `INTAKE_CAPACITY_EXCEEDED` | Implemented and verified |
| FB-L2 | Low | A quality-refused fruit/flower disposal returns `OK` | Implemented and verified |
| FB-L3 | Low | Committed FB-01..FB-09 tests omit the required `actingAs` helper arg | Implemented and verified |
| FB-L4 | Low | No alert/opportunity points the agent at `donate` | Implemented and verified |
| FB-L5 | Low | Receipt `standingGain` can overstate the clamped delta at 100 | Implemented and verified |
| FB-L6 | Low | `pricedStanding` readout disagrees with scoring below standing 50 | Implemented and verified |

Verified-correct boundaries: identity and placement, counterparty
classification, safety-gate composition, replay guard, daily cap/phase window,
cash/non-cash separation, donated-standing NAV neutralisation, no settlement
ticket for a donation, and receipt durability.

## Report contents

Stage documents (section 3):

- [01-identity-and-reachability.md](01-identity-and-reachability.md)
- [02-conditions-and-assignment.md](02-conditions-and-assignment.md)
- [03-standing-and-reputation.md](03-standing-and-reputation.md)
- [04-scheduling-and-capacity.md](04-scheduling-and-capacity.md)
- [05-assignment-and-delegation.md](05-assignment-and-delegation.md)
- [06-no-cash-only-standing.md](06-no-cash-only-standing.md)
- [07-safety-and-traceability.md](07-safety-and-traceability.md)
- [08-performance-and-autonomy.md](08-performance-and-autonomy.md)
- [09-unsellable-but-sound.md](09-unsellable-but-sound.md)
- [10-sale-channel-interaction.md](10-sale-channel-interaction.md)
- [11-failure-modes.md](11-failure-modes.md)
- [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md)
- [13-record-durability.md](13-record-durability.md)

Readiness gates:

- [01-exposed.md](01-exposed.md)
- [02-reachable.md](02-reachable.md)
- [03-executed.md](03-executed.md)
- [04-effective.md](04-effective.md)
- [05-observable-recoverable.md](05-observable-recoverable.md)
- [06-settled-durable.md](06-settled-durable.md)
- [07-repeatable-economical.md](07-repeatable-economical.md)

Supporting:

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Source-first: current `src/` and non-test `lat.md/` were read before any
  prior report. Prior reports were not used to establish status.
- Evidence classes: `source-verified`, `committed-artifact`; no
  `runtime-probed` claims.
- Fixed probe design recorded (not executed) in
  [verification.md](verification.md): seed `workers-food-bank`, `standard`
  ruleset, default opening scenario, 365-day horizon.
- The 2026-12-30 audit itself made no file change. The 2027-01-02
  implementation pass modified the shared engine/tool/tests/lat.md files
  listed in `findings-and-fixes.md` "Implementation status". `prior/` and
  `probes/` (absent here) were left untouched.
