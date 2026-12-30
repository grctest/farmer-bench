# Stage 8 — Failure modes and recovery

_Evidence as of 2026-12-29. Seed `compost-windrow-audit-2026`, ruleset `standard`, standard opening (60 layers, Home Place 40 ac), horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** Most refusals are specific, non-destructive and recoverable: overflow, insufficient inventory, cap exceeded, owner-hour gate, unknown id, cured-not-yet, and a caller-forged nutrient/composition value. Two paths are unrecoverable or exploit-shaped: sheep/guardian-dog windrows are permanently stuck (CW-01) and facility `dispose` is rejected by the invariant whenever a windrow exists (CW-02); a second same-day windrow is free (CW-03). The dead-stock and waste-collection deadlines are not part of the compost seam.

## Evidence matrix

| Failure mode | Rejection / outcome | Non-destructive? | Recoverable? | Evidence (class) |
|---|---|---|---|---|
| Overflow | Level clamped to capacity, one `fines` debit (8–18k c), `MANURE_OVERFLOW` notice, `manureOverflowMarks` key | Yes | Yes — haul/apply frees headroom; mark clears below freeboard | `manure-storage.ts:585-620` — source-verified |
| Missed collection | No compost collection exists; `collect_waste`/`wasteCollectionDue` operate on the separate `waste` seam (single `COLLECTION_MISSED` notice + `collect_waste` hint) | Yes | Yes | `waste-system.ts:135`, `:487-530`; `observe-alerts.ts:5684` — source-verified |
| Expired dead-stock deadline | Not part of the compost seam; `deadStockDeadlineHours` (24–72 h) is herd disposal | n/a | n/a | `waste-system.ts:379-400` — source-verified |
| Setback breach | Committed at efficacy × 0.5 with `manure_runoff` violation (free will with fines) | Yes | Yes (no action needed to "recover"; inspection risk persists) | `manure-storage.ts:1007-1065` — source-verified |
| Winter ban | Committed at efficacy × 0.5 with `manure_window` violation; only a state-issued variance lifts it | Yes | Yes — wait for the window or obtain `issue_dnr_variance` | `manure-storage.ts:1076-1089`; `manure-application.ts:183` — source-verified |
| Insufficient spreader capacity | Not modelled — `applyFinishedCompost` has no machine gate (**CW-09**) | n/a | n/a | `manure-storage.ts:979-1145` — source-verified |
| Caller-forged nutrient value | Closed schema (`additionalProperties: false`) has no N/P/K argument; feedstock profile and `finishedKg` are state-derived (`manage_manure` schema) | Yes | Yes | `registry/manure-storage.ts:36-48` — source-verified |
| Caller-forged `animalUnitCapacity` / variance / snow / frozen (via `apply_manure`) | Echoed in `ignoredArgs`; state-derived values win | Yes | Yes | `tools/registry/manure.ts:271-279`, `:433-452`, `:534-555` — source-verified |
| Unknown facility / windrow / field | `NOT_FOUND` / `UNKNOWN_FIELD` / `UNKNOWN_ID` | Yes | Yes | `manure-storage.ts:864-871`, `:934-941`, `:985-991` — source-verified |
| Not cured | `NOT_READY`, windrow untouched | Yes | Yes — turn/cure | `manure-storage.ts:986-989` — source-verified |
| Cap exceeded | `RECORD_CAP_EXCEEDED` (facilities 12, windrows 12, hauls 24/year) | Yes | Yes — retire/apply/haul, or next year | `manure-storage.ts:356-360`, `:883-886`, `:766-770` — source-verified |
| Owner hours exceeded | `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` | Yes | Yes — next phase/day | `registry/manure-storage.ts:77-99` — source-verified |
| Sheep/guardian-dog feedstock | `UNSUPPORTED` at apply; windrow never removable; consumes a 12-slot cap and blocks facility disposal | **No** (record stranded) | **No** | `manure-storage.ts:992-997`; `manure-application.ts:525-528` — **CW-01** (source-verified) |
| Facility `dispose` with a windrow | `dispose` drops the facility, then `assertManureStorageState` throws → dispatcher returns `VALIDATION_ERROR`/`INVARIANT_VIOLATION` and discards the candidate state | Yes (rejected before commit) | Partial — apply the windrow first; unreachable for CW-01 | `registry/manure-storage.ts:347-360`; `invariants-extra.ts:1565-1578`; `dispatcher.ts:1660-1676` — **CW-02** (source-verified) |
| Same-day second cured windrow | Charge skipped (`costCents: 0`), raw nutrients still applied | Yes (money/nutrients asymmetry) | Exploit-shaped — needs a fix | `soil-amendments.ts:236-246`; `manure-storage.ts:1000-1125` — **CW-03** (source-verified) |
| Applying an already-cured windrow twice | Second apply is `NOT_FOUND` (windrow removed) | Yes | Yes | `manure-storage.ts:984-989` — source-verified |
| Turning a cured windrow | `ALREADY_CONTAINED` | Yes | Yes | `manure-storage.ts:942` — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `manage_manure` actions and their required keys (`registry/manure-storage.ts:130-190`).
- **Registration and availability predicate:** phase `M/A/E`; no separate state gate besides the handler preconditions.
- **Handler:** `manureStorageToolEntries`; `apply_manure` in `registry/manure.ts`.
- **Engine mutation:** rejection paths in `registerManureFacility`, `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `drawManureFromStorage`, plus `assertManureStorageState`/`assertManureStorageMassConservation` in the dispatcher guard chain (`dispatcher.ts:1660`).
- **Scheduler / Night caller:** overflow in `advanceManureStorageNight` (`finance-system.ts:184`); waste collection in `advanceWasteNightTick`; the herd/dead-stock path is separate.
- **Persisted state and invariants:** no partial writes on refusal (handler returns the original `state`); the invariant throw is converted to `VALIDATION_ERROR` before commit.
- **Observation / alert:** rejected calls return a specific code and data; notices carry `enablingTool` via `noticeEnablingTool`.
- **Ledger / NAV settlement:** only overflow/cure/amendment actuals post; no mint on refusal paths (except the CW-03 asymmetry).
- **Exact source symbols:** `manureStorageSafe`, `MANURE_STORAGE_KINDS`, `assertManureStorageState`, `assertManureStorageMassConservation`, `recordViolation`, `manureVarianceActive`, `manureSetbackCheck`.
- **Evidence class:** source-verified.

## Findings referenced

- **CW-01 [High]** — permanently stranded sheep/dog windrows.
- **CW-02 [High]** — dispose blocked by windrow invariant.
- **CW-03 [Medium]** — same-day free second windrow.
- **CW-09 [Medium]** — insufficient spreader capacity is not modelled.

## What would change the verdict

Fixing CW-01 and CW-02 (and making dispose a declared `PRECONDITION_FAILED`) plus CW-03 would make Stage 8 **Fully functional (source)**.
