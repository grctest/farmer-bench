# Gate 7 — Recoverable at real cost (alfalfa)

Verdict: **supported** with a premium caveat.

## Trace tuple

- Public action: re-cut, re-condition/dry bales, divert a damaged lot, terminate and rotate,
  reseed.
- Handler: `forage.ts#beginForageCut`, `#baleForage`, `#advanceForageNight`,
  `crop-operations.ts#applyFieldOperationCompletion` (termination), `soil.ts` cover N credit.
- Engine mutation: a new cut lot; drying removes moisture; stored loss is monotone; termination
  banks the catalog N credit once per crop-year and returns residue.
- Bounded once-only: each cut is a distinct lot; termination is once per stand.
- Residual damage: `storageQuality.storageLossPct` and sample grades never improve; stand age never resets.
- Observation: forage alerts.
- Buyer/disposal: damaged hay sells at grade discount or is diverted.
- Ledger/NAV: cutting/baling/drying costs; termination removes stand value.
- Exact symbols: `beginForageCut`, `terminateIntercrop`-style termination, `coverCropNitrogenCredit`.
- Evidence class: **source-verified**.

## Caveat

Because stand age is applied twice at harvest (AL-2), a re-cut of an old stand is penalised more than the published single factor; that is residual damage beyond the documented one. No runtime re-probe.
