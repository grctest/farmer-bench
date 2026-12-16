# Stage 8 - Evidence and settlement

## Does a fixed-seed 365-day year produce evidence that both release paths agree?

**No (source-verified).**

- Neither path consumes a 365-day run: registry claims are catalog metadata and
  band observations are the operator evidence file plus computed constants
  (`lat.md/validity.md` lines 27-29). The season's archive and outcomes feed V2/V3,
  not V8.
- Both verdicts are computed in one script invocation, so a single report shows
  them together: `acceptanceGate`, `report.status` and `blockers`
  (calibration-report.ts:1408-1436).
- The only settlement is the script exit code and the V8 evidence file. No farm
  state, cash or ledger entry is touched.

## Where they can disagree without a named contradiction

- A registry claim `verified` for a constant whose band is `missing-observation`
  yields `ok: false` with a generic blocker list; no row says "registry and band
  disagree on <id>".
- The registry's `provisional` status is publishable while the band path may
  still block - so "publishable" in one path does not imply the other. The AND
  saves the release, but the status field of the combined record can mislead
  (`status: catalogGate.status` only when `ok`, else `blocked`).

## Assessment

Agreement is enforced as an AND, not as an explicit reconciliation. That is
adequate for the release exit code and weak for diagnosis.
