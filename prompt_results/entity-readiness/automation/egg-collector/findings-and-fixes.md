# Findings and fixes — egg collector (`egg_collector`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## No findings remain in current source

Every previously reported finding is now fixed in current source. Evidence chain: `autoEggCollection` collects from persisted layer `productUnits`, posts a balanced inventory/livestock_sales ledger pair and creates one `AUTO-EGG-<year>-<day>` lot per night. No runtime probe was performed, so no `runtime-probed` claim is made; economic viability is **not verifiable** from source alone.

## Resolved since the prior audit

- **E-F1 (Low, egg lot hard-codes 320¢/dozen) — RESOLVED:** `automation-effects.ts#EGG_CENTS_PER_DOZEN:51-54` now derives from the products catalog `eggs`/`dozen` row with a 320¢ fallback, and is consumed at `#autoEggCollection:190` and by `species-husbandry.ts:312`.
- **A-F1/A-F2/A-F3 — RESOLVED:** `generatedKwh` schema, `service_automation` enabling tool and live `sellAutomationAsset` are current.

## Verified as current (not findings)

`autoEggCollection` collects from persisted layer `productUnits`, posts a balanced inventory/livestock_sales ledger pair and creates one `AUTO-EGG-<year>-<day>` lot per night.
