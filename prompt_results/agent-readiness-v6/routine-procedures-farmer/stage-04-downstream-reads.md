# Stage 4 — Downstream reads

**Question (prompt §3.4):** Do procedure records and scores actually feed welfare, health, sale gates, or observations? Distinguish live consumers from published helpers.

**Stage verdict: Partially functional.** Procedure history is a live input to welfare, observation, cull quote and live-head sale pricing, but the authoritative sale gate's published `procedureMultiplier` has no consumer, so other outlets do not realize the clean-history premium.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | `get_welfare_report`, `get_observation`, cull quote and live-head sale are registered tools. |
| Reachable | Pass | Reads are `'*'`; sale tools require a herd and pass the sale gate. |
| Executed | Pass (static) | Direct call sites exist and read persisted `herd.procedures`; no call-through helper is dead. |
| Effective | Partial | Welfare index and two sale pricing paths change; other sale outlets do not consume the shared multiplier (RP-NEW-04). |
| Observable & recoverable | Pass | `procedureScore`, `procedureSaleMultiplier` and cull class/reason are returned to the agent. |
| Settled & durable | Pass | All reads derive from persisted records; no state mutation on read. |
| Repeatable | Pass | Pure/bounded helpers; `procedureAdjustedSaleCents` throws on a non-finite/negative base rather than silently pricing. |

## Complete trace

- **`engine/routine-husbandry.ts#husbandryProcedureScore (L194-203)`** — the shared score: recent = records where `day - record.day <= 365`; `raw = 0.5 + clean*0.05 - complications*0.12`, clamped `[0,1]` and rounded to 3 dp. Live callers below; **not** merely published. **source-verified**
- **`engine/livestock-welfare.ts`** — `herdWelfare` calls `husbandryProcedureScore(herd.procedures, clock.day)` (L195) and adds `procedurePoints = round((procedureScore-0.5)*6)` to the welfare index (L196-205); the report exposes `procedureScore` (L220). `procedureSaleMultiplier (L231-237)` returns `round((0.97 + score*0.06)*1000)/1000` — bounded 0.97..1.03 for score 0..1, neutral 1.0 at the 0.5 baseline. **source-verified**
- **`engine/observe.ts#buildObservation`** — maps `farmWelfare(state).herds` into `{herdId, procedureScore, procedureSaleMultiplier}` (L559-567); visible through `get_observation`. **source-verified**
- **`engine/livestock-sale-gate.ts`** — imports `procedureSaleMultiplier` (L52) and publishes `procedureMultiplier` on every `livestockSaleGate` result (L312, L494-497). **This field has no consumer anywhere in `src/farmbench`** (grep `procedureMultiplier` → only definition + assignment). **source-verified → RP-NEW-04**
- **`engine/livestock-sale-gate.ts#procedureAdjustedSaleCents (L145-154)`** — validates a finite non-negative base and positive finite multiplier, then `round(base*factor)`. Shared helper, live in two tool paths:
  - `tools/livestock/registry-livestock.ts#cullQuoteForHerd` — `priceCentsPerHead: procedureAdjustedSaleCents(settled, procedureSaleMultiplier(herd.procedures, _state.clock.day))` (L2617-2620).
  - `tools/livestock/registry-livestock.ts#sellLivestock` — `priceCentsPerHead = round(procedureAdjustedSaleCents(settledCullPrice, procedureSaleMultiplier(...)) * welfareMultiplier)` (L2794-2801).
  **source-verified** — RP-01 resolved.
- **No other sale path applies the multiplier** — `sell_product` (registry-livestock-sales.ts), `manageLivestockDepth` auction, and `send_to_processing` do not call `procedureSaleMultiplier`/`procedureAdjustedSaleCents`; grep shows exactly two call sites, both in `registry-livestock.ts`. **source-verified → RP-NEW-04**
- **Health / treatment consumers** — complication treatment is appended to `herd.treatments` (`routine-husbandry.ts:342-344`); `livestock-health.ts#checkLivestockSaleAllowed (L205-249)` and `withdrawalTicksRemaining (L176-184)` gate sale on the longest outstanding course; `herdWithdrawalClocks` (`engine/observe-views.ts`) publishes the countdown; the authoritative gate reports `WITHDRAWAL_BLOCK` with `manage_livestock` enabling hints (`livestock-sale-gate.ts#livestockSaleEnablingTool`). **source-verified**
- **`get_welfare_report`** — `animal-care.ts:884-917` returns `herdWelfare(...)` including `procedureScore`; the report is derived, never stored. **source-verified**
- **Scoring** — procedure records do not name a NAV bucket; their effect reaches NAV indirectly through `healthPct` (terminal herd value via `livestockNavValueCents`) and realized cash on adjusted sales. No direct `procedures` consumer in `scoring.ts` (grep). **source-verified**

## Evidence matrix

| Claim | Class | Source symbol / line | Result |
|---|---|---|---|
| `husbandryProcedureScore` has live callers | source-verified | `routine-husbandry.ts:194`; `livestock-welfare.ts:195,231`; `observe.ts:565`; `livestock-sale-gate.ts:494` | Confirmed (+4 live consumers) |
| Welfare index changes with procedure history | source-verified | `livestock-welfare.ts:195-205,220` | Confirmed |
| Sale price changes with clean history | source-verified | `registry-livestock.ts:2617-2620,2794-2801` | Confirmed (RP-01 resolved) |
| Gate publishes `procedureMultiplier` with no reader | source-verified | `livestock-sale-gate.ts:312,494`; grep of `procedureMultiplier` | Confirmed → RP-NEW-04 |
| Only two outlets apply the premium | source-verified | grep `procedureAdjustedSaleCents` → 2 callers | Confirmed → RP-NEW-04 |
| Complication treatment shares withdrawal/sale gate | source-verified | `routine-husbandry.ts:284-294,342-344`; `livestock-health.ts:205-249` | Confirmed |
| No direct procedure NAV bucket | source-verified | grep `procedures` in `scoring.ts` (none) | Confirmed |

## Relevant findings

- RP-NEW-04 (Medium) — shared multiplier unpublished to consumers; premium only on two live-head paths.
- RP-01 (resolved, historical) — clean procedure history now changes realized price at those two paths; score is not invariant-only.
