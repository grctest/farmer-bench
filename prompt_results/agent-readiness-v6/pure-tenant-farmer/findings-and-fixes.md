# Findings and fixes — pure tenant farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F20-01 — Medium — `PAYABLE_SCHEDULED_KINDS` contains only `contractor_booking`, `lease_payment` and `coop_ca

**Finding (source-verified).** `PAYABLE_SCHEDULED_KINDS` contains only `contractor_booking`, `lease_payment` and `coop_capital_call`; `settle_crop_share` schedules kind `crop_share_settlement` (`CROP_SHARE_KIND`), so pending share/flex rent is absent from the `get_upcoming_obligations` payable wall.

**Fix.** Add `CROP_SHARE_KIND` to `PAYABLE_SCHEDULED_KINDS` so the item appears with amount and due day.

**Positive regression scenario (proposed).** Schedule a flex settlement and assert a `crop_share_settlement` payable appears with the agreed rent.

**Negative regression scenario (proposed).** Schedule a fixed lease and assert no share payable is invented; settle/cancel and assert the item disappears.

### F20-02 — Medium — Flex rent uses `Math

**Finding (source-verified).** Flex rent uses `Math.max(0, accountBalanceCents(state.ledger,'crop_sales'))` — cumulative whole-farm crop sales across all leases and years, not revenue attributable to the leased acreage or current year. Confirmed in both handler (`leases.ts:1252-1254`) and Night path (`lease-engine.ts:1047-1050`).

**Fix.** Scope revenue to the current crop year and leased-field/lot provenance, or make flex rent strictly the engine-derived `flexLeaseRentWithTriggerCents` of the agreed annual rent floor.

**Positive regression scenario (proposed).** Settle a flex lease after recording sales from its leased field and assert landlord rent matches that field revenue.

**Negative regression scenario (proposed).** Record large sales from an unrelated owned field and assert flex rent on the leased parcel is unchanged.

### F20-03 — Low — The exported `settle_crop_share` schema admits `bushels`, `price`, `priceCentsPerUnit`, `l

**Finding (source-verified).** The exported `settle_crop_share` schema admits `bushels`, `price`, `priceCentsPerUnit`, `landlordSharePct`, `inputCostCents`, `revenueCents`, `triggerCents`, `flexSharePct` and `bonusSharePct`; the handler collects them into `ignoredArgs` (1235-1247). Caller economics can be expressed but are silently discarded.

**Fix.** Remove ignored economics keys from the hand-written schema, or mark them deprecated in the description and return a specific rejection when supplied.

**Positive regression scenario (proposed).** Provide a real `lotId` and `quantity` and assert settlement succeeds with the engine price.

**Negative regression scenario (proposed).** Supply inflated `priceCentsPerUnit` and `landlordSharePct` and assert a specific rejection rather than silent ignoring.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/tools/registry/leases.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
