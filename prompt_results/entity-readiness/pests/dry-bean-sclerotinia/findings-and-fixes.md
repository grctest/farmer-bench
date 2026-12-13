# Dry bean sclerotinia - findings and fixes (fresh audit)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Prior ids are preserved where the independently re-derived finding matches.

---

## DS-1 - Default zoned harvest bypasses the sclerotinia settlement (High)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:306` (`settleZonedHarvest`) with disease branches only for winter wheat/barley (`:471-533`) and potato; the dry-bean/sunflower sclerotinia branch exists only in the whole-field path `src/farmbench/engine/crop-completion-harvest.ts:1029-1074`. The whole-field completion is skipped for zoned D/E orders at `src/farmbench/engine/scheduler/index.ts:2599-2631`.
- **Why it matters:** the single default mode enables zones on every field (`SPATIAL_DEFAULTS` at `run-config.ts:89-93`, opening zones via `buildOpeningStripZonesForField`), and harvest is a zone D/E op (`crop-zone-commit.ts:120-131`). A wet sclerotinia outbreak on dry bean or sunflower therefore produces no `sclerotiniaDiseasePressure`, no severity factor, no timing grade and no disease value factor at settlement; only the generic quality overlay applies. The advertised live disease settlement is dead on the default path and alive only when zones are disabled.
- **Exact fix:** extract the dry-bean/sunflower sclerotinia block into a shared helper and call it from both `applyHarvestCompletion` and `settleZonedHarvest`, or make the zone commit delegate to the whole-field settlement for non-zone-specific disease terms.
- **Positive regression:** a zoned dry-bean harvest with pressure 0.8 settles a `US No. 2`/`sample` grade and a value factor below 0.92.
- **Negative regression:** a zoned clean stand settles the same value as today, and the whole-field path is bit-identical.

---

## DS-2 - Persisted infection pressure and leaf wetness never decay (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:1934-1936` (telemetry included only when `infectionPressure > 0`), merge `src/farmbench/engine/crop-zones.ts:1817-1828`; consumers `src/farmbench/engine/crop-completion-harvest.ts:1049-1052` and `src/farmbench/engine/observe-alerts.ts:1288-1295`.
- **Why it matters:** once a wet day infects a stand, the persisted pressure keeps the last positive value through any dry spell; harvest, the head-rot alert and the spray-window pressure all read it. A late dry-down cannot reduce the booked loss and a late spray is credited against an old peak.
- **Exact fix:** write telemetry every tick (including zero) or persist a decayed cumulative severity and settle from that.
- **Positive regression:** infect at flowering, then 20 dry days: harvest pressure is lower than the peak and the head-rot alert clears.
- **Negative regression:** continuous wetness keeps the pressure high and the loss unchanged.

---

## DS-3 - Published 3,200¢/acre control cost is never charged from state (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:773-815` (`weedCompletionCharges` prices only `operation === 'weed'`), `src/farmbench/engine/pests.ts:304-312` (`pestTreatmentChargeCents`), `src/farmbench/engine/crop-operations.ts:932-971` (spray posts product value).
- **Why it matters:** a dry-bean fungicide is a `spray` order, so the profile's 3,200¢/acre is only advisory; the ledger charges the catalog product value plus machinery. An agent budgeting from the advisory sees the wrong number. Conversely the weed-charge path can bill 3,200 on a chemistry weed pass when sclerotinia is the settled profile.
- **Exact fix:** charge `pestTreatmentChargeCents(profile, acres)` once per completed matching spray (deduped by order id) or mark the cost advisory in every readout; restrict the weed charge to weed-kind profiles.
- **Positive regression:** one dry-bean sclerotinia fungicide pass debits exactly `3_200 * acres` once.
- **Negative regression:** replay settlement leaves one debit, and a non-sclerotinia spray is not charged this profile's price.

---

## DS-4 - Sunflower has no spray-window alert and reuses the dry-bean window silently (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:1237-1282` (`CROP_SPRAY_WINDOWS` keyed `dry_bean | barley | potato`), harvest reuse `src/farmbench/engine/crop-completion-harvest.ts:1034-1044`.
- **Why it matters:** sunflower is a host and settles with the dry-bean window, but `cropSprayWindowFor('sunflower')` is undefined, so no deadline alert is raised. A future dry-bean-only change silently moves sunflower.
- **Exact fix:** add an explicit `sunflower` rule naming the same profile, or publish the alias in the tool catalog.
- **Positive regression:** a sunflower stand at flowering with pressure above threshold raises a window alert naming `dry_bean_sclerotinia`.
- **Negative regression:** outside the window, no alert.

---

## DS-5 - Missing leaf wetness is treated as full wetness; symbol location drift (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:581-588` (`wetnessShare = 1` when `leafWetnessHours` is not finite); the prompt names `crop-completion.ts#sclerotiniaDiseasePressure` but it is defined at `pests.ts:569` and called from `crop-completion-harvest.ts:1049`.
- **Why it matters:** when infection pressure is known but wetness was never persisted, the full pressure applies rather than a conservative share, overstating loss. The doc reference points at the wrong module.
- **Exact fix:** return a conservative share (e.g. the threshold ratio) when wetness is unknown, and correct the documentation reference.
- **Positive regression:** unknown wetness yields a share below 1.
- **Negative regression:** known wetness keeps the same value.

---

## DS-6 - No beneficial can target the sclerotinia guild (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/beneficials.ts:24-57` (targets only `soybean_aphid`/`corn_rootworm`), `:149-151` (release refusal), consumer `src/farmbench/engine/agronomy.ts:1687-1692`.
- **Why it matters:** the documented biological-control path is inert for this disease; the only lever is chemistry.
- **Exact fix:** add a provisional beneficial profile targeting `dry_bean_sclerotinia`, or list supported guilds in the refusal.
- **Positive regression:** a targeting release is accepted and lowers suppression.
- **Negative regression:** an unrelated release is refused with no ledger move.

---

## Summary

| Finding | Severity |
|---|---|
| DS-1 | High |
| DS-2 | Medium |
| DS-3 | Medium |
| DS-4 | Low |
| DS-5 | Low |
| DS-6 | Low |

Counts: 0 Critical, 1 High, 2 Medium, 3 Low. Runtime was not re-probed.
