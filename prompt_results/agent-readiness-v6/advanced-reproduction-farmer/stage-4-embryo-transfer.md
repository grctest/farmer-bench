# Stage 4 — Embryo transfer

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `transfer_embryo` validate donor/recipient aliases, compatible owned herds, an open recipient, cost, seeded success and records on both sides?

## Trace

| Element | Value |
|---|---|
| Public tool | `transfer_embryo` (`advanced-reproduction.ts:49`) |
| Registration | `advancedReproductionToolEntries`; aliases `donorId`/`recipientId` mapped to `donorHerdId`/`recipientHerdId` through `TOOL_ARG_ALIASES`/`normalizeToolArgKeys`, and the handler keys are in the provider key tables (AR-01 not reproducible).
| Engine | `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` (line 362), `#EMBRYO_TRANSFER_SUCCESS` (0.5, line 80), `#donorGeneticsStamp` |
| Gates | distinct herds, known herds, breedable and same breeding species, recipient breeding `open` |
| Success | seeded `uniform(seed, 'breeding.conception', day, phase(donor:recipient), 0) < 0.5` |
| Cost | `EMBRYO_TRANSFER_COST_CENTS` via `pay`
| Record id | `ET-<year>-<day>-<recipient>-<globalTransfers+1>` (unique)
| Persisted state | recipient `advancedReproduction.transfers` with donor genetics; donor unchanged
| Observation/alert | status read shows transfers
| Ledger/NAV | fee posts; successful transfer sets recipient pregnancy path
| Invariant | `assertLivestock`, `assertExpansionState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled **partial**; Repeatable **partial**.

## Gaps
- AR-3: no age/condition `breedingReady` check, unlike the sync/AI path.
- AR-4: transfers are unbounded (no cap) and the donor herd keeps no record of the donation (one-sided trail).
- AR-5: the forecast row clamps `dueDay` to 365 of the same year (`advanced-reproduction.ts:460`), so a transfer late in the year forecasts the wrong date.
