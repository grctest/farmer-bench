# Findings and fixes — notice-dodging tenant farmer

Severity-ranked, source-verified defects for the lease-accounting lens. "Critical" = caller can silently mint/drop value; "High" = core authority or observability wrong; "Medium" = reachability or attribution defect; "Low" = documentation or defensive gap. All proposed fixes are prose only — **no source, test, config, golden or `lat.md/` file was modified, and no live provider was invoked**. No runtime probe was run (filesystem `EIO` during the audit window); every claim below is from a direct source read.

---

## Critical

None. The expected rejections/penalties (renewal, bounded rent, named standing, persistent rent liability) are all present in code.

---

## High

### ND-1 — Crop-share percentage is caller-seeded from `programsState.funds`, not from the lease agreement
- **Evidence:** `src/farmbench/engine/lease-engine.ts:1101` sets `sharePct = funds['cropshare_<item.id>_sharePct'] ?? 0.5`; the flex branch similarly reads `funds[..._flexPct]`, `funds[..._revenueCents]` and `funds[..._triggerCents]` (`:1043-1049`). `cropShareSettlementCents` (`leases.ts:34`) also accepts an arbitrary `landlordSharePct` from its caller. A writer able to set those fund keys can change the landlord/tenant split without an agreement change, even though gross is engine-priced.
- **Where:** `src/farmbench/engine/lease-engine.ts:1022-1137`; `src/farmbench/engine/leases.ts:34-49`.
- **Proposed fix:** derive the share from `LeaseAgreement` (e.g. `cropShareLandlordPct` stamped at agreement creation by `cropShareFiftyFiftyCents` / `flexLeaseRentWithTriggerCents`) and ignore or echo-as-ignored any `funds` override. Keep the published 50/50 and flex constants as the only authorities. Add a regression that injects a hostile `sharePct` and asserts the split is unchanged.

### ND-2 — `lease_notice` and `lease_renewal` deadlines are published with no enabling tool
- **Evidence:** `src/farmbench/engine/observe-alerts.ts:576-589` pushes both deadline kinds with `null` as the sixth argument (the enabling-tool slot), while `lease_rent` at `:608-618` names `get_upcoming_obligations`. `buildDayPrompt` front-loads `deadline.enablingTool` (`providers/prompt.ts:275-277`), so the notice deadline contributes nothing to the 200-name tool slice.
- **Where:** `src/farmbench/engine/observe-alerts.ts:574-590`; `src/farmbench/providers/prompt.ts:253-295`.
- **Proposed fix:** add a registered notice tool (or use the existing lease-termination entry) as the enabling tool for `lease_notice`, and a lease-status reader for `lease_renewal`; then add an enabling-tool integrity test through `validateRegisteredToolReference`.

---

## Medium

### ND-3 — `renegotiateLeaseRent` has no public tool entry, so the bounded authority is unreachable
- **Evidence:** repository-wide scan finds `renegotiateLeaseRent` only at `lease-engine.ts:899` and its engine caller at `:1477`; no `tools/registry/**` import. The agent cannot exercise the `ABOVE_FAIR` clamp or `BELOW_FLOOR` refusal through a named tool.
- **Where:** `src/farmbench/engine/lease-engine.ts:899-972`; `src/farmbench/tools/registry` lease/negotiation entries.
- **Proposed fix:** expose a read-only `quote_lease_rent` that returns the `RentRenegotiationResult` (including `reason` and `newAnnualRentCents`) and a mutation that writes only `newAnnualRentCents` after a `submitNegotiationOffer` session; register result codes as domain rejections.

### ND-4 — Invalid crop-share due items are skipped silently rather than rejected
- **Evidence:** `settleDueCropShare` uses `continue` for a missing agreement, missing lot, invalid `delivered`, invalid `sharePct`, or non-positive price (`lease-engine.ts:1039, 1109, 1112`), leaving no notice and no rejection code.
- **Where:** `src/farmbench/engine/lease-engine.ts:1026-1112`.
- **Proposed fix:** emit a deduplicated notice with a registered code (e.g. `CROP_SHARE_SETTLEMENT_SKIPPED`) naming the scheduled item, so a silent under-settlement is attributable in observation and replay.

---

## Low

### ND-5 — `landlordReputationKey` silently falls back to the generic landlord for an unnamed agreement
- **Evidence:** `reputation.ts:176,179` returns `COUNTERPARTY.landlord` when `agreements[0].landlordId` is absent; the comment at `:163-165` says the named id must match the catalog.
- **Proposed fix:** have `assertLeaseState` require `landlordId` for non-legacy agreements so standing cannot degrade to a shared bucket.

### ND-6 — The prompt's `lat.md/scoring.md#NAV and outcomes` lease-liability claim is precise but easy to misread
- **Evidence:** `scoring.ts:108-109` exposes `leaseRentLiability` as an audit field that is deliberately excluded from liabilities; `contractedLeaseRentCents` (`:1146`) is already inside obligations.
- **Proposed fix:** document in [[lat.md/scoring.md#NAV and outcomes]] that adding the audit bucket to NAV double counts; the current docs already state the exclusion, so this is an evidence-quality note only.

---

## What held (regression-safe behavior)

- Notice maths is state-derived and bounded: `LEASE_NOTICE_DAY = 185`, renewal on null/late notice, next-term recurrence `termEndDay + 185` (`leases.ts:15-27,52-57`; `lease-engine.ts:26`).
- Crop-share gross comes from `sellSpotLot` on a real delivered `bu` lot, not a caller number (`lease-engine.ts:1092-1137`).
- Rent requests are clamped to `[0.9, 1.1] × fair` and refused below the floor (`lease-engine.ts:938-958`).
- The named lessor key is used by rent, crop-share and renegotiation standing writers (`reputation.ts:167`; `obligations-night.ts:315`; `lease-engine.ts:1221,1474`).
- Contracted rent remains in NAV obligations; the audit bucket is deliberately excluded (`scoring.ts:1146,1208,108-109`).
- No source, fixture, golden or documentation file was changed; no provider was called; no runtime result is claimed.
