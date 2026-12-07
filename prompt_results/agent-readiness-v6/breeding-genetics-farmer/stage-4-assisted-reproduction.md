# Stage 4 — Assisted reproduction

Goal: `schedule_sync_protocol`, `transfer_embryo`, `manage_livestock action=breed
method=ai`; verify protocol IDs, breedable/open-herd prerequisites, costs, donor/recipient
compatibility, seeded success, pending AI resolution and duplicate protocol/transfer
records.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `advancedReproductionToolEntries` (`schedule_sync_protocol`, `transfer_embryo`, status) |
| Reachable | Pass | breedable cow/ewe, open, old enough, in condition |
| Executed | Pass (source) | `scheduleSyncProtocol` books one paid protocol; `advanceReproductionNight` resolves AI |
| Effective | Pass (source) | efficacy × `conceptionProbability` (weather, semen SKU) |
| Observable | Pass | pending AI alert with `enablingTool: get_advanced_reproduction_status` (`advanced-reproduction.ts:515-523`) |
| Settled/durable | Pass (source) | veterinary/cash ledger; protocol persisted |
| Repeatable | Pass | second unfinished protocol refused |

## Trace

- **Protocols:** ovsynch 10 d / 32,000c / 1.05, presynch 14 d / 26,000c / 1.0, cosynch
  7 d / 38,000c / 1.1 (`lat.md/livestock-systems.md#Advanced reproduction`).
- **Timed AI:** resolves at Night on `breeding.conception`; only sets `bred` when still
  open, so a natural service is not overwritten.
- **Embryo transfer:** `EMBRYO_TRANSFER_COST_CENTS` = 250,000, success 0.5; donor EPDs and
  inbreeding are stamped from the persisted ledger, never the caller. The parturition row
  is `forecastOnly: true`; `daysBred` is the real birth authority.
- **Feedlot exclusion:** `FEEDLOT_NOT_BREEDABLE` on breed/sync/transfer.
- **Source symbols:** `scheduleSyncProtocol`, `advanceReproductionNight`, `transferEmbryo`,
  `conceptionProbability`, `advancedReproductionAlerts`.
- **Evidence class:** source-verified.

## Prior lead

BG-16 ("alerts emit timed-AI events without `enablingTool`") is **resolved in current
code**: the alert now carries `enablingTool: 'get_advanced_reproduction_status'`
(`src/farmbench/engine/advanced-reproduction.ts:522`). Recorded as verified, not a finding.

Verdict: **fully functional (source)**. Runtime: not re-probed.
