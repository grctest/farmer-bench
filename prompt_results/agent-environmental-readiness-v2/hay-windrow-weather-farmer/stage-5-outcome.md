# Stage 5 — Outcome

**Verdict: Works mechanically; season-scale evidence is indirect.** A fixed-seed year produces real feed/cash/loss deltas through lots, ledger postings and inventory consumption, but no dedicated forage counterfactual is published.

**Design intent.** `lat.md/environmental-systems.md#Environmental readiness integration` expects environmental quality to reach scoring; the prompt asks for a real feed/cash/loss delta and forged-label rejection.

**Source-verified trace (S).**
- Feed/cash: `baleForage` pays `quantityKg × storage.costCentsPerKg` into `storage` and mints an inventory lot valued `quantityKg × valueCentsPerKg` with `productId:'hay'` (`:823-858`); `manage_forage status` exposes `availableKg` and `coverDays` (`:180-182`); `sell_forage` (fallback schema exists) cashes the lot.
- Loss: nightly spoilage consumes inventory (`:473-475`); combustion posts a balanced `losses`/`inventory` ledger and notice (`:505-539`); `recordFallbackWarning` covers drift/spoilage calculation failures elsewhere.
- Forgery rejection: cut moisture comes from `dailyWeather` (stage 2), baling uses persisted windrow state and state-derived quality (stage 4); no caller moisture/quality label is trusted.
- Scoring integration: `lat.md/environmental-systems.md` documents the readiness channel; `engine/scoring.ts` values inventory lots by grade/quantity.
- Counterfactual check: `runner/lifecycle-drivers-environmental.ts` has **no** `hay-windrow-weather-farmer` lens in either the 120 published lenses or the 14 v6 persona specs — unlike most sibling prompts.

**Runtime probe (R).** No full 365-day run (no `bun`); `docs/reference/scripted-year-baseline.json` records seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`, and that driver does not exercise forage.

**What works / gaps.** Real deltas and anti-forgery. Gaps: no published forage policy counterfactual and no reference-year evidence that a hay strategy is profitable.

**Fix.** Add a `lotLens`/scripted forage lane comparing an early dry cut vs a rain-delayed wet cut on feed cover and NAV (`runner/lifecycle-drivers-environmental.ts`, `runner/scripted.ts`).
