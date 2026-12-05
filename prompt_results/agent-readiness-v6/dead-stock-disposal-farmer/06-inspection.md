# Stage 6 — Inspection

Verdict: **Partially functional**. Waste inspection is live at Night in
**two** passes with different scopes/seeds (sampled duty charges in the
waste tick; spill/collection liability in automations), dead-stock enters
only the first and only when sampled, and no tool previews the inspection
(DS-04 confirmed in substance, extended).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| Waste Night tick inspection | finance Night lending slot | `advanceWasteNightTick` inspection block | `chargeWasteDuty` per sampled missed duty (dead_stock 22000c), stamp per day/duty | finance Night (`lending-night`) | `programsState.applications` stamps | `NOTICE-WASTE-INSPECTION` (unique id) | duty postings via chargeWasteDuty | `engine/waste-system.ts:628-699`; `engine/finance/lending-night.ts:181` | Partial — DS-G7 |
| Automation inspection | standing Night automations | `advanceWasteInspectionNight` (night phase + waste seam required) | liability posting min(cash, outcome) | `runNightAutomations` from scheduler Night | none persisted (notice only) | same notice-id base (unique-ified) | fines/cash posting | `engine/automation.ts:407-495,513`; `engine/scheduler/index.ts:2041` | Partial — DS-G7 |
| Sampling / outcome | engine pure | `sampleWasteDutiesForInspection` (3 of 11, `events` stream), `wasteInspectionOutcome` | none itself | both passes above | — | sampled/missed/standing/liability | rider-adjusted liability | `engine/waste-system.ts:828-851,1018-1056` | Pass (pure) |
| `get_waste_status` preview | operations `*` | stage 1 | none | n/a | collection only | **no inspection/dead-stock preview** | none | `tools/registry/operations.ts:82-162` | Not functional (preview) |

## Trace

- Waste-tick scope (628-699): missed = uncontained spill + dead-stock
  overdue by **count comparison** (`disposes >= deaths.length`, 647-650 —
  third pairing semantics, neither `>` nor `>=`-paired; also resurrects
  after care-cap truncation, stage 4). Outcome samples 3/11 duties with
  seed `waste-night:<y>:<d>`; only sampled misses charge (`chargeWasteDuty`,
  dead_stock = 22000c in `DUTY_COST_CENTS:117`), once per day/duty stamp.
  An undisposed herd whose duty is not sampled pays nothing here that night
  (compounding in stage 4 still applies — separate authority).
- Automation scope (407-495): missed = collection-missed
  (`container_return`) + uncontained spills only — **dead_stock never
  enters this pass**; liability = pollution rider math over spill size,
  sampled with the run seed. Requires `extendedSystems.waste` present.
- **Dual-authority double-charge risk (DS-G7, Medium):** on a night with an
  uncontained spill, both passes can sample `spill_cleanup`/liability and
  post (45000c duty and/or spill-penalty liability), each with its own
  once-per-day stamp/notice — no shared idempotency key. Notices share the
  `NOTICE-WASTE-INSPECTION-<y>-<d>` base, unique-ified into suffixed twins.
- DS-04 re-confirmed: no preview surface exists (`get_waste_status`:
  collection due only; observation disposal slice: stage 1). The agent
  learns inspection outcomes only from Night notices after charges post.
  `pollutionRiderPremiumCents` (860-865) / rider activation exist as
  read-side math (`pollutionRiderFor:907-918` consumed by waste tick).

## Gates

Executed ✓ (both passes live in Night chain). Effective: Partial (sampled,
dual). Observable: Partial (post-hoc notices; no preview). Settled: Partial
(DS-G7 double-charge). Repeatable ✓ nightly stamps.
