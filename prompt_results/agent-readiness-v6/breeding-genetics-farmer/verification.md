# Verification - breeding-genetics-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `embryoDonorGenetics` is set on successful transfer and never cleared | source-verified |
| Every calving overrides calf EPDs/dam id/inbreeding from that stamp | source-verified |
| Selection index and inbreeding ceiling are ledger-derived and reject over-ceiling pairs | source-verified |
| `GENETICS_LEDGER_CAP = 400` with dead-record-first pruning | source-verified |
| `livestockSaleGate` runs before mutation at livestock sale outlets | source-verified |

## Not proved

- Dispatcher success of `transfer_embryo` (runtime).
- Size of the donor-stamp corruption in a live run (needs an actual calving after a transfer).
- Profitability of genetic selection inside 365 days.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: transfer an embryo from a high-EPD donor into a recipient, calve twice, and compare the second calf's `damId`/`epds`/`inbreedingCoefficient` against the recipient's own record. Current code should show donor values twice; the fix should show them once.
