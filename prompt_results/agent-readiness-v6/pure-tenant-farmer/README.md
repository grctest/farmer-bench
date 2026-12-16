# Pure tenant farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/20-pure-tenant-farmer.md`.

## Recorded setup

- Seed: `20`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: zero owned acres, all acreage leased (fixed/flex/crop-share/pasture), farm and pay rent, respect notices/renewals, settle at year end.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Fully functional** on the traced loop. The canonical opening is itself tenant-only: one leased parcel, no owned land, and NAV skips leased parcels.
- Economic result: **Not established** - whether rented acres clear rent plus operating cost on a fixed seed is not shown by source.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Lease acquisition | [stage-2-lease-acquisition.md](stage-2-lease-acquisition.md) | Fully functional |
| 3 Farming leased acres | [stage-3-farming-leased-acres.md](stage-3-farming-leased-acres.md) | Fully functional |
| 4 Rent and settlement | [stage-4-rent-settlement.md](stage-4-rent-settlement.md) | Fully functional |
| 5 Renewal and exit | [stage-5-renewal-exit.md](stage-5-renewal-exit.md) | Fully functional |
| 6 Compliance and acreage | [stage-6-compliance-acreage.md](stage-6-compliance-acreage.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | No new findings reproduced |
| - | [verification.md](verification.md) | Symbols checked and limits |
