# Findings and fixes — biogas-revenue farmer (v2)

Original v2 audit of the herd/power-gated digester value flow. Every section-4 symbol was opened and all callers traced across `src/` and `tests/`, through registry assembly, dispatcher guards, digestate inventory, disposal settlement and scoring. The intended `--seed 1` probe was blocked by EIO, so no probe result is claimed; the committed `energy_biogas_ecosystem_credits` scenario is the runtime artifact.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | Flat 1,000,000c biogas cash is herd-independent; only the digestate coproduct scales with head. | 3, 4 |
| F-02 | Medium-High | Power gate is vacuous by default (`powerAvailable` true with no seam), so "power-gated" is inert in a standard run. | 1, 2 |
| F-03 | Medium | Digester opportunity availability accepts a field-only farm; relevance 0 until diversified already exists. | 1 |
| F-04 | Medium | No runtime scenario tests the build gate, digestate application or caller-price/rejection paths; resale cash on disposal is unprobed. | 5, 6, 8 |
| F-05 | Low | `DIVERSIFIED_RESALE_SHARE` has no `sell_digester` tool; disposal is only via `retire_enterprise`. | 5 |
| F-06 | Low | Biogas tools accept no price arg, so engine authority holds, but ignored args are not echoed and no quote read exists. | 7 |
| F-07 | Low | Docs omit the rebalanced capital/revenue, digestate inventory and power-export tools. | 4 |
| F-08 | Info (works) | Build gate, real cash settlement, bounded/idempotent digestate soil effect, resale realized on disposal, tool reachability. | all |
| F-09 | Info (Low) | Top-level seed-1 reference unprofitable and doc profit prose stale; biogas scenario profit is +204,150. | 8 |
| F-10 | Info (Low) | Probe unreproducible under EIO; no runtime result fabricated. | 8 |

---

## F-01 — Medium-High — biogas cash is flat, only digestate scales

