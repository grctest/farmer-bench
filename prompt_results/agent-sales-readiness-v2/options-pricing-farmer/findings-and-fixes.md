# Findings and fixes — Options-pricing farmer

Re-derived from current source. Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.

Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Stored premium omits the standing factor applied to cash | 2,3,4 |
| F-02 | High | Published lens never opens or settles an option | 8 |
| F-03 | Medium | Time value uses a synthetic 365-day window | 3 |
| F-04 | Medium | Schema allowlist keeps rejected option caller price expressible | 6,7 |
| F-05 | Low | No option positions in Observation | 1 |
| F-06 | Info (works) | Flat-premium seam fixed; premium, marks, margin calls and settlement are live | 2-7 |

---

## F-01 — High — Stored premium omits the standing factor applied to cash

- **Evidence:** `openOptionPosition` calls `optionPremiumCentsPerUnit` with no standing (`options.ts:212-218`) while tool cash uses `getReputationScore(...)` (`advanced-systems.ts:753-761`). Probe: 104 stored vs 110 paid per unit at score 20.
- **Effect:** Risk book and ledger disagree; marks/time value use the wrong basis.
- **Fix:** Persist the actually paid premium or pass the same standing score into openOptionPosition.
- **Stage docs:** [stage-2-premium.md](stage-2-premium.md), [stage-3-time-value.md](stage-3-time-value.md), [stage-4-marking.md](stage-4-marking.md)

## F-02 — High — Published lens never opens or settles an option

- **Evidence:** `marketLens` spot 535/305 + `sell_spot`; artifact +15,950c pass true, no proxy flag.
- **Effect:** A flat-premium or dead option book would pass.
- **Fix:** Add option-led counterfactual and flag proxy lanes.
- **Stage docs:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-03 — Medium — Time value uses a synthetic 365-day window

- **Evidence:** `quoteOptionPremiumCents` reuses a unit long position opened day 1 / expiry 365 and passes `365 - daysRemaining` (`options.ts:93-105`).
- **Effect:** Premium decay can diverge from the real contract window used by nightly marks.
- **Fix:** Compute sqrt-time from real opened/expiry dates.
- **Stage docs:** [stage-3-time-value.md](stage-3-time-value.md)

## F-04 — Medium — Schema allowlist keeps rejected option caller price expressible

- **Evidence:** `input-schema-fallbacks.ts:270-281` vs `advanced-systems.ts:883-897`.
- **Effect:** Agent can waste a call on a price the handler ignores.
- **Fix:** Remove allowlist entries; regenerate JSON; pin parity.
- **Stage docs:** [stage-6-tool-route.md](stage-6-tool-route.md), [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## F-05 — Low — No option positions in Observation

- **Evidence:** No option projection in `buildObservation` (`observe.ts:2280`).
- **Effect:** Agent may miss marks or margin exposure.
- **Fix:** Project positions with enabling tool.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md)

## F-06 — Info (works) — Flat-premium seam fixed; premium, marks, margin calls and settlement are live

- **Evidence:** Probe: flat 25 vs intrinsic+time 102/104; margin call 650; balanced scenario in artifact.
- **Effect:** Most of the options lens is genuinely reachable.
- **Fix:** Preserve while fixing F-01/F-02.
- **Stage docs:** [stage-2-premium.md](stage-2-premium.md), [stage-3-time-value.md](stage-3-time-value.md), [stage-4-marking.md](stage-4-marking.md), [stage-5-margin-call.md](stage-5-margin-call.md), [stage-6-tool-route.md](stage-6-tool-route.md), [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## Recommended fix order

1. **F-01** — Stored premium omits the standing factor applied to cash.
2. **F-02** — Published lens never opens or settles an option.
3. **F-03** — Time value uses a synthetic 365-day window.
4. **F-04** — Schema allowlist keeps rejected option caller price expressible.
5. **F-05** — No option positions in Observation.

## Stale or absent symbols recorded

- F-01: Stored premium omits the standing factor applied to cash
- F-02: Published lens never opens or settles an option
- F-05: No option positions in Observation
