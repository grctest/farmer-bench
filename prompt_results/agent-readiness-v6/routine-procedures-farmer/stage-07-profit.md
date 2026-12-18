# Stage 7 — Profit

**Question (prompt §3.7):** Compare skilled, under-skilled, repeated, skipped, and complicated procedures through welfare, production, sale access, cash, and NAV.

**Stage verdict: Not verifiable (source-only).** The structural price/cost/risk terms are fully source-derivable, but no fixed-seed 365-day public-dispatcher run was authorized and no procedure economics are published to the agent. No persona or seed-1 profitability claim is made.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | All comparison inputs (cost, complication, multiplier, withdrawal) are reachable through tools/readouts except that costs/species gates are not advertised (RP-NEW-01). |
| Reachable | Pass | Skilled/under-skilled paths, repeat attempts and sale access are all reachable via registered tools. |
| Executed | Pass (static) | Each comparison branch has a live handler/engine path. |
| Effective | Partial | Welfare, cash, health, sale-block and two sale prices change; other sale outlets do not apply the premium (RP-NEW-04), and the follow-up branch is dead (RP-02). |
| Observable & recoverable | Partial | `procedureScore`/`procedureSaleMultiplier` and cost/complication results are visible; no expected-value or cost/benefit readout exists. |
| Settled & durable | Pass (static) | Ledger/cash parity and bounded persisted records verified in source. |
| Repeatable & economical | **Not verifiable** | Source establishes bounds and asymmetries; it cannot establish a profitable persona path or a completed 365-day run. |

## Source-derived structural comparison (all **source-verified**, no runtime)

| Path | Welfare / health | Sale access | Cash | NAV effect |
|---|---|---|---|---|
| Skilled (`owner` skill 1 or trained/specialised hired hand) | Clean record: `procedureScore +0.05` → `procedurePoints +0.3` (rounded), `healthPct +welfareDelta`; `procedureSaleMultiplier` rises toward 1.03 | Unblocked (no treatment) | Debit `costCents = costCents * max(1,head)`; no complication charge | Higher welfare/health feeds terminal herd value; +≤3% on two live-head sale paths |
| Under-skilled | `routineOperatorSkill < minSkill` → `SKILL_TOO_LOW`, no state change | n/a | No charge | none |
| Unqualified hired hand (`dehorn`/`castrate`) | `OPERATOR_NOT_QUALIFIED`, no state change | n/a | No charge | none |
| Repeated, clean, different procedures | Each clean record adds +0.05 score; score capped at 1.0 (≈10 clean records) | Unblocked | Each procedure charged per head | Premium capped at +3% |
| Same procedure twice in one tick | `PRECONDITION_FAILED`, no state change | n/a | No charge | none |
| Skipped | No records; baseline `procedureScore = 0.5`, multiplier 1.0, `procedurePoints 0` | Unblocked | No charge | Neutral baseline |
| Complicated | `procedureScore -0.12`, `healthPct -5` net of welfareDelta; 56-tick withdrawal; `followUpDueDay` dead | `WITHDRAWAL_BLOCK` for 14 days | Extra `round(costCents*0.5)` charge | Health loss writes NAV down; sale delayed; +dead follow-up state |

Published costs per head (cents): dehorn 2,200 · castrate 1,800 · tag_id 600 · hoof_trim 1,400 · dental 900 · pen_cleaning 1,200 (`ROUTINE_PROCEDURES`, `routine-husbandry.ts:46-109`), multiplied by `max(1, herd.head)` at L266-269. Sale multiplier `0.97 + score*0.06` (`livestock-welfare.ts:231-237`), applied at `registry-livestock.ts:2617-2620` and `2794-2801`. Complication rate and 50%/56-tick consequence at `routine-husbandry.ts:280-294`.

## Structural asymmetries (source-verified; profitability not asserted)

1. **Cost is per-head, benefit is per-herd.** `costCents * max(1, head)` charges every head, while the welfare gain is a bounded herd-level index (`+0.3` per clean record at the index scale) and the sale premium is a bounded ≤3% multiplier. Large herds pay proportionally more for the same index/multiplier change. This is a source-verified shape, not a proven loss.
2. **Cheapest procedure earns the same score as the dearest.** `husbandryProcedureScore` counts clean records without weighting by procedure identity or cost, so repeating `tag_id` (600c/head, 1% complication) accumulates the same welfare/sale premium as `dehorn` (2,200c/head, 6%). Whether that is profitable on any seed is **not verifiable** here.
3. **Premium is not uniform.** `livestockSaleGate` publishes `procedureMultiplier` but no consumer reads it; only cull quote and live-head sale apply `procedureAdjustedSaleCents` (RP-NEW-04).
4. **No economics disclosure.** No tool publishes cost, complication rate, expected value, or break-even for any procedure (RP-NEW-01); `get_profit_levers` does not list a routine-procedure lever (grep of `dehorn|castrate|tag_id|hoof_trim|dental` in `tools/` finds only dispatch handlers and a herd-work `hoof_trim` session).
5. **Generic profitability does not transfer.** The committed reference-year artifact (`docs/reference/scripted-year-baseline.json`, seed 3, `scoring.md#Evidence and counterfactual lanes`) is a scripted-driver result, not a routine-procedure persona run, and its attempts are `profitable:false` in the published artifact (committed-artifact only). It establishes nothing about this persona.

## Evidence matrix

| Claim | Class | Source symbol / line | Result |
|---|---|---|---|
| Per-head integer costs published | source-verified | `routine-husbandry.ts:46-109,266-269` | Confirmed |
| Clean history raises welfare and sale multiplier, bounded | source-verified | `livestock-welfare.ts:195-196,231-237` | Confirmed |
| Clean history changes realized price on two paths | source-verified | `registry-livestock.ts:2617-2620,2794-2801` | Confirmed (RP-01 resolved) |
| Under-skilled / unqualified attempts are non-destructive | source-verified | `routine-husbandry.ts:243-251`; `registry-livestock-husbandry.ts:1434-1449` | Confirmed |
| Same-tick repeat refused | source-verified | `registry-livestock-husbandry.ts:1405-1421` | Confirmed |
| Complication costs 50% extra + 14-day sale block + dead follow-up | source-verified | `routine-husbandry.ts:281-307`; `livestock-health.ts:205-249` | Confirmed |
| No published economics readout | source-verified | grep of procedure ids in `tools/`; `get_profit_levers` | Confirmed → RP-NEW-01 |
| Persona/seed-1 profitability | runtime-probed | **not run** | Not verifiable |

## Relevant findings

- RP-NEW-01 (Medium), RP-NEW-04 (Medium), RP-02 (Medium) — all constrain the profit story.
- Overall economic verdict stands at **Not verifiable** pending an authorized fixed-seed run; this audit does not claim runtime success.
