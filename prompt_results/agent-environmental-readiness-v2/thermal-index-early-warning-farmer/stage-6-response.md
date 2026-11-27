# Stage 6 — Response

**Design intent.** A warned manager should act before damage; the persona expects shelter/windbreak responses driven by warnings.

**Exposed / reachable / functional.** `manage_livestock action=shelter` reads `shelterKind`/`kind`, validates against `open|windbreak|shelter|barn`, posts a fee and writes `herd.shelterKind` (`tools/livestock/registry-livestock-followups.ts:792-848`). That state is read by `thermalReserveForHerd`: `windCut` 0.6/0.35/0.1/1 for windbreak/shelter/barn/open (`livestock-tick.ts:184-191`) and by `mitigateThermalLoad` (`livestock-ration.ts:829+`) for heat relief. So a response genuinely reduces the next night's cold load and heat penalty. The fallback schema exposes `shelterKind`/`shelter_kind`, so the action is expressible.

**Broken / missing.** Nothing triggers the response: no alert, notice code or tool result says "call `manage_livestock action=shelter` before tonight's cold danger." `COLD_STRESS_DANGER` is emitted at Night with shelter advice in its message (`livestock-tick.ts:222`) but is not mapped to an enabling tool. On the heat side, even a perfect shelter response cannot change a THI warning into a loss avoided, because the tick's heat damage ignores humidity (stage 2). The fee-vs-benefit tradeoff is not published, so an agent cannot decide whether to shelter.

**Fix.** Add `enablingTool: 'manage_livestock'` with an `action: 'shelter'` hint to thermal alerts/notices, publish the projected penalty reduction per shelter kind, and align heat damage with THI so the response has a measurable heat payoff.
