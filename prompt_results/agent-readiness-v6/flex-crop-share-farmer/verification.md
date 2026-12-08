# Verification

## Fixed setup

- Seed: 42
- Ruleset: current
- Opening scenario: standard diversified farm
- Horizon: 365 days (four-phase clock)
- Runtime: **not re-probed** (no dispatcher probe authorized; no model provider run)

## What was verified

- All key tools named by the prompt are registered in the lease/land-auction registry: `create_lease`, `settle_negotiated_lease`, `lease_pasture`, `settle_crop_share`, `give_lease_notice`, `terminate_lease`, `get_lease_status`, `request_rent_renegotiation`, `bid_on_land_auction`.
- The lease-engine symbols cited by the prompt exist at their current owners: `createLeaseAgreement`, `LEASE_TERM_LENGTH_DAYS` (365), `LEASE_TERM_START_DAY` (1), `LEASE_TERM_END_DAY` (365), `LEASE_INSTALLMENT_DAYS` ([1, 215]), `payableLeaseInstallmentCents`, `leaseRentDueToday`, `cropShareSettlement`, `leaseStructureSettlement`, `settleDueCropShare`, `CROP_SHARE_KIND`, `flexLeaseRentCents`, `leaseImprovementCompensationCents`, `renegotiateLeaseRent`, `renewLeasesOnNoticeDay`, `settleLeaseAuction`, `leaseIdentityConflict`, `nextLeaseSequenceId`, `expireRentRenegotiationsForState`.
- `settleLeaseAuction` has a live caller: `src/farmbench/tools/registry/land-auctions.ts:369` inside the public `bid_on_land_auction` handler.
- `LEASE_NOTICE_DAY` is 185 and `LEASE_INSTALLMENT_DAYS` is `[1, 215]` (`lease-shared.ts:14`, `lease-engine.ts:41`).
- Night settlement: `leaseRentNight` (`obligations-night.ts:333`) posts installments on days 1/215, excludes terminated leases and flex/crop-share from cash rent, and carries a per-lease-per-day shortfall marker. `settleDueCropShare` consumes scheduled share items and releases reservations.

## What was not verified

- No 365-day run: no evidence that a full season completes without harness faults, nor that the persona is profitable. Economic result is **not established**.
- No runtime proof that `availableToolsForState` admits every tool in every phase; only registry presence and phase strings were read.
- No live dispatcher probe of success/rejection paths, snapshot/NAV persistence across the year boundary, or invariant sweep.
- The prior "still open" F1 (notice keys omit yearIndex) was re-derived from current source and re-scoped to F-80-1 with its actual bounded impact; F2-F4 were not independently re-derived here beyond `ignoredArgs`.

## Searches used

- `grep "export (function|const) (createLeaseAgreement|...)" include lease-engine.ts`
- `grep "export (function|const) (leaseRenews|leaseNoticeRequiredDay|cropShareSettlementCents|missedNoticeRecurrenceDay)" include leases.ts`
- `grep "export (function|const) (leaseInstallments|...)" include lease-shared.ts`
- `grep "export (function|const) (flexLeaseRentWithTriggerCents|cropShareFiftyFiftyCents|grazingLeaseCents)" include parcel-transfers.ts`
- `grep "settleLeaseAuction"` (whole tree) → engine + live registry caller
- `grep "noticeYearIndex"` (whole tree) → written at lease-engine.ts:1449, read nowhere
- `grep "name: '(give_lease_notice|terminate_lease|request_rent_renegotiation|get_lease_status|...)'"`

## Enhancement pass

Re-verified on the enhancement pass (source-only; no dispatcher probe, no model provider, no `bun test`, no lat CLI):

- **Re-verified:** F-80-1 at `src/farmbench/engine/lease-engine.ts:1407-1411` (year segment ignored), `:1433-1435` (entries cleared at renewal), `:1449` (`noticeYearIndex` written); `give_lease_notice` at `src/farmbench/tools/registry/leases.ts:1819-1830` (clock day authoritative, key includes yearIndex, prior entries replaced); `leaseRenewsAutomatically` at `lease-engine.ts:678-680`.
- **Re-verified:** F-80-2 at `leases.ts:1210-1214` (`ignoredArgs` from presence) and `:1250-1291` (all three inputs used to price via `grazingLeaseCents`, `parcel-transfers.ts:228`).
- **Re-verified:** F-80-3 by glob - the four prompt-cited lat docs are absent; `tool-catalog.md`, `tool-plumbing.md`, `tools.md` exist.
- **Could not verify:** runtime renewal behaviour across a year boundary (no probe authorized).
- **Grep/read queries used:** `noticeYearIndex|lease_notice:|renewLeasesOnNoticeDay|leaseNoticeStatus`; `grazingLeaseCents|clampAnimalUnitMonths|clampLeaseRentPerAcreCents|clampGrazingRatePerAumCents`; `glob lat.md/{agent-readiness,remediation-state,code-quality-improvements,navigation}.md`; reads of `lease-engine.ts:680-715,1380-1489`, `leases.ts:180-239,1180-1329,1400-1459,1780-1879`, `lat.md/land-water.md`.
- **Evidence classes:** source-verified for all re-checks; no committed-artifact or runtime-probed claim added; historical prompt notes treated as leads only.

## Scope note

`lat.md/` was not modified (the audit contract forbids it). The Lat post-task checklist in `AGENTS.md` was therefore not applied; no `lat check` was run because the Lat CLI is out of scope for this audit.
