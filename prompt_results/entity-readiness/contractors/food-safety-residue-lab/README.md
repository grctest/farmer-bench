# Food-safety residue lab — individual-entity audit (re-run against current source)

## Verdict

- Overall: **Fully functional**
- Technical support: **Source-verified core loop: registered residue-lab tools are live, runResidueTest can now return a positive antibiotic screen during withdrawal and posts the 30,000c fine from state (H-1 fixed), lots are idempotent, and withdrawal/traceability/apiary gates are enforced at sale. Only Low doc/helper drift remains; no runtime probe was performed.**
- Economic viability: **Not established from a run. Test fee and fine are state-derived and post once; no fixed-seed season valued a treated-animal case against a passing sale.**

This is a source-only audit of one narrow entity. No dispatcher probe, `bun test`, full check chain, or live model provider was run; runtime success is not claimed. Every stale finding was re-verified against current `src/`; resolved items are marked FIXED under [findings-and-fixes.md](findings-and-fixes.md).

## Persona / fixed parameters

| Parameter | Value |
|---|---|
| Seed | `1 (fixed; used only for source-level control-flow/arithmetic reasoning)` |
| Ruleset | `standard` |
| Opening scenario | canonical standard opening (CANONICAL_OPENING_ID) |
| Horizon | 365 days / 4 phases per day / 1,460 ticks |
| Runtime re-probe | Not authorized — not performed |

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-1-identity-discovery.md) | Three registered tools resolve once; the prompt's helper names are implementation authorities (L-1). | L-1 |
| 2 | [What it actually does versus what it only records](stage-2-effect-vs-record.md) | Test result gates every sale outlet and persists on the lot. | — |
| 3 | [Best time to engage](stage-3-best-time.md) | Withdrawal clocks are live and visible before a test is filed. | — |
| 4 | [Worst time to engage and consequences](stage-4-worst-time.md) | Positive screen rejects the lot and posts the 30,000c fine from state (H-1 fixed). | — |
| 5 | [Booking, lead time and capacity](stage-5-booking-capacity.md) | Tests are idempotent by lot with integer withdrawal clocks. | — |
| 6 | [Pricing and reputation](stage-6-pricing-reputation.md) | Fee/fine are rule-derived; caller fineCents is ignored; standing cannot override a screen. | — |
| 7 | [Service quality and gates](stage-7-quality-gates.md) | Outcome reads real treatment and lineage state; apiary and traceability gates fire. | — |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-failure.md) | Recovery paths exist; cancel_residue_test is a read-only no-op on completed screens (L-3). | L-3 |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-interactions.md) | Testing touches lots and sale channels, not work orders or machine capacity. | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-nav.md) | Fee and fine post once and survive a tick and year boundary. | — |
| 11 | [Standing and reputation](stage-11-standing-reputation.md) | Standing-neutral; a failed test does not improve standing. | — |
| 12 | [Profit and repeatability](stage-12-profit-repeatability.md) | A second cycle respects withdrawal memory; economic value not proven from source. | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-365d.md) | Residue invariants hold at the seam; no 365-day run executed (source-only). | — |

## Findings index (current, after re-verification)

| ID | Severity | Stages | Finding |
|---|---|---|---|
| L-1 | Low | 1 | Prompt cites residueTestRequired/residueTestOutcome as exposed tools; they are engine helpers |
| L-3 | Low | 8 | cancel_residue_test cannot cancel a pending test because tests are synchronous |

## Now-fixed items (stale findings resolved in current source)

| Prior ID | Status | Evidence |
|---|---|---|
| H-1 | Agent-invocable residue test could not produce a positive screen and zeroed the fine — FIXED | source-verified — `tools/registry/food-safety-residue-lab.ts#runResidueTest` now computes `withdrawalActive` (:103-108) and passes it to `residueTestOutcome` (:128-135), so the 0.65 withdrawal risk can yield a RESIDUE outcome; it persists `fineCents: result.fineCents` (:142) and posts a once-per-lot 30,000c fine through the ledger (:168-201), with `fineCents` in `ignoredResultArgs` (:29). The engine constants RESIDUE_TEST_FEE_CENTS=1_500 and RESIDUE_TEST_FINE_CENTS=30_000 remain state-derived. |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and positive/negative regression scenarios, and [verification.md](verification.md) for method, sources read and evidence labels.
