# Execution plan: from C to A+

This is the de-duplicated order of attack for every concern raised across the corpus. It is
organised by **root cause**, not by entity, so one workstream closes many reports at once.

## 1. What "A+" means (measurable exit criteria)

A+ is not "no Low findings". It is:

1. **No open Critical** of either class (crash/state-corruption or money-mint), and no High that
   represents an advertised-but-dead capability.
2. **Invariants hold for a 3-year fixed-seed run** with every domain active (crops, livestock,
   energy, finance, spatial, labour), including two year boundaries and one save/reload.
3. **One authority per datum.** A written registry lists the single owner for: lot price, kWh,
   grade, moisture, capacity, liability, and cash. Every outlet reads the owner.
4. **Every advertised action is reachable and consequential**, and every rejection is specific,
   non-destructive and names the `enablingTool`.
5. **Every declared schema argument is honoured or explicitly rejected** (no silent ignores).
6. **Every settlement posting is exactly-once** and reconciles to the ledger; deleting state
   reverses its postings or refuses.
7. **The determinism guard holds**: no `Math.random()`/`Date.now()` in engine code.

## 2. Operating principles

- **P1 - Authority registry first.** Before code, write `docs/authorities.md`: datum -> owner
  symbol -> consumers. Every "duplicated price authority" or "two sensors" finding is resolved by
  pointing at this file.
- **P2 - Canonical issue IDs.** Each root cause gets one ID (`ROOT-HARVEST-SETTLE`,
  `ROOT-LAND-DEBT`, ...). Entity reports link to it. This is what stops 700 tickets.
- **P3 - Never fix one consumer by moving a shared constant.** The heat-dome finding is the
  warning: `HEAT_DOME_REQUIRED_HOT_DAYS` is consumed by both event arming and crop damage.
- **P4 - Prefer persisted truth over caller input**, and return an explicit `ignoredArgs` list
  when input is deliberately unused.
- **P5 - Pay or accrue.** If cash cannot cover a charge, post the remainder to a payable; never
  silently truncate.
- **P6 - Test both directions.** Every fix carries a positive regression (the intended effect)
  and a negative one (no double-post / no mint / no crash on replay).

## 3. Phases and workstreams

### Phase 0 - Evidence and foundations (blocks everything)

| ID | Workstream | Closes / enables | Gate |
|---|---|---|---|
| W0.1 | Deterministic regression harness: golden seeds, invariant runner, replay, save/reload, 3-year run | Many "not re-probed" findings become testable | Harness runs green on current source |
| W0.2 | Authority registry (`docs/authorities.md`) | RC5, RC7, RC9, RC10, conflicts 1-9 | Every datum has exactly one named owner |
| W0.3 | Canonical issue registry mapping entity findings to root IDs | De-duplication | Every Critical/High maps to a root ID |
| W0.4 | Lint guardrails: no `throw` in handlers, no `Math.random`/`Date.now` in engine, no bare casts in handlers | RC3, RC8 | Rules enforced in CI |

### Phase 1 - Money integrity (highest risk, do first)

| ID | Workstream | Representative findings | Gate |
|---|---|---|---|
| W1.1 | Once-key convergence: all settlements through `postLedgerOnce` with stable domain keys | `F57-01`, `F100-03`, `F10-01`, `F-69-1`, energy `ALREADY_SETTLED` divergence | No repeatable cash increase under replay; every settlement key is stable across days |
| W1.2 | Cancel/delete must reverse or refuse | pollination deposit, any action that deletes posted state | Deleting a contract reverses its postings or is refused |
| W1.3 | Evidence-gated payouts | prevented planting (`F-69-1`), insurance total-loss (`INS-03`), disaster aid | Payout requires persisted qualifying evidence; planted/harvested acres cannot be claimed |
| W1.4 | Loan lifecycle: register `TermLoanState` on financed buy, amortize, retire on sale | `HP-01`, `HQ-01`, `RB-01` | Invariant `ledger term_loan == sum(termLoans)` holds after buy and after sale |
| W1.5 | NAV marks: cap at amount paid, include liabilities once, reconcile auction reserve with catalog value | `HQ-04`, `RB-04`, decommission NAV, energy NAV | Winning an auction produces no instantaneous NAV jump |
| W1.6 | Distress gates: fix the inverted microloan predicate | `EM-01` | Distressed farm can draw; solvent farm is refused |

### Phase 2 - Crash and invariant hardening

