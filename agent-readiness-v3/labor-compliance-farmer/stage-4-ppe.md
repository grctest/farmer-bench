# Stage 4 — PPE

Intended behavior: an agent stocks protective equipment and that stock measurably lowers both worker and owner Night injury rolls. The intent is in `lat.md/compliance-trade.md#Employment compliance and PPE` — `buyPPE` stocks equipment and `ppeHazardFactor` "scales down both worker and owner injury rolls, so bought PPE measurably changes Night injury outcomes" — and `lat.md/environmental-systems#Worker safety` ("PPE stock lowers both worker and owner injury rolls").

## What works now

- **`buy_ppe` is exposed, reachable and functional.** Tool at `src/farmbench/tools/registry/compliance.ts:737-762`, `phase: 'M/A/E'`; it forwards `ppeId`/`ppe_id` and `quantity` to `buyPPE` and returns `costCents`. `buyPPE` (`src/farmbench/engine/labour-compliance.ts:267-332`) validates the id and an integer quantity ≥ 1 (`:278-285`), caps lines at 12 (`:288-290`), requires cash (`:291-294`), upserts stock (`:295-303`), and posts an `equipment`/`cash` ledger line with a resynced cash balance (`:304-329`). Seed-1 probe: respirator ×1 → `OK costCents 4500`; gloves ×2 → `OK costCents 2400`; bogus id → `VALIDATION_ERROR`; ledger contained `POST … "PPE purchase: Respirator"` debiting `equipment` 4500.
- **The hazard multiplier is real and immediate.** `ppeHazardFactor` (`:112-123`) returns 1 with no stock and the minimum profile factor with stock. Seed-1 probe: 1.0 before purchase, **0.5** after one respirator (`PPE_PROFILES`, `:95-109`).
- **Worker Night injuries read the multiplier.** `rollInjury` in `src/farmbench/engine/labor-system.ts:95-148` takes `ppeFactor` and feeds it to `safetyIncidentRate(certified, 0.0002, fatigue, ppeFactor)` at `:125-127`; the Night labour pass supplies `ppeHazardFactor(state)` at `:690`. `safetyIncidentRate` clamps the factor into `[0.2, 1]` (`src/farmbench/engine/safety-system.ts:6-17`), so a respirator halves the sprain/strain/laceration/heat-stress draw rate.
- **Owner Night injuries read the multiplier too.** The owner injury probability is `baseProbability × exposure.multiplier × ppeHazardFactor(state)` (`src/farmbench/engine/labor-system.ts:310-313`), so PPE lowers the owner roll as documented.
- **PPE is a real cost in scoring.** A seed-1 year with only a respirator purchased ended at NAV 21,173,513 versus the no-op 21,178,013 — exactly the 4,500c purchase price, with no hidden rebate.

## What is broken or missing now

- **Discounts do not stack.** `ppeHazardFactor` takes `Math.min` across stocked profiles (`labour-compliance.ts:116-121`), so buying all four items (respirator, gloves, goggles, hearing) yields the same 0.5 as one respirator. The agent pays 9,300c for no extra hazard reduction. Whether that is intended is undocumented; the persona has no way to optimize beyond "buy one respirator". Finding **LC-5**.
- **The ergonomic/strain path ignores PPE entirely.** `ergonomicInjuryRate` and its seed draw in `rollInjury` (`src/farmbench/engine/labor-system.ts:109-123`) never receive `ppeFactor`, so repetitive-work injuries are undiscounted even though they are a leading injury kind. This is also noted in the related worker-safety audit; it bounds the value of stocking PPE for a field-heavy strategy. Finding **LC-5**.
- **The owner roll ignores live heat.** The worker path multiplies by `heatInjuryFactor` (`src/farmbench/engine/safety-system.ts:36-39`) at `labor-system.ts:677-692`, but the owner path at `:310-313` does not, so PPE+heat interact inconsistently between worker and owner. Finding **LC-5**.
- **PPE stock is invisible to `get_safety_status` and `buildObservation`** — see stages 1/2 and **LC-1/LC-5**. The only readout is the dedicated `get_labour_compliance_status`; there is no alert when stock is absent before a dangerous phase.

## Exact fixes

- Decide and document a stacking policy. If PPE should stack, replace the `Math.min` in `src/farmbench/engine/labour-compliance.ts:116-121` with a bounded product of `(1 - (1 - factor))` terms floored at 0.2, matching the clamp in `safety-system.ts:15`; otherwise document the min-only rule in `PPE_PROFILES` and the `buy_ppe` description at `src/farmbench/tools/registry/compliance.ts:744-745`.
- Pass `ppeFactor` into the ergonomic draw in `rollInjury` (`src/farmbench/engine/labor-system.ts:109-117`) by comparing `ergonomicDraw` against `ergonomicRate × safetyIncidentRate(certified, 1, 0, ppeFactor)` or an equivalent bounded multiplier.
- Add the live `heatFactor` to the owner probability in `src/farmbench/engine/labor-system.ts:310-313` using the same `nightWeather`/`heatInjuryFactor` helper the worker path uses at `:677-681`.
- Surface `ppe` and `ppeHazardFactor` in `get_safety_status` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`) and add a missing-PPE alert to `buildObservation` with `enablingTool: 'buy_ppe'`.

**Stage verdict:** exposed, reachable and functional; PPE purchases mutate stock, post to the ledger, and halve both worker and owner Night injury draws. The gaps are policy/coverage/observability (LC-1/LC-5), not broken wiring.
