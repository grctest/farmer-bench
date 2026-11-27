# Findings and fixes — roll cancel force majeure farmer (v2)

Original re-audit of the priced-roll, spot-buyback and evidence-gated-relief loop against current source. Every section-4 symbol was opened and traced to all callers in `src/` and `tests/`; registration, ledger settlement, Night wiring and committed artifacts were checked. Three fixed-seed probe attempts failed with the shared-mount EIO predicted by the brief; no runtime result is fabricated. Findings rest on source plus `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Force-majeure evidence is caller-supplied tick arithmetic; no state-derived weather producer, so relief can be forged. | 6, 8 |
| F-02 | Medium-High | Granted relief posts no cash, receivable or NAV reconciliation — only status and notice. | 6, 8 |
| F-03 | Medium | Cancellation leaves buyer standing untouched and has no recovery hint; in-band fees remain caller-selectable. | 3, 5 |
| F-04 | Medium-High | Orientation advertises no roll/cancel/claim opportunity; `Observation.buyerStanding.feeBands` is declared but never populated. | 1, 3 |
| F-05 | Medium-High | No committed artifact or driver exercises roll, cancel or claim; README profit figures disagree with the baseline. | 8 |
| F-06 | Low | Second evidence source (`completeSafetyInspection`) has no production caller; filing maps `EVIDENCE_MISSING` to a generic validation error. | 6 |
| F-07 | **Info (works)** | Roll/cancel helpers, bands, fee debits, engine quotes, registration and no-double-settlement are live. | 2–5, 8 |
| F-08 | Info (probe limitation) | Three `--seed 1` attempts aborted on 9p EIO while loading CLI command modules. | 7 |
| F-09 | Low | No preview tool; the roll helper's `priceDeltaCents`/`netCents` are advisory but look like realized P&L. | 2, 4 |

---

## F-01 — High — force-majeure evidence can be fabricated by the caller

- **Evidence:** `file_force_majeure` (`src/farmbench/tools/registry/compliance.ts:741-789`) accepts `zeroTrafficabilityTicks`/`windowTicks` from tool arguments (`:752-756,777-784`). `fileForceMajeureRecord` (`src/farmbench/engine/marketing-contracts.ts:185-247`) validates only safe integers and `windowTicks >= 1` (`:195-199`), gates with `forceMajeureEligible` (`src/farmbench/engine/programs.ts:39-44`: `zeroTicks > 0 && reportFiled`) and writes `state.forceMajeure` (`:227-231`). Across `src/` the only other occurrence of zero-trafficability data is descriptive config `src/farmbench/engine/calibrated-weather.ts:300`; no tool or night pass derives and writes tick counts.
- **Effect:** an agent can type `zeroTrafficabilityTicks: 999, windowTicks: 1` with any non-empty `evidence` string, satisfy `weatherRecord` in `claim_force_majeure` (`advanced-systems.ts:1214-1220`) and obtain `ACT_OF_GOD` relief without any real weather disruption. The evidence gate changes the outcome, but not for evidence-based reasons.
- **Fix:** derive zero-trafficability ticks from state (count nightly `isTrafficable === false` ticks in the scheduler or a filed weather record), make the tool's tick arguments `ignoredArgs`, and require a state-backed record id in `fileForceMajeureRecord`. [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]

## F-02 — Medium-High — relief is notice-only

- **Evidence:** the grant branch of `claim_force_majeure` (`advanced-systems.ts:1233-1265`) replaces contract terms with `relievedForwardTerms({})` (`src/farmbench/engine/marketing-plan.ts:533-536`) and appends `forwardReliefNotice` (`:543-555`); there is no `postLedgerEntry`, receivable field or NAV reconciliation in the branch. [[lat.md/finance#Ledger]]
- **Effect:** a granted claim reduces a shortfall penalty in prose but produces no cash or scored-value delta the agent can verify; only the contract status changes.
- **Fix:** post a priced relief/waiver entry or explicit receivable reconciliation and echo the delta in `data`; keep `relieved` as the distinct observable status.

## F-03 — Medium — cancel leaves standing untouched; in-band fees still caller-selectable

- **Evidence:** the cancel handler (`advanced-systems.ts:1041-1175`) posts cash (`:1088-1128`) but never calls `recordDefaultReputation`/`recordSaleReputation` (the import at `:61` is used at `:532` in another tool); the involuntary shortfall path does (`marketing-contracts.ts:900`). Caller `cancelFeeCents` is forwarded at `advanced-systems.ts:1071-1079` and honoured when within `CONTRACT_FEE_BANDS.htaShortfallCancellation` (`marketing-contracts.ts:1368-1372`); roll is analogous (`:931-939`, `:1300-1305`).
- **Effect:** a deliberate buyback now has a distinct `cancelled` status (fixing v1's shared-status complaint) but no relationship consequence, and an agent can select band-minimum fees without a negotiated-fee notice.
- **Fix:** decide and document the standing policy for voluntary cancels; require an explicit negotiation flag for in-band fee overrides and echo published vs applied cents. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]

## F-04 — Medium-High — action and fee discovery are incomplete

- **Evidence:** `PROFIT_OPPORTUNITIES` has only `contract_sale → sign_marketing_contract` (`src/farmbench/engine/profit-opportunities.ts:265-270`); `namedDeadlines` pushes `contract_delivery` rows with no `enablingTool` (`src/farmbench/engine/observe-alerts.ts:372-378`); `Observation.buyerStanding.feeBands` is declared (`src/farmbench/engine/observe.ts:721-735`) but the only `feeBands:` occurrence in that file is the type, so `buildObservation` never fills it. Bands are reachable only through `get_negotiation_status` (`advanced-systems.ts:102`).
- **Effect:** the agent must already know tool names and must call a negotiation tool to learn fees; it cannot quote claim evidence requirements before acting.
- **Fix:** add a `get_contract_terms` read tool with enabling-tool hints, populate or delete the observation `feeBands` field, and add roll/cancel/relief opportunity rows. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## F-05 — Medium-High — no fixed-seed evidence for this tech tree

- **Evidence:** `docs/reference/scripted-year-baseline.json:47-334` has no roll/cancel/force-majeure scenario; `src/farmbench/runner/scripted.ts` sells grain only via `sell_spot` (`:721,1019,1093,1117`). The year artifact records −470,673 / +883,993 / +1,511,275 cents for seeds 1/2/3 (`:14-44`), while `README.md:3` quotes −478,835 / +945,707 / +1,469,650. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no committed artifact proves fees or relief reach cash/NAV, and the prose baseline is stale.
- **Fix:** add a `roll_cancel_relief` driver with per-action cash/ledger/status deltas, enforce them in `scripts/check-reference-year.ts`, and reconcile the README.

## F-06 — Low — second evidence source unwired; error code conflated

- **Evidence:** `completeSafetyInspection` (`src/farmbench/engine/safety.ts:260-291`) is the sole producer of `SAFETY_INSPECTION_DONE` and has only test callers (`tests/unit/engine/safety-waste-depth.test.ts:104-133`); `compliance.ts:785-787` remaps `EVIDENCE_MISSING` to `VALIDATION_ERROR`.
- **Effect:** the inspector sign-off branch of the claim gate cannot be exercised through public tools, and a no-evidence filing looks like a malformed call.
- **Fix:** expose the safety-inspection chain as a tool and preserve a distinct `EVIDENCE_MISSING` result code.

## F-07 — Info (verified working, no fix required)

- **Evidence / live-caller chains:** `contractRollOutcome` (`marketing-contracts.ts:1272`) ← `advanced-systems.ts:934`; `contractCancelOutcome` (`:1338`) ← `:1074`; `forceMajeureClaimStatus` (`:1405`) ← `:1216`, `compliance.ts:708`, `marketing-contracts.ts:216`. `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37-45`) → `htaRollFeeCentsPerBu()` (`:67-72`) → `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`:4`) → helper defaults (`:1290-1308,1356-1375`) → cash ledger postings (`advanced-systems.ts:957-974,1088-1128`). Caller prices are rejected: the roll/cancel quote is `marketPrice(...)` at `:912,1059`. Distinct `cancelled`/`relieved` statuses are validated by `isExcusedContractStatus` (`info-state.ts:161-166`), and Night re-settlement filters `status === 'open'` (`marketing-contracts.ts:904-911`). Four-phase/365-day clock and phase-`'*'` registration hold (`advanced-systems.ts:891,1038,1183`; `registry.ts:184-186`). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
- **Effect:** the suspected dead/advisory seam is disproven; roll and cancel fees are genuinely charged, bounded and engine-priced.
- **Fix:** none; preserve these behaviours when addressing F-01–F-06.

