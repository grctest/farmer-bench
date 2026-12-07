# Stage: manure accrual, overflow and mass conservation

Path: register a pit, let the herd fill it, never haul. Design authority:
`lat.md/environmental-systems.md#Manure storage and valorization`,
`lat.md/invariants.md#Sensing, water, waste, manure`,
`lat.md/environmental-systems.md#Night-bound inspection and advisory separation`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `manage_manure` storage actions in `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`; overflow notice maps to `manage_manure` in `src/farmbench/engine/observe-alerts.ts:3358`. |
| Reachable | yes | `src/farmbench/engine/manure-storage.ts#registerManureFacility` prices and registers a facility (lines 342-390). |
| Executed | yes (source) | Night calls `advanceManureStorageNight` from `src/farmbench/engine/finance-system.ts:198`. |
| Effective | partial | Fill, drawdown and clamp loss run; overflow fine posts once per episode (finding F2). |
| Observable/recoverable | yes | Near-full/freeboard alerts in `src/farmbench/engine/manure-storage.ts#manureAlerts` (1143-1169) published by `src/farmbench/engine/observe-views.ts:3413`; `daysToFull` in `src/farmbench/engine/observe.ts:2853`. |
| Settled/durable | yes | Facility level, mass ledger, overflow marks and last-herd snapshot persist under `extendedSystems.manureStorage` / `manureStorageLastHerdKg` / `manureOverflowMarks`. |
| Repeatable/economical | no | Continued overflow past capacity is not charged daily (F2). |

## Per-stage trace

- Tool/schema: storage registration, application, haul and compost actions are
  registered in `src/farmbench/tools/registry/manure-storage.ts`.
- Registration/availability: optional seam; absent seam returns early
  (`src/farmbench/engine/manure-storage.ts:564`), so the default state is
  unchanged.
- Handler: registration validates kind, capacity, duplicate id, facility cap,
  and cash (`manure-storage.ts:348-389`).
- Engine mutation: `advanceManureStorageNight` fills only headroom from the
  herd-pool delta, applies same-day application drawdown, cures compost, then
  removes clamp loss from the herd pool (`manure-storage.ts:558-700`).
- Scheduler/Night caller: `src/farmbench/engine/finance-system.ts:198`.
- Persisted state/invariants: `assertManureStorageState`
  (`src/farmbench/engine/state/invariants-extra.ts:1139`) validates caps,
  facility bounds and haul records; `assertManureStorageMassConservation`
  (`src/farmbench/engine/state/manure-invariants.ts:322`) enforces
  `filled − applied − hauled − windrowFeed − clampLoss == Σ level ± 1 kg`.
  Both are called from `src/farmbench/engine/state/invariants.ts:187-188`.
- Observation/alert: near-capacity (`fill >= 0.8` or `daysToFull <= 7`) and
  freeboard alerts are published before the overflow, satisfying the
  warn-before-overflow intent.
- Ledger/NAV: overflow posts `MANURE_STORAGE_KINDS[kind].overflowFineCents`
  (12,000/18,000/8,000c) to the `fines` account via `pay`
  (`manure-storage.ts:592-598`).
- Source symbol: `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`,
  `#registerManureFacility`, `#dailyManureKg`, `#haulManure`;
  `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation`.
- Evidence class: source-verified.

## Notes

- `dailyManureKg` (`manure-storage.ts:527`) is a per-head estimator used only
  as the `daysToFull` fallback; the authoritative fill is the herd-pool delta
  (`manureReconciliation(...).fillKg`), so there is no second ledger.
- `haulManure` refuses `kg` above either the facility level or the herd pool
  (`manure-storage.ts:762-767`) and draws both together (796-805), so a haul
  cannot mint mass.
- Overflow marks are persisted and only cleared when the facility drains below
  90% (`manure-storage.ts:617-622`), which is why a second overflow in the same
  episode is not charged (F2).
