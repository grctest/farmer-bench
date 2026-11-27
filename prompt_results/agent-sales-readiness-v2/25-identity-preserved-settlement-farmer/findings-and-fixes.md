# Findings and fixes — identity-preserved-settlement farmer

Severity-ranked, source-verified findings for the conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed lens. Every cited symbol was opened in current source and its live-caller chain traced across `src/`. No live model provider was used. Runtime claims are labelled as executed probes; committed-artifact claims are labelled as such.

## Verdict

**MOSTLY WORKS — all gates are consumed and fail closed with a capped premium and failed-lot discount; the committed mechanic scenario and lens counterfactual are, however, spot-grain/market-premium proxies rather than real IP settlement.**

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Committed `specialty_ip_malting_sale` scenario does not exercise specialty settlement | 7, 8 |
| F-02 | **Medium** | Lens counterfactual is a synthetic corn IP premium | 8 |
| F-03 | **Low** | Per-gate pass/fail is not surfaced in buildObservation | 1 |
| F-04 | **Info (works)** | All named gate helpers, cap and discount verified | 3, 4, 5, 6 |

---

## F-01 — High — Committed `specialty_ip_malting_sale` scenario does not exercise specialty settlement

- **Evidence:** The baseline scenario's `toolCodes` are `get_malting_n_guidance`, `end_phase`, `end_phase`, `sell_spot`; no `sign_speciality_contract`/`file_specialty_document`/`sample_lot`/`settle_specialty_contract`. Its 46,000c cash flow is a spot grain sale.
- **Stage:** 7, 8
- **Fix:** Add a real specialty-driver scenario and publish its cash/receivable flow and tool codes.

## F-02 — Medium — Lens counterfactual is a synthetic corn IP premium

- **Evidence:** `lifecycle-drivers-environmental.ts:1196` `marketLens(..., 'market.corn IP premium', 570, 300)`; committed seed-3 artifact `deltaCents=12948`.
- **Stage:** 8
- **Fix:** Drive the counterfactual from `specialtyIdentityGates` outcomes and publish seed-1 deltas.

## F-03 — Low — Per-gate pass/fail is not surfaced in buildObservation

- **Evidence:** `observe.ts:1533-1540` exposes only `premiumCentsPerBu` and `programmeId`; gate detail lives in `sample_lot` responses.
- **Stage:** 1
- **Fix:** Add a gate vector to `credentials.identityPreserved` with an enabling tool for remediation.

## F-04 — Info (works) — All named gate helpers, cap and discount verified

- **Evidence:** `specialtyIdentityGates:1128` consumes all four named gate helpers; `identityPreservedSettlementCents:323` uses `ipPremiumCents` and `FAILED_LOT_DISCOUNT_CENTS_PER_BU=40`; `MAX_IP_PREMIUM_CENTS_PER_BU=500` applied at `markets-specialty.ts:1349`; helper probe 100,000c vs 46,000c.
- **Stage:** 3, 4, 5, 6
- **Fix:** No change.


## Verified working (no fix required)

`identityPreservedSettlementCents`, `ipPremiumCents`, `specialtyIdentityGates`, all four gate helpers, `FAILED_LOT_DISCOUNT_CENTS_PER_BU` and `specialtyMarketToolEntries` are live. Gates fail closed, the 500c/bu cap is enforced, failed lots are discounted or rejected, and caller-supplied prices/gate flags are ignored.

## Probe method and limits

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases.

**Artifact-backed only (not runtime-probed here).** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` is committed evidence produced by `src/farmbench/runner/scenario-library.ts#runAllLensCounterfactuals`; it is replayed by `bun run reference:check` but was not re-executed by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot because of mount EIO. No dispatcher-level sign/document/sample/settle sequence was observed in the seed-1 year; both published evidence lanes for this persona are proxies.
