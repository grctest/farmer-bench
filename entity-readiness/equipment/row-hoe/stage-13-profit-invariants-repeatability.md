# Stage 13 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Ledger reconciles purchase, diesel, attach/travel, service, breakdown, parts, lay-up, resale | `engine/ledger.ts#postLedgerEntry:132-192`, `#assertLedgerBalanced:214`; `engine/effects.ts:104-137`; posting sites in `tools/registry/machinery.ts:463-483,559-606,741-758`, `tools/registry/machinery-repair.ts:236-262`, `tools/registry/machinery-auction.ts:388-421`, `engine/scheduler/index.ts:1212-1246`, `engine/machinery-system.ts:1012-1029,1196-1213` | `source-verified` | Settled | Pass structurally — every listed cost has a balanced posting site |
| Weed reduction / injury actually booked | `engine/crop-operations.ts:1051-1090`; `engine/application-constraints.ts#mechanicalSeedbankAfter:772-784` | `source-verified` | Effective | Partial — seedbank/persistence are real; there is no direct ledger credit and no timing/skill injury (`RH-012`) |
| Condition, hours, service and weed memory persist into a second season | `state.machinery.machines`, `state.fields[].weedSeedbank`, `engine/tick.ts#runTick:80-112`; year rollover uses `yearIndex` in `dayOrdinal` (`engine/machinery.ts:368-376`) | `source-verified` | Durable | Pass structurally — no cross-year reset of condition/hours/seedbank; `layUpRequested` re-fires (`RH-006`) |
| Guard paths fail safely | stage-12 matrix; `engine/state/invariants.ts:790-844` | `source-verified` | Repeatable | Partial — most guards are specific, but `RH-001`/`RH-003` mint or distort outcomes |
| Fixed-seed 365-day run reaches terminal state without harness faults | reference baseline `docs/reference/scripted-year-baseline.json`, `README.md:3-5`, `CHANGELOG.md:5-7` | `committed-artifact` | Repeatable | **Not verifiable** — no authorized dispatcher probe; published seed-3 profit is generic, not row-hoe-specific |
| Row-hoe profitability can be inferred from reference or one seed | `README.md:3,5,48` | `committed-artifact` | Economic | **No** — prompt §2 forbids the inference; economic verdict is `Not verifiable` |

## Full end-to-end trace

- **Public tool / exact schema:** full persona path `buy_machine` → `configure_machine` → `start_work_order(operation:'weed', tool:'row_hoe')` → `activate_work_order(machineId:<tractor>, attachmentId:<hoe>, operatorId)` → `refuel`/`schedule_maintenance`/`repair_machine` → `lay_up_machine` → `sell_machine` or auction list/settle/relist; each schema enumerated in stages 1–11.
- **Registration / availability:** one registry entry per tool (`tools/registry.ts:380-441`); `providerVisibleTools:520-522`; `availableToolsForState:498-517`; dispatcher idempotency/phase gates (`runner/dispatcher.ts:775-798,798-875`).
- **Handler:** handlers are synchronous and state-transactional; rejection paths return unchanged state.
- **Engine mutation:** machinery wear/service/breakdown/cold (`engine/machinery-system.ts`), work-order progress and cost posting (`engine/scheduler/index.ts`), crop effect (`engine/crop-operations.ts`), ledger via `applyEffects`.
- **Scheduler / Night caller:** 4 phases/day, 365 days; Night runs scheduled maintenance, lay-up, cold exposure, delivery and fuel notices (`engine/machinery-system.ts:301-314`).
- **Persisted state + invariants:** `assertStateInvariants` at tick/effect/read boundaries; `assertLedgerBalanced`; scoring NAV machinery bucket (`engine/scoring.ts:461-462,549,571`).
- **Observation / alert:** status, observation opportunities and work-order alerts as traced in stages 3–12.
- **Ledger / NAV settlement:** each cost has a single posting; machine removed before proceeds counted; no double count.
- **Callers / rollback / duplicates / units:** source-verified; second-season behavior is structural, not runtime-demonstrated.
- **Evidence class:** `source-verified` for structure; `committed-artifact` for reference claims; **no** `runtime-probed` claims.

## Source-derived arithmetic (no runtime implication)

- Buy 400000¢; used 210000¢ at condition 58 / 2000 h; lease 9000×12 = 108000¢.
- `machineWorkRateFactor(58) = 0.8 + (18/30)×0.1 = 0.86`; a fresh hoe is 1.0; grounded below 40.
- Wear `min(5, h×0.5×0.1×mult)` in season, `wearFactor 2` when freezing; mud 2.5 / frozen 1.6 / forced ×1.5.
- Scheduled service charge at condition 58: `max(round(400000×42/100)+12000, round(400000×0.02)+12000) = 180000` vs advertised 20000¢ (`RH-004`).
- Auction gross `book × condition/100 × 1/(1+hours/4000) × max(0.4, 1−0.04·years) × (1±0.10)`; net `gross − 3% − 15000¢`; relist 7500¢.

## Finding references

- `RH-001`, `RH-003` — economic results are not trustworthy even if a probe were run (Critical/High).
- `RH-004`, `RH-009` — cost and residual basis drift (High/Medium).
