# Findings and fixes — ecosystem-credit-sale farmer (v2)

Severity-ranked findings from an original source-verified audit of the ecosystem-credit sales/valuation loop against the **current** tree. Every section-4 symbol and every helper named by the docs was opened and its callers traced across `src/` and `tests/`; dispatcher routes, tool schemas, work-order/night wiring, settlement, scoring and committed artifacts were checked. One fixed-seed dispatcher probe was attempted and failed with EIO on four retries (F-09), so no probe outcome is claimed; no live model provider was used. Profit/artifact statements rest on `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `enroll_ecosystem_market_season` — the only in-season contract — is missing `programId`/`practice` from its closed provider schema, so the agent cannot open the auto-settle path. | 1, 4, 6, 8 |
| F-02 | Medium-High | `get_ecosystem_markets` still reports settled credits as outstanding NAV; scoring's `ecosystemCredits`/`ecosystemCreditsNavCents` alias pair is duplicative. | 3, 7 |
| F-03 | Medium-High | Clawback now moves `processor` reputation, but that counterparty is not priced by any sale; standing hit is economically inert. | 5 |
| F-04 | Medium | `buildObservation` sales slice hardcodes `settlementQuoteCents: 0` and `evidenceLogged: 0` and is budget-pruned before the agent can use it. | 1 |
| F-05 | Medium | Caller `measurementUncertaintyPct`/`reversalPct` are forwarded without validation and can throw uncaught `RangeError` at verify/cancel. | 2, 5 |
| F-06 | Medium-High | Committed credit artifact fabricates a verified record and exercises only manual settlement; no gate, auto path, clawback, NAV or standing evidence. | 2, 4, 8 |
| F-07 | Info (works) | Evidence gate is genuinely state-backed: filed log actions bind evidence to field/practice and reject unmatching claims. | 2 |
| F-08 | Info (works) | Engine-priced manual and auto settlement both post real cash, share the settlement note, and do not double-pay; a scored credit NAV bucket exists. | 3, 4, 6, 7 |
| F-09 | Info (limitation) | Fixed-seed probe unreproducible: EIO on `facade.ts`/`dispatcher.ts` reads across four retries. | all |

---

## F-01 — High — the in-season enrollment tool is not expressible through the public schema

- **Evidence:** `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1` and `ecosystemShortTermProgram` (`src/farmbench/engine/ecosystem-markets.ts:18,50-57`) are applied only at `src/farmbench/tools/registry/programs.ts:699,731-749` (`enroll_ecosystem_market_season`); catalog rows are 5/3/5 years (`src/farmbench/catalog/data/ecosystem-markets/programs.json:10,28,46`) and the legacy `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1270-1397`) uses them unchanged. The tool is absent from `src/farmbench/tools/input-schema-fallbacks.json`, and the committed `docs/reference/tools/programs-2.json` is `additionalProperties:false` with 415 properties but **no** `programId` or `practice`; `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-468`) also lacks them. Provider schemas are built by `fallbackArgKeysFor` (`input-schema-fallbacks.ts:471-477`) → `registry.ts:240-252`.
- **Effect:** an agent restricted to the advertised tool surface either cannot call the season enrollment tool at all (additional properties rejected) or gets `UNKNOWN_PROGRAM`/empty practice from the legacy tool and enrolls on a contract that cannot reach term within 365 days. The auto-settlement, expiry and one-year credit lifecycle are therefore unreachable in a normal tool-driven season, even though the engine side is wired. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **Fix:** add a narrow `TOOL_ARG_KEYS_BY_NAME` entry and `REQUIRED_TOOL_ARGS` alternatives for `enroll_ecosystem_market_season` exposing `programId`, `practice`, `fieldId`, `cropId`, `acres`, `loggedActions`; regenerate `docs/reference/tools/programs-2.json`; add an `enroll_ecosystem_market_season` opportunity/observation hint and distinguish the two tools' settlement horizons.

## F-02 — Medium-High — settled credit value is still reported as outstanding NAV

- **Evidence:** `get_ecosystem_markets` computes `navCents` via `ecosystemNavCents` for every record (`src/farmbench/tools/registry/advanced-systems.ts:190-202`) and sums `totalNavCents` (`:209-212`). `ecosystemNavCents` checks only `record.status === 'verified'` (`src/farmbench/engine/ecosystem-markets.ts:562-570`), while manual/auto settlement keeps `status: 'verified'` and adds `note: 'credits settled'` (`advanced-systems.ts:1527`; `ecosystem-markets.ts:520`; `financial-lifecycle.ts:287`). Scoring instead uses the note-aware `ecosystemCreditsNavCents` (`ecosystem-markets.ts:385-403`; `scoring.ts:125`), so only the read view is wrong.
- **Effect:** a seed-1 agent reconciling `totalNavCents` to its cash ledger sees the same credit counted twice and can misjudge profitability; the read view is a latent double-count if it is ever wired into scoring. `pendingClawbackCents` is likewise computed for settled records (`advanced-systems.ts:198-201`). [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- **Fix:** zero `navCents` and pending clawback for records with `note: 'credits settled'`, add `settled: true` to the record view, and publish the scored holding/forced values rather than a bare alias pair (`scoring.ts:474-475,516-517`).

## F-03 — Medium-High — clawback standing hit has no economic effect

- **Evidence:** `cancel_ecosystem_enrollment` posts the cash debit and calls `adjustReputation(next, COUNTERPARTY.processor, -standingHit, ...)` (`src/farmbench/tools/registry/programs.ts:865-905`) and returns `buyerStandingBefore`/`after` (`:916-920`). Every live `COUNTERPARTY.processor` reference is `reputation.ts:202,209` and this handler (`programs.ts:867,901,919`); the only priced counterparty path is `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:890-904`) called with `COUNTERPARTY.elevator` by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:151-155`). Ecosystem price has no reputation term (`ecosystem-markets.ts:551-559`); community standing (`community.ts#adjustNeighbourStanding`) is untouched.
- **Effect:** the persona's "early exit damages buyer standing and therefore future terms" hypothesis is false in economic terms — the score moves but no price, term or community multiplier changes, and the delta is not surfaced in observation. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- **Fix:** route the hit to a counterparty id the sale paths price (or add a standing term to credit price/terms), call `adjustNeighbourStanding` for the community channel, and publish buyer/neighbour standing deltas in `Observation.sales.ecosystem`.

