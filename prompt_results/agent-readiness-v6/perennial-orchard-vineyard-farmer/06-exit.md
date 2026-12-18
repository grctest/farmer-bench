# Stage 6 — Exit

> Seed `1` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365 days / 1,460 ticks
> Evidence: source-verified only; no fixed-seed dispatcher probe was authorized.

## Stage verdict

**Partially functional.** `remove_perennial_block` is registered once and executes the supported
capital exit: it releases the field, removes the NAV structure together with the block, returns the
carried structure resale as cash, respects a pledged-lien refusal, and withholds the salvage after a
same-year harvest so establishment/harvest/removal cannot be a free option. It is holding-NAV
neutral (the structure bucket plus the condition write-down equal the salvage). One source-derived
edge can make the exit fail: the handler appends an unconditional field-history row for the current
year, which the history invariant rejects when that year already has a row, so the removal is
returned as `VALIDATION_ERROR` and the block's capital is stranded for the rest of the year.

## Evidence matrix

| Gate | Authority (exact symbol) | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `registry/perennial-blocks.ts` lines 505-551 | One `remove_perennial_block`, order 150.7, `M/A/E`, field aliases, `dry_run` | source-verified |
| Reachable | `removeBlock` lines 1325-1463 | Needs a block, a known profile, its `PERENNIAL-<fieldId>` structure present, and a lien-clean structure | source-verified |
| Executed | tool invoke → `removeBlock` | Removes block + structure, posts salvage once, stamps removal year | source-verified |
| Effective | `carriedSalvageCents = max(0, structure.resaleValueCents)` | Salvage is the carried NAV, not original cost; same-year harvest charge zeros it | source-verified |
| Observable / recoverable | refusal codes and data | `UNKNOWN_STRUCTURE`, `SALE_REQUIRES_LIEN_RELEASE` with reason + `pay_off_lien`; success reports both bases and the haircut | source-verified |
| Settled / durable | `postLedgerEntry`; `structures` filter; `lastPerennialRemovalYearIndex` | One balanced cash/equipment posting; re-establishment in the same year refused | source-verified |
| Repeatable | `establishBlock` + `removeBlock` | A later year can re-establish; same-year repeat is refused | source-verified |

## Trace

1. **Public tool and exact schema.** `remove_perennial_block` (registry lines 505-551):
   hand-written closed schema with `fieldId`/`field_id`/`dry_run` and an `allOf` field alternative.
   `REQUIRED_TOOL_ARGS` names it (registry.ts line 597). The tool description says the
   structure's current resale is recovered "as cash (no age adjustment)".
2. **Registration / availability.** Unique; no `available` predicate; phase `M/A/E`;
   dry-run wrapped.
3. **Handler.** Owner-hour gate (remove = 2 h), engine call, hours charged on success.
   Failure returns `{ state, code, data: { fieldId } }`.
4. **Engine mutation (`removeBlock`).**
   - Refuses unknown field/block/profile, a missing structure (`UNKNOWN_STRUCTURE`), and a
     pledged structure without release (`SALE_REQUIRES_LIEN_RELEASE` with `reason` and
     `enablingTool: 'pay_off_lien'`).
   - `carriedSalvageCents = structure.resaleValueCents`; `navBasisCents` is
     `fullResaleValueCents ?? resaleValueCents`; `sameYearRemovalChargeCents` equals
     `carriedSalvageCents` only when the block was established this year **and** was harvested
     this year; `salvageValueCents = carried − charge`.
   - Maps fields: removes `perennialBlock`, appends `{cropId, yearIndex: clock.yearIndex,
     yieldPerAcre: 0, diseasePressurePct}` to `fieldHistory` and slices to 4, stamps
     `lastPerennialRemovalYearIndex`.
   - Posts `cash` debit / `equipment` credit for positive salvage only; filters the
     structure out; rewrites `finance.cashCents` from the ledger.
5. **Scheduler / Night caller.** No work order. The structure is also subject to
   `structuresWearNight` before removal (stage 2).
6. **Persisted state and invariants.** After the handler, the dispatcher runs
   `assertStateInvariants`. `assertHistoryAndGradedLots` requires each field's history to have
   at most four rows, non-decreasing unique `yearIndex` values and non-negative yields
   (`invariants-extra.ts` lines 2318-2348); `assertExpansionState` no longer sees a block.
7. **Observation / alert.** `get_perennial_status` stops listing the block; the fruit lot (if
   unsold) stays in inventory; the productivity alerts for the field clear.
8. **Ledger / NAV settlement.** Before removal, holding NAV carries the structure at
   `fullResale` and the condition write-down in `environmentalQuality`, netting to resale. After
   removal, cash rises by resale and both structure terms disappear, so holding NAV is unchanged
   (pinned by `tests/unit/engine/perennial-blocks.test.ts` "removal discloses the NAV-basis haircut
   and leaves total NAV unchanged", a committed artifact not re-run here). On the forced basis the
   structure is haircut 0.5 while cash is at par, so converting to cash raises the forced mark.

## Exit findings

- **PO-05 (Medium, capital exit can be rejected by an invariant).** `removeBlock` appends a
  history row unconditionally. If the field already has a row for the current crop year, the
  result violates `assertHistoryAndGradedLots`. A current-year row exists after any annual
  crop harvest on that field, and `establishBlock` does not check `fieldHistory`, so:
  harvest a crop on F-001 in year 0 → establish a block later in year 0 → remove it → the
  appended duplicate year 0 row is rejected by the dispatcher as `VALIDATION_ERROR`
  (`INVARIANT_VIOLATION`) and the block cannot be removed that year. The same happens after
  the block-occupancy bypass in stage 2 creates an annual stand and harvests it. Fix: merge
  by year (update or annotate the existing row with `diseasePressurePct`) instead of
  appending, or use the `field-history.ts#withFieldHistoryOncePerCropYear` pattern.
- **PO-08 (Low, ledger classification).** Removal credits `equipment` while the asset was
  scored and sold as a structure (`structures` account in `sell_structure`). After wear the
  salvage is below the original establishment debit, so the remaining basis stays on the
  equipment account with no corresponding asset.