| ID | Workstream | Representative findings | Gate |
|---|---|---|---|
| W2.1 | Handler exceptions become envelopes | 27 `throw` sites | Fuzz: no tool call raises |
| W2.2 | Unique/allocated IDs: year-scoped lot IDs via persisted high-water sequence | `SBA-02` | Two seasons of the same crop cannot collide |
| W2.3 | Persisted-state invariants: store effective values, not design values | `PIT-01`, `LAG-01`, `MP-01` | MMP filing with herd-expanded AU passes invariants |
| W2.4 | Invariant coverage for every lifecycle in Phase 1 | term loans, liens, approvals | New invariants fail a seeded corrupt state |

### Phase 3 - Settlement authority unification

| ID | Workstream | Representative findings | Gate |
|---|---|---|---|
| W3.1 | Shared harvest settlement helper used by whole-field and zoned paths (moisture, grade, sprout, DON, combine loss, straw, nutrient export, storage quality, contract factor) | `WW-C02`, `WW-C01`, `SBA-01`, `CAN-01`, `SUF-01`, `F10-01` | A wet harvest, a bad combine setting and a well-timed fungicide settle differently on zones and on whole fields, by the same rules |
| W3.2 | Single lot-price reader enforced at all outlets | `settledLotPriceCents` cluster (8 High) | Every outlet returns the same base price for one lot; adjustments are catalog-backed stages |
| W3.3 | Energy lifecycle: one kWh authority, contract floor/export share, decommission book/discharge, settlement once | solar/wind/biogas/seams energy reports | A metered site settles once per year; decommission is booked and discharged once; NAV includes it once |
| W3.4 | Flower special case as an injected quality overlay, not a forked harvest path | flower vs grain zoned findings | Flower and grain both pass W3.1 tests |

### Phase 4 - Schema honesty and observation contract

| ID | Workstream | Representative findings | Gate |
|---|---|---|---|
| W4.1 | `ignoredArgs` policy: honour or reject centrally | 429 source sites; 11 High | No tool silently ignores a declared argument |
| W4.2 | `enablingTool` on every rejection and prerequisite | `enablingTool` in 72 entities | A fuzz walk can always find the next tool from the error alone |
| W4.3 | Notice/deadline/opportunity visibility | notice cap, opportunity rotation (`OR-01`), stale observation | Every deadline and opportunity is visible before it expires; no persona-critical opportunity is starved |
| W4.4 | Per-crop heat thresholds separated from dome arming | conflict #1 | Dome frequency and crop damage test independently |

### Phase 5 - Capacity, storage and realism

| ID | Workstream | Representative findings | Gate |
|---|---|---|---|
| W5.1 | Capacity/scheduler arbitration: one binding owner, no double-booking, night passes | RC4 clusters | Shared capacity never exceeds its bound; queued work has an activation path |
| W5.2 | Storage quality cascade through outlets | RC2 clusters | Grain held wet decays, grades and prices consistently everywhere |
| W5.3 | Weather/agronomy calibration: hail background share, regime multipliers, frost chains | `S-01`, hail, frost | Spatial differentiation is real; no shared constant patched for one consumer |
| W5.4 | Livestock husbandry closure: ration, health, reproduction, welfare, manure | livestock families | Herd lifecycle invariants and profit reconcile |

### Phase 6 - Tail, documentation and repeatability

| ID | Workstream | Gate |
|---|---|---|
| W6.1 | Mediums by root cause, in batches | Each batch has a test and updates its root ID |
| W6.2 | Lows: stale symbol paths, schema/doc drift, `lat.md` alignment | `lat check` passes; no report cites a missing symbol |
| W6.3 | Re-run the cheapest probes on the A+ candidate and replace "not re-probed" with runtime evidence | Second full-corpus pass shows Critical=0, High=0 for core loops |

## 4. Dependency order (why this sequence)

```
W0.1/W0.2/W0.3/W0.4
        |
        v
W1.4 -> W1.5        W1.1 -> W1.2 -> W1.3 -> W1.6
        |                   |
        v                   v
W2.4 -> W2.2/W2.3   W2.1
        |
        v
W3.1 -> W3.2 -> W3.3 -> W3.4
        |
        v
W4.1 -> W4.2 -> W4.3 -> W4.4
        |
        v
W5.1 -> W5.2 -> W5.3 -> W5.4
        |
        v
W6.1 -> W6.2 -> W6.3
```