## F-08 — Info (probe limitation)

- **Evidence:** three `--seed 1` attempts (`./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1`, twice, and `./node_modules/.bin/bun src/farmbench/cli.ts run ...`) each exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<leaderboard|report|verify-run>.ts"`; no tool call executed. `/workspace/.tools/bun` does not exist here. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no runtime confirmation of fee debits, contract mutation or the claim gate; all findings are source/artifact verified.
- **Fix:** re-run on a healthy mount or via an in-process dispatcher harness and commit the exact output.

## F-09 — Low — advisory spread and no preview

- **Evidence:** `contractRollOutcome` returns `priceDeltaCents` and `netCents` (`marketing-contracts.ts:1310-1316`) but `roll_forward_contract` posts only `feeCents` (`advanced-systems.ts:949-975`); no preview tool calls the helpers before mutation.
- **Effect:** an agent can misread `netCents` as realized cash and cannot quote a fee before committing.
- **Fix:** relabel the spread advisory or post it, and add a read-only preview.

## Resolved since v1

- **v1 F-01 (relief unreachable):** now reachable through the `file_force_majeure` tool (`compliance.ts:741-789`) → `fileForceMajeureRecord` (`marketing-contracts.ts:185-247`), which writes `state.forceMajeure`; the claim can be granted via state-derived signals (`advanced-systems.ts:1206-1220`). Residual weakness is F-01 above (caller-supplied evidence).
- **v1 F-02 (caller fee bypass):** out-of-band fees are now ignored with `ignoredFeeOverride` and `publishedFeeCentsPerUnit` (`marketing-contracts.ts:1289-1308,1355-1375`).
- **v1 F-03 (advisory `get_force_majeure`):** now state-derived with `ignoredArgs` (`compliance.ts:695-732`).
- **v1 F-04 (fee bands unobservable):** `contractFeeBandMenu` (`marketing-contracts.ts:51-84`) is returned by `get_negotiation_status` (`advanced-systems.ts:102`); residual discovery gaps remain F-04.
- **v1 F-05 (dead `forceMajeureEligible`):** live gate at `marketing-contracts.ts:209` (helper `programs.ts:39-44`).
- **v1 F-06 (cancel/default share a status):** distinct `cancelled`/`relieved` terms at `marketing-plan.ts:533-540`, validated by `info-state.ts:161-166`; standing effect remains F-03.
- **v1 F-10 (both statuses identical):** resolved by the same distinct statuses, though relief remains notice-only (F-02).

## Recommended fix order

1. **F-01** — replace caller-supplied filing ticks with state-derived weather evidence; without this the relief gate is a forgeable check.
2. **F-02** — give a granted claim a real settlement/receivable effect so the outcome is verifiable.
3. **F-04** — expose terms, bands and enabling tools through observation so the agent can plan the loop.
4. **F-05** — add the `roll_cancel_relief` driver/artifact and reconcile the README baseline.
5. **F-03, F-06** — settle the cancel-standing policy and wire the inspector evidence source.
6. **F-09, F-08** — add previews/labels and re-run the seed-1 probe when the mount permits.