## F-04 — Medium — orientation publishes a zero quote and zero evidence count

- **Evidence:** `buildSalesObservationSlices` projects ecosystem records with literal `settlementQuoteCents: 0` and `evidenceLogged: 0` (`src/farmbench/engine/observe-views.ts:733-743`), although the records carry a real quote (`ecosystem-markets.ts:273-276,320-323`) and the operations log carries filed actions (`operations-log.ts:193-208`). The slice is attached by `buildObservation` (`observe.ts:1249`) but can be pruned by the 900-char budget order where `ecosystem` is eighth (`observe-views.ts:213,216-247`).
- **Effect:** the agent cannot see the quote it would settle at, evidence progress, fee basis or payment terms; the only visible number is a misleading zero, which undermines the "observe then act" loop. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- **Fix:** read `record.settlementQuoteCents` and the matching filed-log count into the slice, add `registryFeeCents`, `endsYearIndex`/`endsDay` and `note`, and raise the slice budget/priority so credit records survive pruning.

## F-05 — Medium — unvalidated caller knobs reach verification and cancellation

- **Evidence:** both enrollment tools forward `measurementUncertaintyPct` verbatim (`advanced-systems.ts:1329-1337`; `programs.ts:740-748`); `cancel_ecosystem_enrollment` forwards `reversalPct` (`programs.ts:853`). `ecosystemCreditUnits` throws `RangeError` outside `[0,100]` (`ecosystem-markets.ts:116-122`) and `ecosystemPermanenceClawback` throws above 100 (`:601-603`), but `verify_ecosystem_credits` (`advanced-systems.ts:1408-1465`) and the cancel handler have no try/catch. The committed tool schemas advertise these keys without required constraints (`docs/reference/tools/ecosystem-markets-*.json`). Importantly, no ecosystem settlement tool accepts a caller price (`:1503-1506`), so this is a self-harm/robustness issue rather than a mint.
- **Effect:** a malformed tool call produces an uncaught error instead of a clean `VALIDATION_ERROR`, and a caller can zero its credits (uncertainty 100) or force a full clawback (reversal 100) without warning. [[lat.md/tool-domains#Tool domains#Result codes]]
- **Fix:** clamp/validate both fields at the handler boundary and wrap engine calls in try/catch returning `VALIDATION_ERROR` with the offending field; narrow the generated schemas so the knobs are typed and bounded.

## F-06 — Medium-High — committed credit evidence bypasses the gate and the auto path

- **Evidence:** `verifiedEcosystemState` mints a verified record with `verifyEcosystemCredits({ ..., practiceVerified: true })` and no evidence (`src/farmbench/runner/scripted.ts:978-1008`), then the scenario only calls `settle_ecosystem_credits`, `build_digester` and `settle_biogas_revenue` (`:1177-1197`). The baseline artifact records `targetValueFlowCents: 1003150` and `settle_ecosystem_credits: OK` but no `settledEcosystemIds`, clawback, standing, NAV or expiry fields (`docs/reference/scripted-year-baseline.json`). `README.md:3` and `[[lat.md/validity-evidence#Validity evidence#Baselines]]` quote seed profits (−478,835/+945,707/+1,469,650) that disagree with the artifact (−470,673/+883,993/+1,511,275).
- **Effect:** there is no reproducible season-level proof that evidence gates issuance, that the auto path pays, that a credit is paid exactly once across both paths, or that credit value moves scored NAV; prose drift can mislead an agent reading the docs. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** add a seeded two-arm driver using the real tool chain (`file_log_entry` → season enroll → verify → settle / auto-settle), record cash deltas, settled ids, clawback, standing and credit NAV, assert one payment per id, and regenerate the baseline prose from the artifact.

## F-07 — Info (verified working) — the evidence gate is real

- **Evidence:** `verify_ecosystem_credits` (`advanced-systems.ts:1433`) → `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:332-382`) → `ecosystemEvidenceValid` state branch (`:182-195`) checks field id, acres and `filedByAgent` log entries written by `file_log_entry` (`records.ts:20`; `operations-log.ts:193-208`), and `ecosystemFieldPracticeEligible` (`:207-240`) requires practice-specific filed actions via `evaluatePracticeEvidence` (`verification.ts:429`). Failed claims return `status:'rejected', creditsIssued:0` and `REJECTED`/`accepted:false` (`:345-364`; `advanced-systems.ts:1455-1463`).
- **Effect:** a caller cannot self-certify credits with a bare boolean; evidence genuinely gates issuance. [[lat.md/environmental-systems#Environmental systems#Environmental readiness integration]]
- **Fix:** none required; preserve the gate when fixing F-01/F-06 and pin a negative counterfactual in the new artifact.

## F-08 — Info (verified working) — engine-priced payment, two guarded paths and a scored NAV bucket

- **Evidence:** `ecosystemCreditPaymentCents` (`ecosystem-markets.ts:551-559`) is the sole price source for manual (`advanced-systems.ts:1503-1506`), finance-sweep (`financial-lifecycle.ts:252-255`) and compliance-sweep (`ecosystem-markets.ts:495`) settlement. All three honor `note:'credits settled'` (`advanced-systems.ts:1489,1527`; `financial-lifecycle.ts:244-247,287`; `ecosystem-markets.ts:488-493,520`). Programs reach finance in every ruleset (`systems.ts:87-92` → `finance-system.ts:100-113,137`), and scoring carries `ecosystemCredits` through raw sums, breakdown, total and a 0.5 forced haircut (`scoring.ts:121-142,409-411,437,474-475,495,516-517,578-579`).
- **Effect:** credit cash is real, not advisory; the two paths cannot double-pay; verified-but-unsettled credit value does raise NAV. The v1 critical seams are disproven in current source. [[lat.md/marketing-channels#Marketing channels#Ecosystem markets]]
- **Fix:** none required; add a counterfactual assertion for the no-double-pay invariant when building F-06's artifact.

## F-09 — Info (limitation) — fixed-seed probe unreproducible under EIO

- **Evidence:** one probe was attempted with `FARMBENCH_DATA_DIR=/tmp/opencode/fb-v2-probe ./node_modules/.bin/bun run /tmp/opencode/v2-sales-probe.ts` (imports `createRun` from `engine/facade.ts`, `createSession`/`invokeTool` from `runner/dispatcher.ts`, `listTools` from `tools/registry.ts`); four retries returned `error: EIO reading ".../src/farmbench/engine/facade.ts"` three times and `./node_modules/.bin/bun: Input/output error` once. `bun` is not on `PATH`. No dispatcher call completed, so no runtime value is reported.
- **Effect:** reachability and rejection claims in this audit are source-verified plus artifact-backed, not probe-backed; the shared 9p mount makes a fresh rerun uncertain. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** none in product code; document the absolute-bun command and retry policy in audit tooling, and re-run once the mount is stable to confirm source-derived conclusions.

## Resolved since v1

- **v1 F-01 (auto-settlement unwired in `standard`):** fixed — `catalogSystemOptions` now supplies `ecosystemPrograms` for non-realism rulesets (`src/farmbench/engine/systems.ts:87-92`), and both night hooks pay cash (`finance-system.ts:113,137`; `financial-lifecycle.ts:237-289`; `ecosystem-markets.ts:471-548`).
- **v1 F-02 (no scored NAV bucket):** fixed — `ecosystemCredits` bucket is in `RawNavSums`, total, breakdown and both bases (`src/farmbench/engine/scoring.ts:121-142,409-411,437,474-475,495,578-579`).
- **v1 F-03 (contracts outlive the horizon):** partly fixed — 1-year season program and enrollment tool exist (`ecosystem-markets.ts:18,50-57`; `programs.ts:683-812`); the remaining schema blocker is F-01.
- **v1 F-04 (clawback never touched standing):** partly fixed — `programs.ts:865-921` now calls `adjustReputation` and returns before/after scores; the remaining inertness is F-03.
- **v1 F-05 (orientation count-only):** partly fixed — structured `ecosystem` sales slice and contract-end alerts exist (`observe-views.ts:733-751`; `observe-alerts.ts:622-638`); the zeroed fields are F-04.
- **v1 F-06 (expiry notice-only):** fixed — `expireEcosystemRecordsForState` posts cash and writes cash balance (`ecosystem-markets.ts:471-548`).
- **v1 F-09 (no driver/artifact):** partly fixed — `energy_biogas_ecosystem_credits` scenario and committed cash-flow artifact exist (`scripted.ts:1177-1197`; `docs/reference/scripted-year-baseline.json`); remaining gaps are F-06.
- **v1 F-10 (invalid uncertainty throws):** still open in current source — see F-05 (`advanced-systems.ts:1329-1337`; `ecosystem-markets.ts:116-122`).

## Recommended fix order

1. **F-01** — expose `programId`/`practice` (and required alternatives) for `enroll_ecosystem_market_season` so the in-season auto-settlement loop is reachable at all.
2. **F-06** — rebuild the seeded artifact through the real evidence-gated tool chain with manual and auto arms, one-payment-per-id assertion, and clawback/NAV/standing deltas; reconcile baseline prose.
3. **F-02, F-04** — make the read tool and observation reflect settled value and real quotes/evidence so the agent can reconcile cash to NAV.
4. **F-03** — give the clawback standing hit an economic channel and expose it in observation.
5. **F-05** — validate/clamp caller uncertainty and reversal and return clean domain rejections.
6. **F-09** — re-run the fixed-seed probe when the mount is stable and record the exact envelope verbatim.
