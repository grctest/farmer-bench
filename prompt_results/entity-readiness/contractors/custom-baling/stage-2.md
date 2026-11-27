# Stage 2 — What a baling hire actually does versus what it only records

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified**; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `baling` accepted by `hire_contractor` (`machinery.ts:953-970`) |
| Reachable | Pass | phase `M/A/E`, external-labour gate |
| Executed | Pass (source) | `opMap.baling = 'bale_straw'` (`machinery.ts:1229`); effect chain leaves `effectNote = 'recorded'` |
| Effective | Pass | records crew-days/week/field/acres/locked cost; **does not** cure hay, set moisture or create feed |
| Observable + recoverable | Partial | tool description says "recorded"; `buildObservation` does not name the recorded-only cost (CB-04) |
| Settled + durable | Pass | cost posted once; booking persists in `state.scheduled` |
| Repeatable + economical | Pass (source) | no hidden feed path on a second cycle |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Bale hire records crew-days, week, field, acres, locked cost | `machinery.ts:1092-1189` (`crewDays`, `startWeek`, `supplierId: fieldId`, `acres`, `lockedCostCents`) | source-verified | Pass |
| Immediate bale hire records work order with `operation: bale_straw` | `machinery.ts:1369-1390` | source-verified | Pass |
| No baling branch in effect chain → `effectNote = 'recorded'` | `machinery.ts:1238,1239-1316` (branches only harvest/spray/till/plant) | source-verified | Pass |
| Night settlement applies no baling field effect | `engine/coop-system.ts:321-399` (only spraying/plant/drill/till) | source-verified | Pass — no hidden caller mints feed |
| Owned-baler `bale_straw` → bedding is a separate work-order path | `engine/crop-operations.ts:1041,1278-1311` | source-verified | Pass — distinct from contractor hire |
| Farmer-owned curing/moisture risk remains live | `engine/forage.ts:448-522` (`baleForage`), `engine/forage.ts:788` (ready-to-bale alert) | source-verified | Pass |
| No caller of `hire_contractor` calls `baleForage` | grep of `src/farmbench/**`: only `forage.ts`/`registry-work-order-forage.ts` reference `baleForage`; `machinery.ts` does not import it | source-verified | Pass (absence of hidden feed effect) |
| Tool discloses recorded-only semantics | `machinery.ts:893` description; no `buildObservation` text | source-verified | Partial (CB-04) |

## Full trace

- **Public tool/action + schema:** `hire_contractor` with `{service:'baling', fieldId, acres, startDay|bookOnly}`; future path at `machinery.ts:1016-1191`, immediate path at `1192-1424`. Schema keys from `input-schema-fallbacks.json`.
- **Registration/availability predicate:** `registry.ts:498-517`; `hire_contractor` phase `M/A/E` (`machinery.ts:891`).
- **Handler:** `machinery.ts:894-1425`; `baling → bale_straw` at 1229; no effect branch at 1239-1316 leaves `effectNote` as the `'recorded'` initializer (1238).
- **Engine mutation:** booked crew-days drawn via `bookContractor` (`contractor-capacity.ts:265-318`); `state.scheduled` gets a `contractor_booking` item (`machinery.ts:1149-1159`); immediate path appends a `complete` work order (`machinery.ts:1370-1390`) and posts ledger (`1317-1329`). No call to `baleForage`, no inventory lot minted, no `moisturePct` set.
- **Scheduler/Night caller:** `settleDueContractorBookings` (`coop-system.ts:402-515`) is wired via `labor-system.ts:606-611` into `runNightDomainPasses`; its field-effect helper `contractorBookingFieldEffect` (`coop-system.ts:321-399`) returns state unchanged for `baling`, so settlement debits cash but creates no hay.
- **Persisted state + invariants:** `scheduled` item carries `amountCents: lockedCostCents`, `quantity: crewDays`, `supplierId: fieldId` (`machinery.ts:1149-1159`); `assertStateInvariants` checks scheduled id uniqueness (`invariants.ts:831-832`) but not booking amounts (see CB-01).
- **Observation/alert:** `observe-views.ts:2372-2384` exposes booking amount/due day; no curing-window or recorded-only alert exists (`observe-alerts.ts` has no contractor/bale lines). CB-04.
- **Ledger/NAV settlement:** `contractor_expense` debit + `cash` credit once (`machinery.ts:1317-1329`; `coop-system.ts:480-492`); `scoring.ts:813-853,864-882` reads cash/inventory, so NAV falls by the cost with no offsetting feed asset.
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**; design intent in `lat.md/machinery-labor.md:43-47` is **committed-artifact** context only.

## Stage verdict

Recorded-only behavior is **source-verified**: a paid bale hire does not cure wet hay or create feed. The gap is disclosure (CB-04), not a hidden feed effect.
