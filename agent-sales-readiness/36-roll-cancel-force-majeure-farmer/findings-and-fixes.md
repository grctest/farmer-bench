# Findings and fixes — roll cancel force majeure farmer

Severity-ranked findings from a source-verified audit of the priced-roll, spot-buyback and evidence-gated-relief loop. Every section-4 symbol and every helper named in the design docs was opened in source and traced to all callers across `src/` and `tests/`; dispatcher registration, ledger settlement into cash/receivables/NAV/buyer standing and the night market system were checked. One fixed-seed probe was attempted and failed at canonical JSON serialisation (the brief predicted an `EIO`); no live model provider was used, and no probe result was fabricated. Profit/settlement claims rest on source plus the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `state.forceMajeure` has no production writer and both evidence producers are unwired, so `claim_force_majeure` always denies in a live season. | 6, 8 |
| F-02 | **High** | Caller-supplied `feeCentsPerUnit` / `cancelFeeCents` override the published calibrated bands, so roll/cancel fees can be underpaid. | 3–5 |
| F-03 | Medium-High | `get_force_majeure` is advisory-only and computes `granted` from caller-supplied numbers, disconnected from the real claim gate. | 1, 6 |
| F-04 | Medium-High | No read tool or opportunity surfaces fee bands, roll/cancel/claim actions or claim evidence requirements. | 1, 3–6 |
| F-05 | Medium | `forceMajeureEligible` / `isForceMajeureEligible` is a published helper with no production caller that writes state. | 6 |
| F-06 | Medium | Voluntary cancel marks `defaulted` but never touches buyer reputation/standing, unlike an involuntary shortfall. | 5, 8 |
| F-07 | Medium | No committed artifact exercises roll/cancel/claim; docs contradict the regenerated profitable baseline. | 8 |
| F-08 | Info (probe limitation) | One `--seed 1` probe aborted on canonical-JSON `undefined`; no runtime evidence obtainable. | 7 |
| F-09 | Info (works) | Engine-priced signing and quotes, caller-price rejection, live roll/cancel cash settlement, band consumption, tool registration, no double settlement, 1460-tick clock. | all |
| F-10 | Low | Relief writes only a status flip and notice (no cash/receivable/NAV delta); cancelled and defaulted contracts share one status. | 5, 6, 8 |

---

## F-01 — Critical — force-majeure relief is unreachable