- Term-loan lifecycle (W1.4) must precede NAV (W1.5), or NAV will be fixed against a wrong debt number.
- Once-keys (W1.1) must precede evidence gates (W1.3), or a gated payout can still be repeated.
- Invariant coverage (W2.4) must precede settlement unification (W3), or the new authority has no guard.
- Authority registry (W0.2) must precede every "duplicated authority" fix.

## 5. Merge gates (apply to every workstream)

1. Unit test for the changed function.
2. Positive + negative regression from the originating report.
3. Invariant run on a fixed seed for one year, plus the 3-year run for Phase 1/3 changes.
4. Ledger reconciliation: sum of postings equals cash plus payables (no mint).
5. Replay: same seed twice gives byte-identical state.
6. Update the authority registry and the root-issue ID.

## 6. Anti-regression rules

- Do **not** apply entity reports independently when they share a symbol; batch by root ID.
- Do **not** raise or lower a shared constant to satisfy one consumer.
- Do **not** add a second price/quantity computation to fix a discrepancy; route through the owner.
- Do **not** "fix" a finding by weakening an invariant; fix the producer or persist the effective value.
- Do **not** delete a guard because one report says it is unreachable until the reachability test exists.

## 7. Rough sizing

| Phase | Workstreams | Relative effort | Rationale |
|---|---|---|---|
| 0 | 4 | S | Docs + harness scaffolding |
| 1 | 6 | L | Cross-cutting ledger/lifecycle changes, needs invariants |
| 2 | 4 | M | Localised hardening |
| 3 | 4 | XL | Shared settlement helpers across crops/energy |
| 4 | 4 | L | Central schema and observation changes |
| 5 | 4 | XL | Realism breadth |
| 6 | 3 | L | Long tail |

Phases 0-2 deliver the highest risk reduction per unit effort; Phase 3 is the main quality jump;
Phase 5-6 are what turns "correct" into "convincing".

## 8. Mapping to the root causes

| Root cause | Workstreams |
|---|---|
| RC1 observation | W4.2, W4.3 |
| RC2 storage/quality | W5.2 |
| RC3 caller trust | W0.4, W4.1 |
| RC4 capacity/scheduler | W5.1 |
| RC5 price authority | W0.2, W3.2 |
| RC6 settlement once | W1.1, W1.2, W1.3 |
| RC7 NAV | W1.5 |
| RC8 invariant leakage | W0.4, W2.1, W2.3, W2.4 |
| RC9 energy lifecycle | W3.3 |
| RC10 land finance | W1.4 |

## 9. Implementation progress (this session)

| Workstream | Status | Evidence |
|---|---|---|
| W0.1 regression harness | partial | New focused suites under `tests/unit/.../enh-*.test.ts` (50 tests) |
| W1.1 once-keys | started | custom-hire now keys on persisted completion evidence; apiary deposit uses ledger once-keys |
| W1.2 cancel/delete reversal | started | pollination `cancel_contract` posts an exactly-once refund and accept refuses a re-deposit |
| W1.3 evidence-gated payouts | started | prevented planting requires unplanted/unharvested acres, persists acre/policy markers, re-checks at settlement |
| W1.4 loan lifecycle | started | financed `buy_land` registers a `TermLoanState`; `sell_land` retires it and nets the payoff |
| W1.5 NAV marks | started | auction win marks at amount paid; dads-place reserve reconciled to parcel value |
| W1.6 distress gates | done | emergency micro-loan now requires distress instead of rejecting it |
| W2.2 unique IDs | started | zone harvest lot ids are year-scoped |
| W2.3 persisted-state invariants | started | MMP filing records effective AU; handler RangeErrors became envelopes |
| W3.1 shared harvest settlement | started | zoned harvest now settles moisture, test weight, combine loss, storage quality, straw, nutrient export, sprout/DON, contract factor |
| W4.1 schema honesty | started | declared-schema tools are alias-expanded for validation (fixes a core `buy_land` rejection) |
| W4.4 heat thresholds | started | dome arming (5 hot days) is decoupled from per-crop flowering heat-kill |
| W2.1 handler exceptions | started | field-work input errors and missing-seed errors return validation envelopes |

Validation at this checkpoint: all 50 `enh-*` tests pass; `tsc --noEmit` shows the same 58
pre-existing errors as the baseline (none in changed files). The remaining Medium/Low tail and the
entity-specific Criticals listed in section 3 still need their own workstream passes; the
pre-enhancement backup and the per-report findings remain the source of record.
