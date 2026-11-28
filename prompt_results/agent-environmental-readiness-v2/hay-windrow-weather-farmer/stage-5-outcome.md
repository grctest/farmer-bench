# Stage 5 — Outcome

**Verdict: works mechanically; season-scale evidence is indirect.** A fixed-seed year produces real feed/cash/loss deltas through lots, ledger postings and inventory consumption, but no dedicated forage counterfactual is published. **[source-verified] / [committed-artifact]**

**Design intent.** `lat.md/environmental-systems.md#Environmental readiness integration` expects environmental quality to reach scoring; the prompt asks for a real feed/cash/loss delta and forged-label rejection.

**Current source trace.**
- Feed/cash: `baleForage` pays `quantityKg × storage.costCentsPerKg` into storage and mints an inventory lot with `productId:'hay'` (~823-858); `manage_forage status` exposes `availableKg`/`coverDays`; `sell_forage` cashes the lot.
- Loss: nightly spoilage consumes inventory (~473-475); combustion posts a balanced `losses`/`inventory` ledger and notice (~505-539).
- Forgery rejection: cut moisture comes from `dailyWeather` (stage 2), baling uses persisted windrow state and state-derived quality (stage 4); no caller label is trusted.
- Counterfactual check: `runner/lifecycle-drivers-environmental.ts` has **no** `hay-windrow-weather-farmer` lens; its only forage lens is `58-forage-seed-byproduct-farmer` at :1426. **[source-verified]**

**Runtime probe.** No full 365-day run (`bun` unavailable); `docs/reference/scripted-year-baseline.json` records seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`, and that driver does not exercise forage. **[committed-artifact]**

**What works / gaps.** Real deltas and anti-forgery. Gaps: no published forage policy counterfactual and no reference-year evidence that a hay strategy is profitable.

**Fix (Medium).** Add a `lotLens`/scripted lane comparing an early dry cut vs a rain-delayed wet cut on feed cover and NAV.
