# Gate 5 — Persistent (sugar beet)

Verdict: **supported** for state persistence; **partial** for obligation enforcement.

## Trace tuple

- Public action: leave roots unharvested into freeze; carry a sample lot, clamp record and plow
  obligation across the year boundary.
- Handler: `crop-completion-harvest.ts:231` sets `plowRequiredNext`;
  `crop-operations.ts:1989-2002` clears it on till; `field-history.ts` keeps the crop year;
  `advanceStoredCropQuality` keeps clamp state; lots and receivables are ordinary state.
- Persisted state: stand, `fieldHistory`, plow flag, `storageQuality`, grade, receivables.
- Year boundary: annual `sugar_beet` is not reset; only `per_cut` stands clear at stand-life
  expiry. The new year inherits the sugar-beet legacy.
- Observation: `plow_obligation` alert; clamp status.
- Recovery: till; protect clamp; divert.
- Buyer/disposal: sale truth unaffected by the field flag.
- Ledger/NAV: till cost; no NAV reset.
- Exact symbols: `plowObligationFromHistory`, `applyFieldOperationCompletion`.
- Evidence class: **source-verified**.

## Enforcement gap

The plow is persisted but the whole-field guard is skipped on the zoned path (default when zones
exist). See SB-1. No runtime rollover was re-probed.
