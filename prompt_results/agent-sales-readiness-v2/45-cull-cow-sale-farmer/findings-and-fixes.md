# Findings and fixes — cull-cow-sale farmer

Severity-ranked findings from an original, source-verified audit of the no-counterparty cull-sale loop against the current tree. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; several v1 gaps are now closed and are listed under **Resolved since v1**. The fixed-seed probe was attempted three times and blocked by EIO, so no runtime figures are claimed. [[lat.md/livestock#Dairy and processing]]

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | Observation cull quote is a crude `standing × (100 − monthsLate)` formula, not the engine curve, and points at `send_to_processing`. | 1, 2 |
| F-02 | Medium-High | Two cull outlets diverge: `sellLivestock` uses state-derived class curve + reputation; `cull_livestock` uses flat default price and no reputation. | 3, 6, 7, 8 |
| F-03 | Medium | Transport mortality is notice-only; two shrink figures; welfare violation does not haircut standing. | 5 |
| F-04 | Medium | Standstill gate is real but duplicated and half-wired (`gateContext` omitted); no `enablingTool`/`retryAfterDays`. | 4 |
| F-05 | Medium-High | Committed cull scenario exercises the other outlet; no season band for the persona's `sellLivestock` path. | 8 |
| F-06 | Low | `cull_advice` unadvertised and requires a caller-supplied base price; caller commission/shrink not in schema. | 1, 6 |
| F-07 | **Info (works)** | Engine price curve, gates, transport payout, balanced cash posting, book-value removal and caller-price rejection all live on `sellLivestock`. | 3–7 |
| F-08 | Info | Fixed-seed probe unavailable: three attempts failed with EIO before any run started. | all |
| F-09 | Low | Validity prose is stale relative to the committed baseline artifact. | 8 |

---

## F-01 — Medium-High — observation quote is not the engine quote

- **Evidence:** `readQuoteCentsPerHead` in the culls slice is `max(1, round(standing × (100 − monthsLate)))` with `standing = buyerStandingPriceMultiplier(band)` (`src/farmbench/engine/observe-views.ts:549-565`, multiplier at `src/farmbench/engine/apiary-quality.ts:443-452`). It does not call `defaultCullPriceCentsPerHead` or `cullQuoteForHerd` (`src/farmbench/tools/livestock/registry-livestock.ts:1213-1237`), and its `enablingTool` is `'send_to_processing'`, not the direct cull sale. [[lat.md/tools#Observations]]
- **Effect:** an agent reading `get_observation` sees a price that can differ from settlement and is steered to a different channel with different gates.
- **Fix:** source the quote from `cullQuoteForHerd` and point `enablingTool` at `manage_livestock action='sell'` (or `cull_livestock` when chosen).

## F-02 — Medium-High — two divergent cull outlets

- **Evidence:** `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:1255-1583`) uses `cullQuoteForHerd`→`cullClassForHerd`→`cullPriceCurve` (`:1213-1237,1288-1320`), duplicated standstill/withdrawal checks (`:1346-1386`) and `recordSaleReputation` (`:1533`). `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:620-812`) uses `defaultCullPriceCentsPerHead` only (`:749`), the unified `livestockSaleGate` (`:659-684`), `removeHead` (`:723`) and no reputation call.
- **Effect:** the same herd can realise different cash, book-value treatment and standing depending on which public tool the agent picks; the persona's tool has no season evidence while the other one does. [[lat.md/marketing-channels]]
- **Fix:** make `cullQuoteForHerd` the single pricing function and route both outlets through one gate and settlement helper; add a parity test.

## F-03 — Medium — transport mortality and standing not fully settled

- **Evidence:** `transportWelfare` returns `mortalityHead` but `sellLivestock` subtracts only `head` (`registry-livestock.ts:1474,1514-1519`) and echoes `transportMortalityHead` at `:1569`. Caller `shrinkPct` drives `shrinkCents` (`:1478`) while `transportShrinkPct` is published but unused (`:1567`). `recordSaleReputation` at `:1533` uses revenue only, not the welfare violation. [[lat.md/livestock-systems#Welfare and husbandry]]
- **Effect:** a reported death stays in the herd, two shrink numbers disagree, and a poor-transport cull cannot degrade buyer terms beyond the compliance fine. [[lat.md/community-welfare#Counterparty reputation]]
- **Fix:** deduct `mortalityHead` with a death movement, reconcile shrink, and add a violation-keyed negative reputation adjustment.

## F-04 — Medium — standstill gate duplicated and half-wired

- **Evidence:** `sellLivestock` calls `arrivalStandstill` directly (`registry-livestock.ts:1346`, definition at `src/farmbench/engine/livestock-husbandry.ts:942`) and calls `saleGateForHerd` without `gateContext.movements/clockOrdinal` (`registry-livestock.ts:1389`; signature at `src/farmbench/engine/livestock-cohorts.ts:1287`). `HerdObservation` has no standstill view, and rejections carry no `enablingTool`/`retryAfterDays`. [[lat.md/compliance-trade#Food safety]]
- **Effect:** the gate does block (not advisory), but two owners can drift and the agent learns only through a failed mutation.
- **Fix:** pass full gate context, delete the duplicate, publish standstill/withdrawal in observation, and add actionable recovery fields.

## F-05 — Medium-High — season evidence covers the wrong outlet

- **Evidence:** `docs/reference/scripted-year-baseline.json:211-218` records `livestock_cull_auction` using `cull_livestock` (`src/farmbench/runner/scripted.ts:1127-1137`), not `manage_livestock action='sell'`. No calibration band covers cull price (`src/farmbench/validity/calibration.ts`). [[lat.md/validity-evidence#Baselines]]
- **Effect:** no published cash/NAV band for the persona's `sellLivestock` path, and the 116c value flow is provisional.
- **Fix:** add a `sell_livestock cull` mechanic scenario asserting `ΔNAV == cash − bookValueRemoved − fines`, publish bands, and add a cull-price calibration band.

## F-06 — Low — advice and parameters not discoverable

- **Evidence:** `cull_advice` is registered in `src/farmbench/tools/livestock/registry-livestock-followups.ts:1064` but absent from the `manage_livestock` description (`src/farmbench/tools/livestock/livestock.ts:13-18`); `cullAdviceFollowup` requires caller `basePriceCentsPerHead` (`:1002-1008`). `sellLivestock` accepts caller `commissionBps`/`shrinkPct` (`registry-livestock.ts:1321-1338`) that the fallback schema does not list. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent cannot ask for a state-derived quote, and hand-written callers can change net cash through undocumented parameters.
- **Fix:** advertise `cull_advice`, derive its base price from `cullQuoteForHerd`, and bound/engine-derive commission and shrink.

## F-07 — Info (works) — verified live mechanics

- **Evidence:** `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:136`) → `cullQuoteForHerd` → `cullPriceCurve` (`registry-livestock.ts:1213-1237`) and `saleGateForHerd` (`livestock-cohorts.ts:1287`) at `registry-livestock.ts:1389`, `transportWelfare` at `:1474`; balanced cash posting at `:1492-1511`; book-value removal at `:1514-1519` with `herdValueRemovedCents` echoed at `:1560`; caller prices ignored at `:1260-1272`; dispatcher route `manage_livestock` → `LIVESTOCK_ACTION_HANDLERS.sell` (`livestock.ts:8-21`, `registry-livestock.ts:1576-1582`). [[lat.md/livestock-systems#Welfare and husbandry]]
- **Effect:** the core suspicion — dead helpers, advisory gates, caller-set prices, no-op sale — is disproved; these are real state mutations and settlement.
- **Fix:** none; preserve these behaviours while fixing F-01–F-06.

## F-08 — Info — probe availability

- **Evidence:** three `./node_modules/.bin/bun run farmbench run --seed 1` attempts failed before running with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts"`; `/workspace/.tools/bun` was absent. No model provider was invoked and no result was fabricated.
- **Effect:** runtime evidence unavailable; findings rest on source-verified caller chains and the committed artifact.
- **Fix:** pin a reproducible seeded cull probe on a stable mount; keep caller chains as portable evidence. [[lat.md/validity-evidence#Automated evidence assembly]]

## F-09 — Low — stale validity prose

- **Evidence:** `lat.md/validity-evidence.md:11` describes an older baseline (seed 1 −478,835c; seeds 2–3 profitable), while `docs/reference/scripted-year-baseline.json:20,30,40` records −470,673 / +883,993 / +1,511,275c. [[lat.md/validity-evidence#Baselines]]
- **Effect:** an agent calibrating expectations from prose gets slightly wrong figures, and neither is a cull-specific band.
- **Fix:** reconcile the prose with the committed artifact and label the cull scenario explicitly as `cull_livestock`, not the persona's path.

## Resolved since v1

- **v1 F-01 (schema hides cull curve inputs)** is fixed: `manage_livestock` fallback schema now includes `cullClass`, `monthsLate`, `head` and `unit` (`src/farmbench/tools/input-schema-fallbacks.json`); the description-advertising half remains open as F-06.
- **v1 F-02 (NAV double count)** is fixed: `sellLivestock` removes `valueRemoved = min(herd.valueCents, unitValue × head)` at `src/farmbench/tools/livestock/registry-livestock.ts:1514-1519` and echoes `herdValueRemovedCents` at `:1560`; the auction path also reduces value at `src/farmbench/tools/livestock/registry-livestock-depth.ts:402-406`.
- **v1 F-04 (caller-asserted cull class)** is fixed: `cullClassForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1245`) is state-derived and callers can only discount (`registry-livestock.ts:1288-1310`).
- **v1 F-05 standing half** is fixed: `recordSaleReputation` is called at `src/farmbench/tools/livestock/registry-livestock.ts:1533`; the mortality/shrink half remains open as F-03.
- **v1 F-07 (no cull season evidence)** is partly fixed by the `livestock_cull_auction` mechanic at `docs/reference/scripted-year-baseline.json:211-218`, but it exercises `cull_livestock`, not the persona's tool (F-05).

## Recommended fix order

1. **F-02** — unify the two cull outlets on one state-derived pricing/gate/settlement helper so cash, NAV and standing have one owner.
2. **F-01** — make the observation cull quote engine-derived and name the correct enabling tool.
3. **F-05** — add a season scenario for the persona's `sellLivestock` path and publish its band.
4. **F-03, F-04** — settle transport mortality and unify the standstill gate with actionable rejections.
5. **F-06, F-09, F-07, F-08** — advertise advice, reconcile validity prose, preserve verified mechanics, and re-run the probe when the mount permits.
