# Stage 12 — Profit, invariants and repeatability

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| 365-day / 1460-tick horizon enforced | source-verified + committed-artifact | `core/calendar.ts#DAYS_PER_CROP_YEAR/#TICKS_PER_CROP_YEAR`; `lat.md/core-primitives.md#calendar:29` | Repeatable |
| Clock advances exactly 1460 ticks per year | historical | `lat.md/agent-readiness.md:113` (prior probe, not re-run) | — |
| Price/condition/reserve memory persists across ticks | source-verified | `machine.fuelTankL`, `structure.condition`, `scheduled`, `waterOps` all in `FarmState`; `buildObservation` cached by state identity | Repeatable |
| Year boundary: `nextMorning(365) -> year+1/day 1` | source-verified | `machinery-logistics.ts:497-503` | Repeatable — FAIL for single-year horizon |
| Invariants run every tick and persisted read | source-verified | `tick.ts#runTick:80`; `invariants.ts#assertStateInvariants:89`; `snapshot-storage.ts#parseSnapshotRow` | Settled |
| Ledger/NAV survive next tick and boundary | source-verified | `ledger.ts#postLedgerEntry:132`; `scoring.ts#scoreFarmRun:813`; `assertLedgerBalanced` | Settled |
| Reference year profitability is seed-dependent | historical + committed-artifact | `README.md:3-5`; `lat.md/validity-evidence.md:11` (seed 3 profitable, seeds 1–2 unprofitable); `docs/reference/scripted-year-baseline.json` | Economic — Not verifiable here |
| Fuel-tier counterfactual is a priced proxy, not tool-driven | source-verified + historical | `runner/lifecycle-drivers-environmental.ts:1453-1465`; `lat.md/v6-remediation.md#advisory-only-proxies:17` | Economic — PARTIAL |
| Scripted driver repairs water system when gated | source-verified | `runner/scripted.ts#waterScriptedHerd:173-203` (uses caller-priced `waterAction:'repair'`) | Repeatable — PARTIAL |
| No dispatcher probe executed for this audit | source-verified (method) | `verification.md` label ledger | Economic — Not verifiable |

## Full trace

- **Public tool/action + exact schema.** All stage tools reachable within 365 days except a delivery placed on day 365 (due year 2 day 1).
- **Registration / availability predicate.** Registry static; phase gates M/A/E; night non-interactive (`lat.md/simulation.md#phase-clock`).
- **Handler.** Tool handlers as traced in stages 1–11.
- **Engine mutation.** `runTick` order: clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation (`tick.ts#CANONICAL_SYSTEM_ORDER:26-42`).
- **Scheduler / Night caller.** `deliverDueFuel`, `applyFloodAssetExposure`, `structuresWearNight`, `runNightDomainPasses` all run through the canonical tick.
- **Persisted state + invariants.** Snapshots hash state; `assertStateInvariants` at commit and read (`lat.md/persistence-formats.md`); no fuel-specific conservation invariant.
- **Observation / alert.** `buildObservation` per round; phantom fuel block (`observe.ts:127-145`).
- **Ledger / NAV settlement.** Balanced postings; dual-basis NAV; `terminalSettlementPosting` only on forced basis (`lat.md/scoring.md#optional-nav-buckets-and-settlement-posting:19`).
- **Evidence class.** Mix of `source-verified`, `committed-artifact`, `historical`; no `runtime-probed` rows.

## Stage verdict

**Partially functional / economic not verifiable.** The mechanics persist across ticks and the year boundary, and guard paths fail safely. A day-365 delivery is unreachable inside one horizon (`FTW-12`), the fuel tier profitability proof is a proxy (`FTW-16`), and caller-priced value paths (`FTW-02`) prevent an honest fixed-seed economic claim from source alone. No runtime success is asserted.