- **Evidence:** `settleBiogasRevenue` posts `digester.annualRevenueCents` — a fixed `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000` written at build time (`src/farmbench/engine/diversified-enterprises.ts:267-268,884-890`) — to cash (`:946-962`). Herd size is read only for the digestate lot: `digestateKg = max(1, head × DIGESTATE_KG_PER_HEAD_PER_SEASON)` (`:943-945`). `DigesterState` has no feedstock field (`:228-236`). [[lat.md/environmental-systems#Manure storage and valorization]]
- **Effect:** "herd-size and power-gated digester" is only herd-gated for construction and digestate; a larger herd does not increase biogas cash, so an agent optimizing herd size for revenue is misled.
- **Fix:** either add a bounded annual feedstock store fed by `dailyManureKg` and scale a capped share of biogas revenue by feedstock, or rename/document the mechanic as "flat payout, herd-gated, with a herd-scaled coproduct" and publish that in `get_enterprise_status`.

## F-02 — Medium-High — power gate is vacuous by default

- **Evidence:** `buildDigester` checks `powerAvailable(state)` and returns `PRECONDITION_FAILED` with `reason: 'power_unavailable'` and enabling tools (`src/farmbench/engine/diversified-enterprises.ts:853-863`). But `powerAvailable` returns `true` when `state.extendedSystems.power` is absent (`src/farmbench/engine/power-system.ts:95-103`), which is the canonical opening. `Observation.infrastructure.power` is null with no seam. [[lat.md/land-water#Farm utilities]]
- **Effect:** the gate never blocks a normal run and cannot be perceived; "power-gated" is true in code but vacuous in practice.
- **Fix:** publish an explicit `powerAvailable` boolean and reason in observation, and add a seeded test where an outage blocks the build until a generator is installed/refuelled.

## F-03 — Medium — opportunity overstates the digester gate

- **Evidence:** the `digester` opportunity's availability is `livestock.length > 0 || fields.length > 0` (`src/farmbench/engine/profit-opportunities.ts:431-433`), while the build gate requires `head >= 100` (`src/farmbench/engine/diversified-enterprises.ts:840-852`). Its relevance is 25 only when `diversifiedActive` (`:612-615`), so it is hidden from the opening 8-item observation slice (`src/farmbench/engine/observe.ts:10,1240-1248`). [[lat.md/tools#Observations]]
- **Effect:** a zero-head field-only farm is nudged toward a build that will be rejected with `SCALE_NOT_MET`, while a herd farm may never see the lever.
- **Fix:** change availability to `head >= DIGESTER_MIN_HEAD`, give the opportunity baseline relevance when a qualifying herd exists, and show revenue/capital terms in the opportunity.

## F-04 — Medium — build gate, digestate and disposal lack runtime coverage

- **Evidence:** `SALES_MECHANIC_SPECS.energy_biogas_ecosystem_credits` (`src/farmbench/runner/scripted.ts:1177-1197`) calls `settle_ecosystem_credits`, `build_digester`, `settle_biogas_revenue` only. No `apply_digestate`/`retire_enterprise` call exists in `src/farmbench/runner/**`, and no scenario sets an outage to exercise the power gate or a spoofed price to exercise rejection. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no committed artifact proves the digestate soil effect, the resale-share cash, or the herd/power gates; those remain source- and unit-test-verified.
- **Fix:** extend the driver spec with `apply_digestate`, a power-outage build attempt and a `retire_enterprise` disposal; publish soil-N, digestate-kg and disposal-cash deltas in the baseline.

## F-05 — Low — resale share only realized via `retire_enterprise`

- **Evidence:** `diversifiedDisposalProceedsCents` (`src/farmbench/engine/diversified-enterprises.ts:357-370`) is called only by `retire_enterprise target='digester'` (`src/farmbench/tools/registry/diversification.ts:501-554`); no `sell_digester`/`sell_structure` tool accepts a digester id, though `sell_structure` (`src/farmbench/tools/registry/structures.ts:59-195`) could realize the digester's structure with a generic quote. [[lat.md/enterprise-economics#Diversified enterprises]]
- **Effect:** the 1,200,000c book resale value is observable and scored but only convertible to cash by destroying the enterprise record in a divestiture tool, not by a normal sale.
- **Fix:** allow `sell_structure` to accept a digester/energy structure id with the engine condition quote, and have `retire_enterprise` report that it is a disposal (not a sale) unless routed through it.

## F-06 — Low — no quote read or ignored-arg echo on biogas tools

- **Evidence:** `build_digester`, `settle_biogas_revenue` and `apply_digestate` handlers take no price args (`src/farmbench/tools/registry/diversification.ts:245-323`), so engine-price authority holds, but they do not echo ignored args or expose a `digesterQuoteCents` read (contrast `sell_land`/`sell_structure`). `priceCents` is a permitted generated-schema key (`src/farmbench/tools/input-schema-fallbacks.ts`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent that supplies a price gets `OK` with no indication it was discarded, so it cannot learn the flat-payout rule from tool feedback.
- **Fix:** echo `ignoredArgs` for price-like keys and add `digesterQuoteCents`/`annualRevenueCents` to `get_enterprise_status` result data (already partly present at `diversification.ts:353-364`).

## F-07 — Low — docs omit the rebalanced mechanics

- **Evidence:** `lat.md/enterprise-economics.md:43-47` names the digester build/digestate helpers but omits the rebalanced capital/revenue, the digestate inventory lot, the bounded/idempotent application, the resale-share disposal cash and the power-export tools. [[lat.md/environmental-systems#Manure storage and valorization]] describes manure storage but not digester feedstock.
- **Effect:** an agent grounded in docs cannot price the one-season payback or know that digestate must be settled before it can be applied.
- **Fix:** update [[lat.md/enterprise-economics#Diversified enterprises]] and [[lat.md/environmental-systems#Manure storage and valorization]] with current source-symbol links.

## F-08 — Info (verified working, no fix required)

- `buildDigester` gates on herd ≥ 100, `powerAvailable`, `ALREADY_BUILT` and cash, posts capital to equipment/cash, appends the structure and record with all enabling tools (`src/farmbench/engine/diversified-enterprises.ts:835-924`). [[lat.md/enterprise-economics#Diversified enterprises]]
- `settleBiogasRevenue` posts a real cash/other_income entry, mints the digestate lot, recomputes cash and stamps once-per-year (`:926-1010`; test `tests/unit/engine/diversified-enterprises.test.ts`).
- `applyDigestate` consumes a real inventory lot, rejects `ALREADY_APPLIED`, bounds applied kg by acres, applies N via `applyNutrients` and residue, and writes stamps (`:1012-1122`; test coverage in `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`). [[lat.md/environmental-systems#Manure storage and valorization]]
- `DIVERSIFIED_RESALE_SHARE` reaches NAV through structures and cash through `retire_enterprise` (`diversified-enterprises.ts:357-370`; `diversification.ts:501-554`; `src/farmbench/engine/scoring.ts:388-391`).
- Tool exposure chain: `diversificationToolEntries` (`diversification.ts:38`) → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:172`) → `invokeToolCore` (`src/farmbench/runner/dispatcher.ts`); dry-run clones only when requested. The committed scenario proves digester tools settle real cash.

## F-09 — Low — reference profitability and doc drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` records top-level seed-1 profit −470,673 (`profitable:false`) and seeds 2/3 +883,993/+1,511,275, while `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650. The biogas mechanic scenario is profitable (+204,150) but excludes crop profitability. [[lat.md/validity#Calibration and performance]]
- **Effect:** published prose cannot be used to set expectations, and the profitable mechanic is scenario-local.
- **Fix:** regenerate the prose from the JSON and state explicitly that diversified scenarios are separate from the top-level reference year.

## F-10 — Info (Low) — probe limitation

- **Evidence:** three attempts to run `bun run farmbench run --driver scripted_farm_year --seed 1` failed with `EIO reading .../src/farmbench/cli.ts` and `Input/output error` on the Bun binary. No result was fabricated.
- **Effect:** findings are source- and artifact-verified; runtime gate/digestate/disposal paths are unprobed in this run.
- **Fix:** re-run the fixed-seed and extended biogas scenario on stable local storage with a pinned Bun path.

## Resolved since v1

- **One-season NAV-destructive digester (v1 F-01):** capital 2,000,000 / revenue 1,000,000 / resale 1,200,000 gives `digesterNavDeltaCents() = +200,000` (`src/farmbench/engine/diversified-enterprises.ts:266-268,826-833`).
- **Resale share never cash (v1 F-02):** `diversifiedDisposalProceedsCents` posts cash on `retire_enterprise target='digester'` (`diversified-enterprises.ts:357-370`; `src/farmbench/tools/registry/diversification.ts:501-554`).
- **Digestate unbounded/non-idempotent (v1 F-03):** inventory consumption, same-year/day rejection, bounded kg and real soil effect (`diversified-enterprises.ts:1012-1122`).
- **No biogas scenario (v1 F-04):** `energy_biogas_ecosystem_credits` commits build + settlement (`src/farmbench/runner/scripted.ts:1177-1197`; baseline +204,150).
- **Caller price silently ignored (v1 F-08):** engine authority still holds; no price arg exists on the handlers (`diversification.ts:245-323`) — echo improvement remains as F-06.

## Recommended fix order

1. **F-01, F-02** — make biogas revenue feedstock-aware (or document it as flat) and make the power gate observable/non-vacuous.
2. **F-03, F-04** — correct the digester opportunity gate and extend the driver with digestate/outage/disposal steps plus baseline deltas.
3. **F-05, F-06** — give the resale share a normal sale path and echo ignored args/quotes.
4. **F-07, F-09** — align docs and baseline prose with current source/artifact.
5. **F-08, F-10** — preserve verified mechanics with regression tests and re-run probes on stable storage.
