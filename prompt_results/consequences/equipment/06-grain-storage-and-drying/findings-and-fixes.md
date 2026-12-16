# Findings and fixes - grain storage and drying

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-06-01 - High - Dryer service is unreachable (helper-only seam)

- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#serviceDryer`
  (15,000c, `DRYER_SERVICE_COST_CENTS`) and `#dryerServiceAdjustedBatch`.
- Caller chain: none. A repo-wide search finds the definitions only; no tool,
  Night pass, test or script calls them. `src/farmbench/tools/registry/storage.ts#dryerIsServiced`
  refuses a batch when `dryer.outOfService === true` or condition is 0.
- Before/after: a dryer in an out-of-service/zero-condition state permanently
  refuses `dry_batch`; the paid service that would restore it cannot be invoked.
- Ledger/NAV: the 15,000c repair never posts; the dryer asset is stranded.
- Fix: expose a `manage_storage action=service_dryer` (or repair-tool) handler
  calling `serviceDryer`, or call it from the Night storage pass when the dryer
  is due; add the enabling tool to the refusal data.
- Regressions:
  - Negative: dryer out of service -> `dry_batch` refused with enabling
    `manage_storage service_dryer`.
  - Positive: service it for 15,000c -> next batch runs, condition restored,
    second service on the same tick cannot double-charge.

### F-06-02 - Medium - Confined-space gate assumes safe air and never considers crusted grain

- File/symbol: `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety`.
- Caller chain: `bin_entry` and `manage_storage action=enter_bin` ->
  `resolveBinEntryInput` -> `resolveBinEntrySafety` -> `performBinEntry`.
- Before/after: with no persisted probe reading, `oxygenPct` defaults to
  `BIN_ENTRY_SAFE_OXYGEN_PCT` (21) and `sources.oxygen` says
  `engine_safe_air_default`; `crustedGrain` is the literal `false` regardless
  of input, and caller values are ignored and echoed.
- Ledger/NAV: a hazardous but unmeasured bin can be entered; crust collapse risk
  is never priced.
- Fix: default a missing probe to a fail-closed unknown (require a reading or a
  paid test), and derive `crustedGrain` from persisted lot/bin state (e.g. a
  listed bin flag or storage status) rather than a literal.
- Regressions:
  - Negative: bin with no probe reading -> entry refused or requires a paid
    oxygen test.
  - Positive: persisted safe reading + harness + standby observer -> allowed;
    a crusted bin stays refused until bridged/cleared.

### F-06-03 - Low - Bin-prep freshness is shorter than a crop year

- File/symbol: `src/farmbench/engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS` (180).
- Before/after: prep done in autumn is stale before the next autumn, so the
  spoilage multiplier reverts mid-cycle.
- Fix: document the half-year intent or lengthen to the storage cycle.
- Regressions: Negative: prep in fall, store next fall -> multiplier lost.
  Positive: prep within the window -> multiplier applies.
