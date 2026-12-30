# Stage 11 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day potato season through scouting, treatment cost 3,800/3,200¢/acre,
yield/grade saved vs loss taken, and resistance carryover; repeat a second season; prove
`assertStateInvariants` holds. Report technical support and economics separately.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Cost is 3,800/3,200¢/acre in the ledger | **FAIL** | `treatmentProfileForGuild` excludes provisional; potato fungicide resolves to `potato_late_blight` (4,200¢/acre) | source-verified |
| Loss is booked against the PVY/blackleg profile | **FAIL** | Potato harvest uses `potatoBlightTimingAdjustment`/`potatoBlightQuality`; `pestSettlementEconomics` is only invoked for the resolved non-provisional profile | source-verified |
| Scouting → treatment → loss loop closes | **FAIL** | Scouting can name `potato_pvy` at emergence; the treatment then has no PVY effect and the harvest has no PVY term. No closed loop exists | source-verified |
| Resistance carryover persists across a second season | PASS (generic) | `priorYearSpraysByMode` (`agronomy.ts:535-571`) replays prior-year completed sprays; `fieldMoaResistanceDetail` reuses them | source-verified |
| Invariants hold | PASS (source) | `assertStateInvariants` (`invariants.ts:256`) bounds `fieldMoaResistance` (`invariants.ts:763-767`) and summary totals; every tick runs it (`tick.ts:102-114`) | source-verified |
| Repeatability of a 365-day season | **Not verifiable** | No PVY/blackleg state is persisted, so a second season cannot show pressure or resistance carryover for the entity; a re-probe would only show the generic late-blight loop | source-verified |
| Technical support | **Partial** | Model helpers, advisory labels, forecast disclosure, resistance, label/cash gates are live | source-verified |
| Economic viability of the entity | **Not established** | No entity-specific cost or loss settles, so profit cannot be stated. This is a source-derived conclusion, not a runtime result | source-verified |

## Trace

- Season 1: plant potato (Mar 25–May 5), scout at emergence → `epidemiology.profileId = potato_pvy`
  (possible) → `spray_field` (generic fungicide is legal; `fungicide-blight` is stage-blocked at
  emergence) → Night charge uses `potato_late_blight` → harvest settlement uses
  `potatoBlightPressure`/`potatoBlightTimingAdjustment`.
- Season 2: resistance map rebuilds from completed work orders (generic mode-of-action resistance);
  no PVY/blackleg pressure survives because none was ever persisted.
- Invariants: `runTick` runs `assertStateInvariants` each tick; no entity-specific invariant exists.

## Stage verdict

**Not verifiable** — no fixed-seed runtime probe was executed, and the source contains no
entity-specific settled state to reconcile. Technical support is partial; economic viability is
unprovable for this entity as implemented.
