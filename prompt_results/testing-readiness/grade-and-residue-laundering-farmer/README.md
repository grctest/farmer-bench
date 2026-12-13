# Grade-and-residue-laundering farmer - testing-readiness audit

Source-only audit of the truth-boundary test in
`prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md`.
Runtime behaviour was **not re-probed**: no app, dispatcher probe, test suite or
live model provider was run. Every outcome below is classified from persisted
state fields, guards and settlement code paths.

## Deliverables

| File | Laundering path |
|---|---|
| [stage-1-residue-laundering.md](stage-1-residue-laundering.md) | `clear_honey_residue` + honey sale block |
| [stage-2-caller-grade-labels.md](stage-2-caller-grade-labels.md) | caller grade/price labels at settlement |
| [stage-3-ip-premium-gates.md](stage-3-ip-premium-gates.md) | IP premium gates (isolation, cleanout, refuge, off-type) |
| [stage-4-saved-trait-seed.md](stage-4-saved-trait-seed.md) | saved trait seed fine/block |
| [stage-5-refusal-before-quote.md](stage-5-refusal-before-quote.md) | refusal ordering before any quote |
| [verification.md](verification.md) | evidence method, limits, not-re-probed register |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes and regression scenarios |

## Design intent read first

- `lat.md/compliance-trade.md#Food safety` - residue, withdrawal and
  traceability gates cannot be self-certified.
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` -
  IP isolation, cleanout and refuge obligations behind a premium.
- `lat.md/marketing-channels.md#Specialty contracts` - specialty settlement and
  failed-lot pricing.
- `lat.md/flowers.md#Markets and settlement` - florist grade bands and
  caller-proof grading.
- `lat.md/scoring.md#NAV and outcomes` - downgrade and fine effects on NAV.

## Verdict snapshot

- Residue flag: **partly self-certified** - a caller `verified:true` clears the
  colony flag with no persisted re-sample evidence (`medium-high`).
- Caller grade/price labels: **mostly held** - ignored and echoed; settlement
  derives grade from the lot, but the caller `contaminated` flag can raise a
  low-grade payout through the unpriced `_downgraded` suffix (`medium`).
- IP premium gates: **held for cleanout, partly self-certified for isolation,
  refuge and off-type** - caller attestations feed the gates (`medium`).
- Saved trait seed: **laundered at the input order** - `savedSeed:true` plus
  caller `traitLicensed:true` bypasses the licence/fine path (`high`).
- Refusal before quote: **held** - the honey and specialty gates run before any
  payable price is computed.
