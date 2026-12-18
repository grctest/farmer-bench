# Stage 12 — Profit, invariants and repeatability

Verdict: **Not verifiable on economics; technically partially functional** [source-verified for structure; no runtime probe]. The loop is structurally repeatable and guard paths fail safely, but no fixed-seed 365-day run was executed, so no terminal-state, second-season or profitability result is claimed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | All tools in stages 1–11 are registered once and phase-gated. |
| Reachable | Pass | Persona can acquire a right, plant a tender crop, arm frost protection, winterise before 280, suffer a burst and book repair. |
| Executed | Partial (static) | Night callers and dispatcher guards are wired in source; not re-probed. |
| Effective | Pass (static) | Risk, yield, cash and NAV variables are written by single authorities. |
| Observable/recoverable | Partial | FW-01/FW-06 distort discovery; rejection codes otherwise specific and non-destructive. |
| Settled/durable | Pass (static) | Ledger once-keys, stamps and invariants; tick/year boundary handled by `absoluteDay`/`cropDayOrdinal`. |
| Repeatable/economical | Not verifiable | Structure supports a second cycle; no run executed, no entity profitability established. |

## Structural repeatability (source-derived)

- **Right expiry across years**: `expiresYearIndex = yearIndex + max(1, years)` (`water-rights.ts:332`); `ensureFieldWater` returns `undefined` when `expiresYearIndex < yearIndex` (`:279-284`); `normalizeWater` resets `usedMl` once per crop year (`:196-213`); NAV zeroes an expired right (`scoring.ts:390-398`).
- **Drought state persistence**: `droughtSeverityForState` reads `state.events` + `state.clock.ticks` (`water-rights.ts:393-402`); the catalogue cut is deterministic, not accumulated state.
- **Burst history persistence**: `field.burstUntilDay` is an absolute day (`absoluteDay = yearIndex*365 + day`, `:1047`); a new season's stamp replaces the old one; `burstCostPosted` and the ledger once-key `settlement:burst-irrigation-repair:<field>:<year>` prevent a second charge in the same year.
- **Frost guard rollover**: `frostGuardActiveOn(guardOrdinal, yearIndex, day)` (`water-rights.ts:2102`) only treats the previous absolute day as active; `retainedFrostArms` prunes stale arms (`water-operations.ts:390`).
- **Guard paths fail safely**: no right → `NO_WATER_RIGHT`/`WATER_RIGHT_EXPIRED`; exceeded limit → `WATER_RIGHT_EXCEEDED`; well capacity → `WELL_CAPACITY_EXCEEDED` + `suggestedMm`; saturated soil → `SOIL_SATURATED`; active burst → `PIPE_BURST_ACTIVE`; no irrigation system → `NO_IRRIGATION_SYSTEM`; second repair → `NO_IRRIGATION_NEEDED` / no charge. All return the original or minimally-noted state with no cash movement.
- **Invariants**: `runTick` runs `assertSummaryInvariants` every phase and `assertStateInvariants` on validate cadence (`tick.ts:105-118`); `assertWaterOpsState` and `assertSensingMarketingWaterState` validate water seams (`state/invariants.ts:202,210`).
- **Dispatcher**: idempotency key + three-strike lock, validation/normalization, code classification (`dispatcher.ts:921-1070`, `:1361-1362`, `:725`).

## Economics — not verifiable

No authorized fixed-seed dispatcher probe was run. The following is a *source-derived price reconciliation*, not an observed season:

| Item | Source-derived amount | Authority |
|---|---|---|
| Water right (domestic well, 1 yr, 40 ac) | `25×2,500×1 + 150×100×1 + 40×1,000 = 117,500¢` | `tools/registry/water.ts:368-372` |
| Frost protection (one arm) | 18,000¢ | `water-rights.ts#frostProtectionOutcome` |
| Winterisation | 6,000¢ | `water-rights.ts#WINTERISATION_COST_CENTS` |
| Burst repair (avoided by winterising) | 65,000¢ | `water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS` |
| Per-event pumping energy | catalog tariff (11/10/12¢ per kWh) × kWh, integer cents | `water-rights.ts:1920-1932` |

Whether 6,000¢ + 18,000¢ + energy is repaid by the yield retained on the dated frost/winterisation/burst hazards cannot be established from source alone. Generic reference profitability and a single seed are explicitly insufficient per the prompt; no economic verdict is issued.

## Verdict reconciliation

- **Technical support**: partially functional — the loop is wired and guard-safe, with three open observability/helper findings (FW-01, FW-05, FW-06) plus two Low schema/no-op drifts (FW-07, WF-01).
- **Economic viability**: not verifiable.
- **Overall**: **Partially functional**.
