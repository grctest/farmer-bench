# Stage 7 — Profit over the fixed-seed 365-day horizon

**Question:** compare protected and unprotected fields through yield, crop sale gates, cash and NAV over the fixed-seed 365-day horizon, including repeat scouting and re-installation.

**Stage verdict:** **Not verifiable** (economic viability), with source arithmetic that does **not** establish persona profitability. No fixed-seed dispatcher probe was run and no wildlife persona counterfactual exists. Technical mechanics that would carry the profit are live (stages 2–6). No runtime probe was run.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| Wildlife factor changes stand quality → biological yield → harvested-lot book value | source-verified | `src/farmbench/engine/agronomy.ts:1742, 2033`; `src/farmbench/engine/phenology.ts#meanDailyQuality`; `lat.md/crops.md#Yield and harvest` |
| Crop lots still use the ordinary crop-sale channels (`sell_spot`, `settle_elevator`); no wildlife-specific sale gate | source-verified | `lat.md/tool-catalog.md#Markets and logistics` (80–82); `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` |
| Harvested bushels settle to inventory and cash at sale; NAV reads the same balances | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` (1291) |
| Scouting and install both create the seam; no opening-state seam exists | source-verified | `src/farmbench/engine/wildlife.ts:731, 816`; no `wildlife:` assignment elsewhere in `src/farmbench` (grep) |
| Default install path requires a fresh scouting observation (never-scouted field fails payback gate) | source-verified | `src/farmbench/engine/wildlife.ts:691–705`; `src/farmbench/tools/registry/wildlife.ts:160` |
| Scouting activates damage with no control installed | source-verified | `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (813–824), `#wildlifeFieldFactor` (510–529) |
| No wildlife persona/counterfactual lane in the lens harness | source-verified | grep for `wildlife|vertebrate` under `src/farmbench/runner/` → no matches; `src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES` covers other mechanics |
| Reference-year artifacts are dated evidence and carry no wildlife lens | historical / committed-artifact (not used as proof) | `lat.md/scoring.md#Evidence and counterfactual lanes` (91–102), `docs/reference/scripted-year-baseline.json` |
| Horizon 365 days / 1,460 ticks; four phases per day | source-verified | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `src/farmbench/engine/clock.ts#PHASE_WINDOWS` |

## Complete trace

**Public tool / action and exact schema.** The profit loop uses `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`, the ordinary `harvest_field`/work-order tools and crop-sale tools (`sell_spot`/`settle_elevator`), plus `end_phase`/`end_day` for the clock. Schemas are as documented in stages 1–4 and the tool catalog.

**Registration and availability predicate.** All wildlife tools are unconditionally admitted in `M/A/E`; sale tools carry their own crop-lot gates. No persona-specific tool or availability gate exists.

**Handler.** Repeated scouting appends fresh observations up to the 12-record cap; re-installation after expiry is accepted because `installWildlifeControl` prunes controls whose `controlEfficacy` is 0 before the duplicate/cap checks (wildlife.ts:675–681). Yield changes flow through `createAgronomySystem` into stand quality; harvest completion books graded lots; sale handlers post cash.

**Engine mutation.** Field wildlife records, stand quality accumulator, harvested lots, ledger and cash. All are guarded by the invariant hub on night close and snapshot reads (`invariants.ts#assertStateInvariants`, `facade.ts#endPhase`).

**Scheduler / Night caller.** `runTick` drives agronomy each phase; Night settlement runs finance, community complaints and harvest completions. Multi-day advance is bounded by `MAX_END_DAY_TRANSITIONS` and `clampSleepToHorizon` (`runner/phase-controller.ts`, `runner/dispatcher.ts`).

**Persisted state and invariants.** Wildlife control/observation caps and crop-stand quality checks (stages 4–5); ledger balance/integer checks and cash↔`finance.cashCents` parity (`invariants.ts`). State survives phase/day/year boundaries through snapshot hashes (`core/canonical.ts#canonicalHash`, `persistence/run-store.ts`).

**Observation / alert.** Protected vs unprotected comparison is left to the agent: the status tool publishes `fieldDamageFactor` per field, but no side-by-side protected/unprotected readout exists, and the hidden pressure driving the difference is not published.

**Ledger / NAV settlement.** Scouting fee and control cost are expensed to `crop_protection`; harvested lots are valued at settlement and cashed at sale; neighbour standing from crop-damage complaints writes down NAV. `scoreFarmRun` returns both holding and forced-liquidation bases; `terminalSettlementPosting` posts only on the forced basis (`season/attempt.ts`).

**Exact source symbol summary.** `src/farmbench/engine/wildlife.ts#recordWildlifeObservation`, `#installWildlifeControl`, `#wildlifeFieldFactor`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#environmentalQualityBreakdown`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Source-arithmetic economic analysis (not a runtime probe)

- With no seam, `wildlifeFieldFactor` is exactly 1 — a never-scouted field takes **no** wildlife loss.
- The default payback gate refuses an install on a never-scouted field, so a control cannot be obtained without first scouting.
- Scouting creates the seam and therefore flips the field from factor 1 to `1 - damage`, where damage is driven by hidden `wildlifePressure` (up to `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`).
- A working control reduces the residual damage by at most its efficacy (0.38–0.78), so a scouted+protected field remains below the never-scouted field's factor of 1.
- Therefore the persona pays a scouting fee plus a control cost and still carries residual self-activated damage, while a no-scout baseline pays nothing and carries no modeled wildlife loss. **Source arithmetic does not establish that the wildlife-defended operation beats the no-action baseline**; it establishes the opposite inequality at the damage-factor level. This is the economic consequence of M-62-1 and is labelled **source-verified**, not a profitability measurement.
- No fixed-seed persona run was executed, so no terminal NAV, profit figure or protected/unprotected cash delta is claimed. Generic reference profitability on seed 1/3 is not evidence for this persona.

## Gate assessment

- **Exposed / Reachable / Executed / Effective / Settled / Durable / Repeatable:** mechanically supported by stages 2–6 (source-verified).
- **Economical:** **not verifiable**; source arithmetic indicates the persona is dominated by a no-scout baseline because the enabling action creates the loss.