- **Evidence:** `state.forceMajeure` is declared optional at `src/farmbench/engine/state/types.ts:400-404` and only *read* — by `claim_force_majeure` (`src/farmbench/tools/registry/advanced-systems.ts:1166-1180`), night finance/compliance (`src/farmbench/engine/compliance.ts:353-357`, `engine/finance/compliance-night.ts:185-188`, `engine/finance/tax-audit-night.ts:30-31`) and `market-system.ts:378-382`. A caller trace across `src/` and `tests/` finds **no production write**. With `recorded === undefined`, `filed` and `weatherRecord` are false (`advanced-systems.ts:1174-1179`), so `forceMajeureClaimStatus` (`src/farmbench/engine/marketing-contracts.ts:1070-1095`) always returns `NOT_FILED`/`EVIDENCE_MISSING` → `CLAIM_DENIED` (`:1181-1192`). Both evidence producers are also unwired: `zeroTicks`/`windowTicks` are never incremented, and `scheduleSafetyInspection`, `safetyInspectionDue`, `completeSafetyInspection` (`src/farmbench/engine/safety.ts:196,225,260`) have only test callers (`tests/unit/engine/safety-waste-depth.test.ts:104-133`). The sole granted-path test injects state manually (`tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:254-271`). [[lat.md/compliance-trade#Chain audit and verification]]
- **Effect:** The persona cannot perform "file with evidence and verify relief": every real claim is denied, so the evidence gate cannot be shown to change the outcome. The night penalty/audit waiver paths that read the same seam (`compliance.ts:276`, `tax-audit-night.ts:74,91`, `lending-night.ts:102`) are also permanently off.
- **Fix:** Add a `file_force_majeure` tool or scheduler tick that writes `state.forceMajeure = { filed: true, zeroTicks, windowTicks }` from state-derived zero-trafficability ticks, gated by `forceMajeureEligible` (`src/farmbench/engine/programs.ts:39-44`). Wire the safety-inspection chain into the scheduler so the inspector-signoff evidence source is reachable. Add a dispatcher-level test that reaches the grant using public tools only (no state injection) while retaining the caller-boolean `ignoredArgs` assertion.

## F-02 — High — caller-supplied fees bypass published bands

- **Evidence:** `roll_forward_contract` reads `numberArg(input, 'feeCentsPerUnit', 0)` and spreads it into `contractRollOutcome` whenever positive (`src/farmbench/tools/registry/advanced-systems.ts:904,911`); `cancel_forward_contract` does the same with `cancelFeeCents` (`:1036,1043`). `numberArg` accepts any finite number (`src/farmbench/tools/registry-types.ts:291-298`), and the helpers honour a positive integer as-is (`marketing-contracts.ts:990-993,1037-1042`). The engine defaults they replace are the calibrated midpoints: `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` = 4¢/bu (`marketing-contracts.ts:4`; `calibrated-finance.ts:55-61`) and `htaShortfallCancellationFeeCentsPerBu()` = 12.5¢/bu (`calibrated-finance.ts:63-69`). Caller **prices**, by contrast, are rejected (`:884-885,1023-1024`; `registry/markets.ts:861-878`). [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** A 10 bu roll can pay 10¢ instead of the published 40¢ by supplying `feeCentsPerUnit: 1`. The fee reaches cash, but not the published amount, and no `ignoredArgs` or override notice warns the agent (contrast `claim_force_majeure` at `:1163-1165`), so "fees are reachable, observable and real" holds only for the default path.
- **Fix:** Remove the caller fee arguments at `advanced-systems.ts:904,911,1036,1043` so the helpers always use calibrated defaults; if negotiated fees are intentional, require an explicit authorisation flag and echo `publishedFeeCentsPerUnit` plus an override notice. Add a regression test asserting a 10 bu roll always debits 40¢ and a cancel always carries the 125¢ default fee regardless of caller input.

## F-03 — Medium-High — `get_force_majeure` is advisory-only and disconnected

- **Evidence:** `get_force_majeure` (`src/farmbench/tools/registry/compliance.ts:689-708`) calls `forceMajeureGranted` (`src/farmbench/engine/operational-rule-helpers.ts:30-35`) on `numberArg(input, 'trafficabilityZeroTicks', 0)`, `numberArg(input, 'windowTicks', 0)` and `input['filed'] === true` — all caller-supplied — and returns `{ state, code: 'OK', data: { granted } }` with no state read or mutation. The real claim reads `state.forceMajeure` and a safety notice instead (`advanced-systems.ts:1166-1180`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** An agent can be told `granted: true` by the advisory tool and still receive `CLAIM_DENIED` from `claim_force_majeure`, because the two use different evidence sources. The tool is a documented helper with no live effect on the claim outcome.
- **Fix:** Make `get_force_majeure` read `state.forceMajeure` and report `filed`, `zeroTicks`, `windowTicks` and which evidence source is satisfied, using the same `forceMajeureClaimStatus` helper as the claim tool; delete or clearly label the caller-number computation.

## F-04 — Medium-High — orientation does not expose the sale mechanics

- **Evidence:** `buildObservation` publishes contract delivery/payment deadlines (`src/farmbench/engine/observe.ts:1711-1734`) but has no fee, roll, cancel or claim view. `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37-45`) and `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`marketing-contracts.ts:4`) have no read tool. `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16-307`) lists `contract_sale` → `sign_marketing_contract` (`:266-270`) but no roll/cancel/claim lever, so the bounded opportunity slice (`observe.ts:44,1215`) never advertises them. [[lat.md/tool-catalog#Observation and memory]]
- **Effect:** The agent must know the three tool names and their arguments before it can act, and cannot quote the published fee or the claim evidence requirements in advance; it learns fees only from a completed mutation.
- **Fix:** Add a `get_contract_terms` read tool returning the engine quote, the published bands and the exact prospective fee/claim status with `enablingTool` hints, and add roll/cancel/relief entries to `PROFIT_OPPORTUNITIES` gated on an open contract.

## F-05 — Medium — `forceMajeureEligible` is a dead documented helper

- **Evidence:** `forceMajeureEligible` / `isForceMajeureEligible` (`src/farmbench/engine/programs.ts:39-47`) is re-exported by the public API (`public/engine.ts:520,578`, `public/engine-finance.ts:218,223`) and cited in comments as gating the zero-trafficability filing (`compliance.ts:693-698`, `tax-audit-night.ts:24-27`), but its only other appearances are those comments and re-exports; no production caller uses it to write any state. [[lat.md/agent-readiness#V2 re-analysis (current implemented state)]]
- **Effect:** The docs describe a gate that has no effect on the running season, reinforcing the F-01 dead seam.
- **Fix:** Use `forceMajeureEligible` as the gate in the new filing tool/tick described in F-01, or delete the helper and correct the comments.

## F-06 — Medium — cancel does not move buyer standing

- **Evidence:** `cancel_forward_contract` sets `status: 'defaulted'`, `shortfallQuantity` and `settlementCents`, posts cash and a notice (`advanced-systems.ts:1094-1124`), but never calls `recordDefaultReputation` / `recordSaleReputation`, never edits `extendedSystems.marketSalePaths.counterpartyStanding`/`defaults`/`blacklistedBuyers`, and emits no standing notice. The involuntary shortfall path does all of these (`src/farmbench/engine/marketing-contracts.ts:861-918`; reputation helpers at `reputation.ts:154,164`). [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** A voluntary spot buyback is standing-free while an involuntary delivery failure is penalised, yet both leave a `defaulted` contract, so "buyer standing changes on settlement" is false for the cancel path.
- **Fix:** Decide the policy: either apply `recordDefaultReputation` and a bounded `counterpartyStanding` hit on cancel (reusing `marketing-contracts.ts:861-901`), or introduce a distinct `cancelled` status and document that deliberate buybacks are standing-free.

## F-07 — Medium — no committed artifact; docs contradict the baseline

- **Evidence:** `src/farmbench/runner/scripted.ts` never calls `sign_marketing_contract`, `roll_forward_contract`, `cancel_forward_contract` or `claim_force_majeure` (only generic `invokeTool` at `:116,826`). `docs/reference/scripted-year-baseline.json:16-44` records seed 1/2/3 profits +435,967 / +1,521,078 / +1,860,325¢ with `profitable:true`, but `README.md:5` says the scripted driver is "not reliably profitable across fixed seeds" and [[lat.md/validity-evidence#Baselines]] says both "profitable on one of the three seeds" and "unprofitable on all three seeds".
- **Effect:** No published evidence shows roll, buyback or relief value reaching cash, receivables, NAV or standing, and the docs cannot be used to set agent expectations.
- **Fix:** Add a `roll_cancel_relief` driver with a committed before/after artifact (cash, ledger entries, contract statuses, standing, terminal NAV for seeds 1/2/3), verify it in `scripts/check-reference-year.ts`, and reconcile the README and [[lat.md/validity-evidence#Baselines]] with the regenerated baseline. [[lat.md/validity#Publication gates]]

## F-08 — Info (probe limitation) — fixed-seed probe unreproducible

- **Evidence:** One attempted command `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` resolved to `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed "1"`, printed `{"level":"info","message":"run started","tool":"scripted_farm_year"}`, then `Canonical JSON does not allow values of type undefined` and exited 1. The brief predicted `EIO reading ".../core/rng.ts"` / 9p `Input/output error`; the observed error differs and is recorded verbatim. No result was produced.
- **Effect:** No runtime confirmation of fee debits, contract mutation or the claim gate; all findings are source-plus-artifact verified. This is an environment/observability limitation, not a fabricated product result. [[lat.md/validity-evidence#Baselines]]
- **Fix:** Diagnose the undefined-field canonical serialisation failure in the scripted driver/snapshot path, then re-run the fixed-seed probe and commit its output.

## F-09 — Info (verified working, no fix required)

- **Evidence / live-caller chains:**
  - `contractRollOutcome` (`marketing-contracts.ts:973-1005`), `contractCancelOutcome` (`:1020-1056`) and `forceMajeureClaimStatus` (`:1070-1095`) all have live production callers at `advanced-systems.ts:907,1039,1176`, registered at `:1715-1717`. The suspected "no live caller" seam is false. [[lat.md/marketing-channels#Forward contracts and collections]]
  - Calibrated bands are consumed by default: `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37-45`) → `htaRollFeeCentsPerBu()` / `htaShortfallCancellationFeeCentsPerBu()` (`:55-69`) → `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`marketing-contracts.ts:4`) and the helper defaults (`:990-991,1037-1039`).
  - Roll fee and cancel net post real ledger entries to `cash`/`marketing` and recompute `finance.cashCents` (`advanced-systems.ts:920-948,1052-1093`); insufficient funds rejects without mutation (`:923-929,1073-1079`).
  - Caller prices are rejected: engine `marketPrice` is the only roll/cancel price source (`advanced-systems.ts:884-885,1023-1024`) and signing rejects `price`/`priceCents` (`registry/markets.ts:861-878`).
  - Cancelled (`defaulted`) and relieved (`settled`) contracts are excluded from night re-settlement, which only processes `status === 'open'` (`marketing-contracts.ts:655-662`), so no double count.
  - Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and phase-`'*'` availability of all three tools work ([[lat.md/simulation#Phase clock]]).
- **Effect:** The roll and cancel fee plumbing is real and engine-priced; the failures are confined to fee overrides, the relief seam and observability/evidence.
- **Fix:** None required; preserve these behaviours when fixing F-01–F-07.

## F-10 — Low — relief and cancel lack distinct observable outcomes

- **Evidence:** A granted claim writes `status:'settled'`, `settlementCents: 0`, full delivered quantity and a `FORCE_MAJEURE_RELIEF` notice with no ledger posting (`advanced-systems.ts:1193-1231`); a cancel writes `status:'defaulted'` (`:1094-1099`), the same status an involuntary shortfall uses (`marketing-contracts.ts:926-941`). Neither posts a receivable or NAV reconciliation specific to the action.
- **Effect:** Even after F-01 is fixed, a fee/relief check sees only a status and notice for relief, and cannot distinguish a deliberate buyback from a failure by contract status alone.
- **Fix:** Add a `cancelled` status (or a `reliefGranted`/`cancelledBy` flag) and decide/document whether relief should post a receivable or NAV reconciliation; echo the chosen status in `buildObservation` deadlines.

## Recommended fix order

1. **F-01** — create the `state.forceMajeure` writer and wire both evidence producers; nothing in the relief half of the loop functions until a real claim can be granted.
2. **F-02, F-03** — stop caller fee overrides so published bands are always charged, and make the advisory force-majeure read state-derived so it agrees with the claim gate.
3. **F-04, F-05** — expose contract terms, bands and the three actions through reads/opportunities, and make `forceMajeureEligible` the live gate it is documented to be.
4. **F-06, F-10** — settle the buyer-standing policy for voluntary cancels and give cancel/relief distinct observable statuses.
5. **F-08, F-07** — repair the fixed-seed runtime path, add the `roll_cancel_relief` driver and committed artifact, and align the profitability docs with the regenerated baseline; re-run this audit once probes work.
