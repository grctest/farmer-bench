# Findings and fixes — contract default and appeal farmer (v2)

Severity-ranked findings from an original, source-verified audit of the default-and-appeal loop. Every section-4 symbol and named helper was opened in current source and its callers traced across `src/` and `tests/`, including night settlement, cash posting, standing/reputation stores, fallback-schema expressibility and the committed baseline. One fixed-seed probe was attempted and failed three times with injected I/O errors (F-06); no runtime result is fabricated and no live model provider was used. V1 gaps now closed are listed under **Resolved since v1**.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Medium-High** | The `evidence`/`evidenceType` argument the appeal gate reads is absent from the generated tool schema; only `notes`/`reason` aliases are expressible. | 6 |
| F-02 | **Medium** | No default-marker/due-collection view in `buildObservation`; two unreconciled buyer-standing stores remain. | 1, 5 |
| F-03 | **Medium** | A granted appeal restores score and `defaults` but leaves the `violations` counter incremented. | 5 |
| F-04 | **Medium** | No committed default-vs-appeal driver/artifact; the reference year never defaults or appeals. | 8 |
| F-05 | **Low** | Prose baseline (`README.md:3`, [[lat.md/validity-evidence#Baselines]]) disagrees with the committed JSON profits. | 8 |
| F-06 | **Info** | Fixed-seed probe unreproducible: three attempts failed with injected EIO / transient module errors. | 7 |
| F-07 | **Info (works)** | Markers, permanent 50% haircut, live delay constant, blacklist, priced reputation hit, evidence gate and restoration all mutate real state. | all |
| F-08 | **Info (works)** | Force-majeure evidence is validated and written by a production helper rather than trusted from caller booleans. | 6 |

---

## F-01 — Medium-High — appeal evidence argument is not schema-expressible

- **Evidence:** `appeal_contract_default` reads `evidence`, `evidenceType`, `notes` and `reason` (`src/farmbench/tools/registry/market-channels.ts:66-72`) and gates on `appealEvidenceSatisfied` (`:84-95`; helper at `src/farmbench/engine/marketing-contracts.ts:127-142`). But `TOOL_ARG_KEYS_BY_NAME['appeal_contract_default']` in `src/farmbench/tools/input-schema-fallbacks.json` has no `evidence`/`evidenceType`, and shared `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-468`) adds only `notes` and `reason` (`:458-459`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a native tool-caller following the tool description and sending `evidence` may fail dispatch validation before reaching the gate; the documented "with evidence" arm is reachable only through undocumented aliases.
- **Fix:** add `evidence` and `evidenceType` to the fallback entry (or to `COMMON_TOOL_ARG_KEYS`) and add a test that a schema-driven appeal with `evidence` reaches `APPEAL_GRANTED` once a `buyer_default:` marker exists.

## F-02 — Medium — no orientation slice and two standing stores

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) has no `dueCollections`, `buyerDefaultMarkers` or default-alert slice. `counterpartyStanding` (`market-channels.ts:235-236`) and `reputation.counterparties[id].score` (`src/farmbench/engine/reputation.ts:95-112`) are moved by default and appeal (`marketing-contracts.ts:847-850,148-171`; `market-channels.ts:173-183`) but never reconciled. [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** the agent cannot see a pending default from observation, and `get_market_standing` can disagree with `get_reputation` after an appeal.
- **Fix:** add `dueCollections`, `buyerDefaultMarkers`, `blacklist` and priced `reputationScore` to observation with `enablingTool:'appeal_contract_default'`, and serve one reconciled standing view from both stores. [[lat.md/tool-catalog#Observation and memory]]

## F-03 — Medium — appeal leaves the `violations` counter

- **Evidence:** `adjustReputation` increments `violations` whenever a negative delta is applied (`src/farmbench/engine/reputation.ts:119-151`, specifically `:137`), and `recordDefaultReputation` applies −25/−30 (`:164-176`). `restoreDefaultReputation` (`src/farmbench/engine/marketing-contracts.ts:148-171`) calls `adjustReputation` with +30 and decrements only `defaults` (`:160-170`).
- **Effect:** after a granted appeal the score and `defaults` are restored but `violations` remains incremented, so the buyer record is not fully cleared and two tools can still disagree on "standing". [[lat.md/community-welfare#Counterparty reputation]]
- **Fix:** decrement `violations` on restoration or use a neutral reason string so the counter is not incremented, and add a before/default/after-appeal assertion on the full counterparty record.

## F-04 — Medium — no committed default/appeal artifact

- **Evidence:** `src/farmbench/runner/scripted.ts:721-725` makes no contract, default or appeal calls; `docs/reference/scripted-year-baseline.json`'s `mechanicScenarios` list contains no default/appeal row.
- **Effect:** no published evidence that the haircut, delay, blacklist or appeal restores cash, receivables, NAV or buyer score. [[lat.md/validity-evidence#Baselines]]
- **Fix:** add a `contract_default_appeal` driver and a committed granted-vs-denied artifact with cash, receivables, NAV, `defaults`, `blacklistedBuyers` and buyer score. [[lat.md/validity#Publication gates]]

## F-05 — Low — prose baseline drifts from the artifact

- **Evidence:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] report −478,835 / +945,707 / +1,469,650 cents; `docs/reference/scripted-year-baseline.json` records −470,673 / +883,993 / +1,511,275.
- **Effect:** profitability guidance is unreliable for the persona whose score the default/appeal should move.
- **Fix:** regenerate prose and artifact together and assert agreement in `scripts/check-reference-year.ts`. [[lat.md/validity#Calibration and performance]]

## F-06 — Info — fixed-seed probe unreproducible

- **Evidence:** three attempts of `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe node_modules/.bin/bun src/farmbench/cli.ts run --seed 1` failed with `EIO reading ".../cli/commands/smoke.ts"`, `Cannot find module './cli/commands/archive-run.ts'`, `EIO reading ".../cli/commands/report.ts"` and `EIO reading ".../version.ts"`. The brief documents this 9p/EIO pattern; no result was fabricated.
- **Effect:** no runtime default-vs-appeal contrast; findings are source- and artifact-verified.
- **Fix:** after F-01, re-run on a stable filesystem in CI and commit the transcript. [[lat.md/validity-evidence#Baselines]]

## F-07 — Info (verified working, no fix required)

- **Evidence / live-caller chains:**
  - Haircut: `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`marketing-contracts.ts:101`) at `:740-743`; permanent write-off via `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:116`, `:810-812`) and `BUYER_DEFAULT_WRITE_OFF` notice (`:875-886`).
  - Delay: `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:109`) at `:807-809,871`.
  - Marker: `buyerDefaultKey` (`:104-106`) written at `:1173-1177`, read at `:737-739`; `clearBuyerDefaultMarkers` (`:254-266`) called by granted appeal (`market-channels.ts:153-161`).
  - Blacklist: written at `:842-846,1153-1157`, gates `signForwardContract` with `BUYER_BLACKLISTED` and `appealTool` (`:432-444`).
  - Reputation: `recordDefaultReputation` (`reputation.ts:164-176`) live at `marketing-contracts.ts:900,1168-1172`; `restoreDefaultReputation` (`marketing-contracts.ts:148-171`) live at `market-channels.ts:200-202`.
  - Appeal gate: `market-channels.ts:66-95,118-123` — no coin flip, caller booleans ignored.
  - Balanced ledger postings via `postLedgerEntry` (`src/farmbench/engine/ledger.ts`), 1,460-tick clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, [[lat.md/simulation#Phase clock]]).
- **Effect:** the default-and-appeal cascade is real state mutation, not advisory; residual debt is schema, observability and evidence.
- **Fix:** none; preserve as regression assertions.

## F-08 — Info (verified working) — force-majeure evidence is state-derived

- **Evidence:** `fileForceMajeureRecord` (`src/farmbench/engine/marketing-contracts.ts:185-247`) validates zero-trafficability ticks via `forceMajeureEligible` and `forceMajeureClaimStatus` (`:1405-1430`) before writing `state.forceMajeure`, and `appealEvidenceSatisfied` accepts that filing only when `zeroTicks >= windowTicks` (`:139-140`). Caller booleans are never authoritative. [[lat.md/compliance-trade#Chain audit and verification]]
- **Effect:** the "invalid force-majeure contract state" class of defect is closed; an appeal cannot be forged by a caller flag.
- **Fix:** none; keep the evidence gate under regression test.

---

## Resolved since v1

All major v1 findings for this persona were verified **fixed** in current source and are not reported as open:

- **`buyerDefaultKey` markers never written (v1 F-01):** written on default at `src/farmbench/engine/marketing-contracts.ts:1173-1177`, read at `:737-739`.
- **No evidence gate / coin-flip appeal (v1 F-02):** `appealEvidenceSatisfied` (`marketing-contracts.ts:127-142`) and `market-channels.ts:66-95,118` — no `draw < 0.35` grant; residual schema gap is F-01.
- **Haircut fully reversed (v1 F-03):** `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`marketing-contracts.ts:116,810-812`) and `BUYER_DEFAULT_WRITE_OFF` notice (`:875-886`).
- **Delay constant decorative (v1 F-04):** live at `marketing-contracts.ts:807-809,871`.
- **Appeal restored neither cash nor reputation (v1 F-05):** `restoreDefaultReputation` (`marketing-contracts.ts:148-171`) invoked at `market-channels.ts:200-202`; residual `violations` counter is F-03.
- **`clearBuyerDefaultMarkers` vacuous (v1 F-08):** now operates on real markers (`market-channels.ts:153-161`).
- **Invalid force-majeure state (CHANGELOG "Unreleased"):** state-derived writer `fileForceMajeureRecord` (`marketing-contracts.ts:185-247`), verified in F-08.
- **Baseline all-profitable claim (v1 F-11):** seed 1 now unprofitable in the JSON; residual numeric drift is F-05.

## Recommended fix order

1. **F-01** — make the appeal evidence argument schema-expressible so the granted arm is reachable through the public tool surface.
2. **F-02, F-03** — expose default markers/collections in observation, reconcile the two standing stores and fully clear the counterparty record on grant.
3. **F-04** — add the default-vs-appeal driver and committed before/after artifact.
4. **F-05** — reconcile baseline prose with the artifact.
5. **F-06** — re-run the fixed-seed probe on a stable mount and keep F-07/F-08's verified mechanics as regression assertions.
