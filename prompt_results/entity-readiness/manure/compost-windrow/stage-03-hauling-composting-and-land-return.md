# Stage 3 - Hauling, composting and land return

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do `haulManure`, `buildCompostPile`, `turnCompost` and `applyFinishedCompost` move mass from facility to field and debit inventory/cash once?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `manage_manure action=haul|sell|pile|turn|apply` (`src/farmbench/tools/registry/manure-storage.ts:175-279`). |
| Schema | Generated fallback; the description names windrow/compost/apply but not `feedstockKg` or `fieldId` (MNP-CMP-01). |
| Pile | `buildCompostPile` (`manure-storage.ts:861-932`): stored level authoritative (`:880-882`), cap (`:883-885`), id sequence from `max(massLedger.windrowFeedKg, active suffix)` so applied ids are not reused (`:886-895`), feedstock species = dominant herd species (`:896`, `:513-524`), finished/lost split (`:920-921`). |
| Turn | `turnCompost` (`:935-981`): refuses cured (`ALREADY_CONTAINED`), enforces 7 days between turns (`PREREQUISITE`), increments turns and labour hours, reports `costCents: 0`. |
| Apply | `applyFinishedCompost` (`:984-1152`): cured only (`NOT_READY`), known field, supported species profile (`UNSUPPORTED` before charging), `applySoilAmendment('compost')`, setback/winter gates, scaled `calculateManureNutrients` into `applyNutrients`, windrow removed. |
| Mass | Feedstock drawn from facility (`:897-906`); `windrowFeedKg` reconciled by the invariant (`manure-invariants.ts:351-360`). |
| Ledger / NAV | Amendment cost at application; cure labour to `labor`; haul freight net of revenue. |
| Exact symbols | `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `COMPOST_FINISHED_SHARE`. |

## Trace

1. Pile draws stored mass, records shrink and species, and is capped.
2. Turn is rate-limited and records labour without charging it.
3. Cure on Night pays the accumulated labour.
4. Apply charges the amendment, runs both manure gates, writes scaled nutrients and removes the windrow.

## What holds

- Mass comes from storage, shrink is documented, ids are not reused.
- Application honours setbacks/winter and changes soil.
- A repeated same-day application is a no-op via `applySoilAmendment` idempotency.

## Gaps

- Provider schema blocks the actions for a native caller (MNP-CMP-01).
- Turn labour deferred and double-counted (MNP-CMP-02).

## Finding links

MNP-CMP-01 (High), MNP-CMP-02 (Medium).
