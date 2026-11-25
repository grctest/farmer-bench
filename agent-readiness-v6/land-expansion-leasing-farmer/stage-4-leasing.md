# Stage 4 — Leasing

Stage verdict: Fully supported by source — fixed/flex/crop-share/grazing structures, notices, renewals, night rent, and missed-notice recovery reach live handlers and Night callers.

## Scope

`create_lease`, `lease_pasture`, `get_lease_status`, `settle_crop_share`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`; flex triggers, 50/50 share, notice/renewal recurrence, Night rent, recovery.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`create_lease`, `lease_pasture`, `get_lease_status`, `settle_crop_share`, `give_lease_notice`, `terminate_lease`); `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`request_rent_renegotiation`) | source-verified |
| Provider schema / fallback / aliases | lease structure/rent aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `create_lease` calls `createLeaseAgreement`; grazing handler uses `grazingLeaseCents`; crop-share settlement uses `settleDueCropShare` | source-verified |
| Engine mutation | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `#settleDueCropShare`; `src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `#cropShareFiftyFiftyCents`, `#grazingLeaseCents`; `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`, `#leaseRenews` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` via `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified |
| Persisted state / invariants | lease keys in `programsState`/`land.leases`; unique ids; `assertStateInvariants` | source-verified |
| Observation | `get_lease_status`, `get_upcoming_obligations`, `noticeEnablingTool` | source-verified |
| Ledger / NAV / scoring | `leaseRentNight` posts rent; `contractedLeaseRentCents` liability in scoring; no land-enterprise double count in `assembleNav` total | source-verified |

## Positive path

`createLeaseAgreement` validates structure and rent; flex rent uses `flexLeaseRentWithTriggerCents`, crop share uses `cropShareFiftyFiftyCents`, grazing uses `grazingLeaseCents`; `leaseRentNight` posts scheduled rent; renewal/notice helpers drive recurrence.

## Negative / guard path

Missed notice yields a dated recurrence/rejection with enabling tool `give_lease_notice`; `terminate_lease` requires notice conditions; `settleLeaseAuction` is not exposed as a public tool.

## Source citations

- `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `#settleDueCropShare`, `#leaseRentDueToday`
- `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`, `#leaseRenews`
- `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`

## Findings

No stage-specific finding.
