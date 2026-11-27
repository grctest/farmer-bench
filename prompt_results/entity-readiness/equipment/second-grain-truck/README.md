# Second grain truck — individual-entity readiness audit

Audit target: one machine entity, `grain_truck_second` ("Second grain truck"), the second unit of the 25-short-ton grain-truck class. Question: is this one machine simulated end to end, and does adding it actually parallelise harvest hauling?

## Audit frame (recorded before evidence use)

| Field | Value |
|---|---|
| Persona | AI agent running a full 365-day season; buys the second truck and tries to prove the extra capital earns its keep by parallel hauling |
| Fixed seed | 3 (published profitable reference seed; chosen for framing only — **no dispatcher probe run**) |
| Ruleset | `standard` (default; `realism_v1` differences called out where relevant) |
| Opening scenario | `standard` / canonical (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`, value `standard`) |
| Horizon | 365 days / 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`) |
| Runtime | **Not re-probed.** No `bun test`, no check chain, no live provider, no dispatcher probe authorized. All findings are source-verified or committed-artifact unless labelled otherwise. |
| Source date | Current tree at audit time; `lat.md/` read as intent map only (`_current map_` files: agent-readiness, remediation-state, code-quality-improvements, tool-catalog, tool-plumbing, tools, navigation). `plans/`, `deferred/`, and prior audit folders were not used for status. |

Evidence classes used below:

- **source-verified** — read directly from current `src/` in this audit.
- **committed-artifact** — published data/reference file (catalog JSON, reference baseline) whose contents were read, not re-executed.
- **runtime-probed** — would require an executed dispatch; **none in this audit**.
- **historical** — prior audit/prompt claim, kept only for ID/probe continuity; not treated as current proof.

## Verdicts

| Dimension | Result |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | The truck is a real, independent machine asset: it is catalog-loaded, buyable/leaseable at the published prices and lead time, wears/breaks down/lays up/repairs/auctions per own `machineId`, raises scheduler truck slots from 1 to 2, and survives ticks, invariants and NAV. But the haul work-order path does not bind a truck at all, the truck-specific physical/compliance gates are advisory-only or caller-controlled, and the distance-fuel and 500 km service mechanics are dead. |
| Economic result | **Not demonstrated / structurally impaired.** The second truck's benefit is capped by a single shared receiving queue whose every buyer maps to one key with a 5,000 bu/day cap (plus NPC queue), so a second truck re-orders the same queue rather than relieving it. Distance-based fuel burn is mis-modeled (10 L/h fallback instead of 0.35 L/km). A source-only audit cannot assert 365-day profitability for this entity on any seed. |

## Finding counts

| Severity | Count | IDs |
|---|---:|---|
| Critical | 1 | F-SGT-01 |
| High | 4 | F-SGT-02, F-SGT-03, F-SGT-04, F-SGT-05 |
| Medium | 2 | F-SGT-06, F-SGT-07 |
| Low | 1 | F-SGT-08 |

Top findings:

1. **F-SGT-01 (Critical)** — completed `haul_grain` orders are settled by two independent completion call sites; double-settlement can mint a duplicate inventory lot ID (next-tick invariant fault) or spuriously fail a haul.
2. **F-SGT-02 (High)** — `fuel_l_per_km = 0.35` has no consumer; trucks burn an unpublished 10 L/h fallback, so distance fuel and tank radius are fiction.
3. **F-SGT-03 (High)** — all buyers share one `elevator` receiving key capped at 5,000 bu/day; the second truck cannot relieve the receiving bottleneck.
4. **F-SGT-04 (High)** — haul binding never checks the specific truck/payload/GVW/spring-axle limit; those helpers have zero callers.
5. **F-SGT-05 (High)** — the CDL exemption gate takes a caller-supplied `distanceKm` and exempts the owner; the 150-mile rule is bypassable.

## Stage documents

Each stage carries: evidence matrix; full trace (public tool/action + schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, source symbols with `file:line`, evidence class); and a 7-gate verdict.

1. [Stage 1 — Identity, catalog and acquisition](stage-01-identity-catalog-acquisition.md)
2. [Stage 2 — Work enabled and compatibility](stage-02-work-enabled-compatibility.md)
3. [Stage 3 — Best and worst field conditions](stage-03-field-conditions.md)
4. [Stage 4 — Settings and calibration](stage-04-settings-calibration.md)
5. [Stage 5 — Operation, capacity, buffers and refuelling](stage-05-operation-capacity-refuelling.md)
6. [Stage 6 — Wear, service and breakdown](stage-06-wear-service-breakdown.md)
7. [Stage 7 — Repair and parts](stage-07-repair-parts.md)
8. [Stage 8 — Winter lay-up and cold start](stage-08-winter-layup-cold-start.md)
9. [Stage 9 — Interaction with storage/handling](stage-09-storage-handling-interaction.md)
10. [Stage 10 — Resale, auction and NAV value](stage-10-resale-auction-nav.md)
11. [Stage 11 — Failure modes and recovery](stage-11-failure-modes-recovery.md)
12. [Stage 12 — Profit, invariants and repeatability](stage-12-profit-invariants-repeatability.md)

Supporting:

- [Findings and fixes](findings-and-fixes.md) — ranked list, exact fixes, positive/negative regressions.
- [Verification](verification.md) — trace coverage, gate roll-up, what source-only proves and what it cannot.

## Scope note

`grain_truck_second` appears in exactly one source file: `catalog/data/equipment.json:275`. No TypeScript symbol names it. Every tool operates on a generated `machineId` (`M-N`) and resolves the catalog by `equipmentId`, so the second truck is reachable only through generic machinery tools — there is no truck-specific tool, notice, or hard-coded alias. That is the central shape of this audit: strong generic asset plumbing, weak truck-specific semantics.
