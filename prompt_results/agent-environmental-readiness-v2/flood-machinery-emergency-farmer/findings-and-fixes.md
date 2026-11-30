# Findings and fixes — flood-machinery emergency farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The dead cold-store seam is resolved by distinct damage/protection factors stamped on the sandbag action. Four findings remain (1 high, 2 medium-high, 1 medium): the 1-day condition proxy lens, one-shot incident loss and one-night flood protection.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F-01 | HIGH | Profit lens is a 1-day machine-condition proxy, not a flood response | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts:957-963`; `scenario-library.ts:795` |
| F-03 | MEDIUM-HIGH | Nightly incident loss is one-shot despite `lossPerDayCents` | `[source-verified]` | `engine/emergency-response.ts#advanceIncidentsNight` |
| F-04 | MEDIUM-HIGH | Flood protection lasts one night | `[source-verified]` | `engine/infrastructure-assets.ts#protectAssetsFromFlood`/`applyFloodAssetExposure` |
| F-05 | MEDIUM | Playbook mitigation is blanket; `pump` has no modeled effect | `[source-verified]` | `engine/emergency-response.ts#applyPlaybookAssetEffect` |

### F-01 — HIGH — 1-day proxy, not flood response

`machineLens` backs id `flood-machinery-emergency-farmer` with condition/resale patches and no incident, response or nightly progression step; the spec has no `horizonDays`.
**Fix:** add a 365-day `flood_response` driver comparing careful response vs neglect on cash, condition, NAV and incident losses.
**Regression scenarios:** positive — a responded incident costs less NAV than a neglected one; negative — only a static condition patch is compared.

### F-03 — MEDIUM-HIGH — One-shot incident loss

`advanceIncidentsNight` returns early unless `status === 'open'` and the deadline has passed, then sets `status: 'escalated'` and `lossPosted: true`; subsequent nights early-return, so no further loss accrues while the playbook advertises `lossPerDayCents = 22_000`.
**Fix:** post per-night losses with a bounded cap, or rename the field and disclose one-shot semantics; publish `lossPosted`/`lastLossDay` in the incident view.
**Regression scenarios:** positive — an unresolved incident accrues the advertised daily loss; negative — only one loss posts and the rest are free.

### F-04 — MEDIUM-HIGH — Protection lasts one night

`protectAssetsFromFlood` stamps `floodProtectedThroughDay`/`floodProtectedYearIndex`, but `applyFloodAssetExposure` clears those flags on first use and dedupes only by `lastFloodDamageEventId`. `respondToIncident` rejects duplicate actions, so after night one the asset is unprotected and takes damage on night two.
**Fix:** key protection to the stamped through-day and keep the flag until the window closes; allow a priced renewal action.
**Regression scenarios:** positive — protection holds across the flood window; negative — an asset is damaged on the second night despite a protection action.

### F-05 — MEDIUM — Blanket playbook effects

`applyPlaybookAssetEffect` sets `floodSafe` on all machines and `floodProtected` on all structures, while a targeted `protect_flood_assets` tool exists; `pump` is priced at 3,000 cents but has no effect branch.
**Fix:** scope playbook effects to selected asset ids, give `pump` a water-level/damage effect, and use `eventMagnitude` for severity.
**Regression scenarios:** positive — only selected assets are protected and pumping reduces damage; negative — one action protects everything and pump does nothing.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| F-02 — `coldStore` was a dead seam — HIGH | RESOLVED `[source-verified]` | `infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5` and `#COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5` (`infrastructure-assets.ts:110-111`), consumed at `:1491,1495` and stamped by the sandbag action |

## Evidence chain (no fix needed)

Flood auto-opens an incident with dedupe and enabling notice; response costs and the shared Night loss pass post balanced ledger entries; asset damage writes canonical resale basis and NAV haircut; observation publishes incidents, flood-protected counts and structure cause/damage. No live provider or full suite was run.
