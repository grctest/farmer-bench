# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day dairy year across purchases, facilities, TMR,
water, labour, treatments, genetics and calf/manure handling against graded
milk, beef-calves, cull cows and manure in ledger and NAV. Repeat a second
lactation and prove guard paths fail safely. Report technical support and
economic viability separately.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Purchase/capex | `buyLivestock` ledger (200,000 ¢/head + 3-day starter feed); `buy_machine` for parlor (9,000,000 ¢) and tank (2,200,000 ¢) | source-verified |
| Operating costs | feed consumption at lot value (livestock-nutrition / feed handler), water fill, milking wages (parlor hours × worker wage once/herd-day), manure handling (per herd-night), vet/treatment (`VET_VISIT_FEE_CENTS`), mastitis treatment, cooler service 4,500 ¢ / cool 900 ¢, shelter fees | source-verified |
| Revenue | graded milk (component × SCC × outlet ceiling × dump/spoilage), cull-cow (default cull price × transport), beef-calf (150,000 ¢/head via wean/process), manure (2 ¢/kg) | source-verified |
| NAV / scoring | `scoring.ts#scoreFarmRun` includes `livestockNavValueCents` / `herd.valueCents`, feed reserve value, weaned-head premium; `livestockNavLines`; assets/liabilities marked | source-verified |
| Ledger once | `postLedgerEntry` with idempotency keys (e.g. `MANURE-HANDLING:…`, `dairy-mastitis-treatment:…:phase`, `dairy-cip:…`) prevents double posting on retries | source-verified |
| Durability | `tick.ts#runTick` calls `assertStateInvariants`; dispatcher validates after each tool write; `tankTempC`, `scc`, `mastitis`, `lactationDay`, `milkHoldUntilTick`, breeding/daysBred persist across ticks and the year boundary | source-verified |
| Guard paths (source) | over-cap purchase → `HOUSING_CAP_EXCEEDED`; missing TMR → `RATION_INCOMPLETE`; hot tank → ground/dump; mastitis → SCC block; withdrawal → `WITHDRAWAL_BLOCKED`; HPAI → `MILK_HOLD`/`QUARANTINE_BLOCK`; dead cow → `DEADSTOCK_NOT_SALEABLE` | source-verified |
| Second lactation | calving resets `lactationDay=0`, `mastitis=0`, `scc=80`, rebreeding wait 60 d, gestation 283 d; genetics records persist; dry-off at 245; mastitis/SCC memory persists between calvings | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Technical support | partial — single-entity loop is wired, but F-01/F-02/F-03 change settlement and F-05/F-06/F-07 leave uneven recovery/observability | source-verified |
| Economic viability | **not determined** — no fixed-seed year probed | — |
| Guard paths fail safely | source-verified — specific codes, no state write before rejection | source-verified |
| State durability | source-verified — invariants validate after each write; absolute-tick holds persist | source-verified |
| Repeatability | source-verified structurally; not probed | — |

## Findings

- Economics not probed: no seed, ruleset, opening scenario or horizon was run, so
  no profitability claim is made. The opening scenario has no dairy herd, so the
  agent must buy one (≥6 head ≈ 1,200,000 ¢ plus a parlor 9,000,000 ¢ and tank
  2,200,000 ¢) — a large capex that the audit explicitly does not test for
  payback.
- **F-01 / F-03** mean that even a probed run would under-report milk revenue
  (full-pool dump on warm collection; SCC 400k collect cutoff truncating the
  calibrated bands). **F-02** over-credits the fast mastitis path.
- **F-08** puts the midpoint Wood output ~4 % below the published RHA band.

**Stage outcome:** technical support source-verified; economic result not
probed. Overall verdict for the entity: **Partially functional**.
