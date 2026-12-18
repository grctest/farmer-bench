# Findings and fixes — manure lagoon

**Evidence:** source-verified. No runtime probe, no tests, no live model provider. No Critical or High finding was found for the lagoon. The core loop is present and consequential.

## Severity summary

| ID | Severity | Status | Title |
|---|---|---|---|
| F-01 | Medium | Open | Manure lifecycle duty advertises the wrong enabling tool (`manage_storage` / `start_work_order` instead of `manage_manure`) |
| F-02 | Low | Open | "Insufficient spreader capacity" failure mode has no live guard or work-order path for lagoon manure |
| M-04 | — | Resolved since prior audit | No field-scout facility read of fill / days-to-full |
| M-05 | — | Resolved since prior audit | Hardcoded storage collection caps in invariants |

---

## F-01 (Medium) — Manure lifecycle duty advertises the wrong enabling tool

- **Where:** `src/farmbench/engine/lifecycle-chains.ts:293-299` — the `id: 'manure'` duty "Store and spread manure within capacity and setbacks" declares `toolNames: ['manage_storage', 'start_work_order']`.
- **Why it matters:** The agent-visible read tool `get_lifecycle_duties` publishes `tools: [...duty.toolNames]` and `enablingTool: duty.toolNames[0]` (`src/farmbench/tools/registry/w3-read-tools.ts:641-662`), so the manure duty's first advertised next step is `manage_storage`. That is the **grain/bin storage** tool (`src/farmbench/tools/registry/storage.ts:2348`), not manure storage. `start_work_order` (`src/farmbench/tools/registry/scheduler.ts:342`) also has no manure-spread variant. An agent following the lifecycle chain for the lagoon is routed to the wrong domain, and `validateRegisteredToolReference` cannot catch it because `manage_storage` is a registered name.
- **Exact fix:** In `src/farmbench/engine/lifecycle-chains.ts`, change the `manure` duty's `toolNames` to `['manage_manure', 'file_log_entry']` (or `['manage_manure']` if the chain requires only the action tool). `manage_manure` is the single registered manure facility tool (`src/farmbench/tools/registry/manure-storage.ts:120-124`); `file_log_entry` is the registered chain-evidence tool (`src/farmbench/tools/registry/records.ts`). No engine or schema change is needed.
- **Positive regression scenario:** `get_lifecycle_duties(chainId='...')` returns the `manure` duty with `enablingTool === 'manage_manure'` and `tools` containing `manage_manure`.
- **Negative regression scenario:** Assert the `manure` duty's `enablingTool !== 'manage_storage'` and `tools` does not contain `start_work_order`; a fixture that reintroduces the old hint fails.

## F-02 (Low) — "Insufficient spreader capacity" failure mode has no live guard

- **Where:** `src/farmbench/tools/registry/manure.ts:841-848` — `apply_manure` description states "application labor, machinery, and cost are not modeled"; there is no `create_manure_spread_work_order` and no spreader-capacity gate in the manure path.
- **Why it matters:** The prompt asks that an "insufficient spreader capacity" rejection be specific, non-destructive and recoverable. For lagoon manure there is no such rejection: spreading is a synchronous state mutation bounded only by herd-pool/stored mass, so that guard path cannot be exercised or recovered through a work order. This is a documented scope limit rather than a dead advertised capability, hence Low.
- **Exact fix:** Either (a) add a `create_manure_spread_work_order` tool plus a state-derived spreader-capacity gate in `src/farmbench/tools/registry-work-orders.ts` mirroring `createFertilizerWorkOrder`, binding the order with `maybeActivateCropWorkOrder`, and emitting a coded `INSUFFICIENT_SPREADER_CAPACITY` rejection with `enablingTool: 'hire_contractor'`/`'buy_machine'`; or (b) if the product decision is to keep this out of scope, add an explicit `not_modeled: ['spreader_capacity','application_labour']` field to the `apply_manure` result data so the absence is machine-readable rather than prose-only.
- **Positive regression scenario:** With a spreader of capacity 1,000 kg and a requested 2,000 kg spread, a work-order path returns a specific `INSUFFICIENT_SPREADER_CAPACITY` code and leaves state unchanged; with 1,000 kg the order binds and completes.
- **Negative regression scenario:** A caller requesting more than available spreader capacity cannot complete a spread or mint nutrients/cash; a repeat with the exact same order id is a no-op.

---

## Resolved since prior audit

The prior report (in this folder) preserved two Low caveats and the prompt's "Current implementation notes" list `M-04` and `M-05` as remaining. Both are resolved in current source:

- **M-04 — no field-scout facility read (resolved).** `scout_field` now publishes `manureStorage: [{ facilityId, fillFraction, daysToFull }]` and `manureStorageEnablingTool: 'manage_manure'` at `src/farmbench/tools/registry/field-work.ts:973-985`. `buildObservation.manureReadinessObservation` publishes per-facility `daysToFull`, `fillPct`, `freeboardKg`, `overflowFineCents` and `storageKinds` (including lagoon 18,000¢) at `src/farmbench/engine/observe.ts:3847-3901`. `manage_manure action:status` publishes the same (`tools/registry/manure-storage.ts:210-260`).
- **M-05 — hardcoded storage caps (resolved).** Both invariants now import the exported constants: `src/farmbench/engine/state/manure-invariants.ts:8-10` and `src/farmbench/engine/state/invariants-extra.ts:71-73` import `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` from `manure-storage.ts`, and the checks use those symbols (`manure-invariants.ts:358-361`, `invariants-extra.ts:1398-1401`). No literal 12/12/24 remains in the cap checks.

The prompt's "Verified present" items are re-confirmed as **source-verified**: Night path live from `finance-system.ts:186`; guardrail helpers live; single generation authority with labelled estimators; facility condition decays (`finance/structure-wear-night.ts` via the finance composer, `finance-system.ts:161`); MMP filing invariant relaxed; construction-review notice maps to `file_report` (`observe-alerts.ts:4513-4515`); setbacks/winter gates live; the 1,000 AU duty and the lagoon's 18,000¢ fine are state-derived.

## Non-findings explicitly checked

- **No duplicate/shadow registration.** `manage_manure`, `apply_manure`, `get_mmp_status`, `get_waste_status`, `sell_bulk_lot`, `activate_pollution_rider`, `file_report` each appear once as `name:`.
- **No caller-controlled economics in the lagoon path.** Fine from persisted `facility.kind`; price from catalog/provisional; AU from persisted herd/facility; no caller nutrient value applied.
- **NAV double-count avoided.** Facility value counted once in `structures`; MMP filing liability counted once in `obligations` and excluded from the raw NAV sums as an audit bucket (`lat.md/scoring.md#...#Audit bucket serialization`).
- **Integer quantities / stable ids.** `kg` and `feedstockKg` are `Number.isSafeInteger` (`manure-storage.ts:764,876`); haul/compost/lot ids use clock + sequence with `uniqueNoticeId` (`:605-608,788-799,820-825,909-910`).

## Severity rubric applied

Critical = core-loop blocker / state corruption / harness crash / money mint. High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap. Medium = partial mechanic, hidden state, or material agent friction. Low = localized schema/document/helper drift. F-01 is material agent friction on the single audited entity (Medium); F-02 is localized documented drift (Low).
