# Findings and fixes — at-most-once ecosystem settlement

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: Night auto-settlement is dead in the default `standard` ruleset

**File/symbol:** `src/farmbench/engine/systems.ts#catalogSystemOptions:70-95` — the function returns `ecosystemPrograms` only inside `if (rulesetId === 'realism_v1')` (lines 78–93); the standard branch (lines 73–77) returns only `climateCatalog`. Three programs exist in the catalog (probe `catalogProgramCount: 3`).

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts#createSession:386-406` calls `catalogSystemOptions(run.catalog, run.state.runConfig?.rulesetId ?? 'standard')` → `createStandardSystems(systemOptions)` → `src/farmbench/engine/finance-system.ts#createFinanceSystem:83-124` (ecosystemPrograms forwarded at lines 94–97) → `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight:25-33` (forwards `ctx.ecosystemPrograms`) → `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:230-302`. At line 230 `programs = options.ecosystemPrograms ?? []` is empty, so the lookup at line 241 always misses and every verified expired record takes the generic expiry branch (lines 285–299) with no posting, no note, no `ECOSYSTEM_CREDITS_SETTLED` notice.

**`--seed 1` probe:** `probe-07-wiring.ts` → `standardKeys: ['climateCatalog']`, `standardHasEcosystemPrograms: false`; `probe-04-dual.ts standard no 4500` → verified `ECO-0-1-1` ends `status: 'expired'`, `note` absent, `settlementPostingCount: 0`, `other_income 0`, only `ECOSYSTEM_RECORD_EXPIRED`. Contrast `probe-05-lifecycle-guard.ts` with programs supplied → one `Auto-settle ecosystem credits ECO-0-1-1` posting of `324000` and notice `ECOSYSTEM_CREDITS_SETTLED`.

**Impact:** `lat.md/finance-night.md#Lifecycle and household` promises a Night pass that settles a verified record once; in every default run (`farmbench run --seed 1`, all persona probes) that pass cannot pay. At-most-once holds only because one path is absent, not because the guard arbitrates two live paths.

**Fix:** Return `ecosystemPrograms: catalog.ecosystemMarkets?.programs` from the standard branch of `catalogSystemOptions` (or load them unconditionally in `createFinanceSystem`); add a regression probe asserting a standard-ruleset verified record auto-posts `Auto-settle ecosystem credits` exactly once at contract end. If realism-only is intentional, update `lat.md/marketing-channels.md#Ecosystem markets` and gate the explicit tool accordingly.

---

## F2 — High: a settled record still reports its full NAV to the agent

**File/symbol:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents:313-321` returns `paymentCents - registryFeeCents` for any `record.status === 'verified'` and never checks `record.note === 'credits settled'`.

**Live-caller chain:** `src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool (get_ecosystem_markets):182-203` calls it at line 191 and aggregates `totalNavCents` at lines 199–202. The explicit settlement tool at the same file (`#settleEcosystemTool:1474-1494`) writes `note: 'credits settled'` but leaves `status: 'verified'`, so the read tool continues to treat the record as an unrealized asset.

**`--seed 1` probe:** `probe-03-explicit.ts` / `probe-06-year-and-comparator.ts` — after one `324000`-cent payment, `get_ecosystem_markets` returned `note: 'credits settled'`, `navCents: 321500`, `totalNavCents: 321500`, while `other_income` credits were `324000` and the ledger held one settlement posting.

**Impact:** cash moved once but the agent still sees the credit as a future asset worth $3,215; a decision-relevant metric cannot change correctly on the settlement it is supposed to reflect.

**Fix:** In `ecosystemNavCents`, return 0 when `record.note === 'credits settled'` (mirroring both settlement guards), or have the explicit tool set `status: 'expired'` as the Night path does; add a test asserting `navCents === 0` after settlement. Note this is the read-tool/agent view, not scoring NAV (`ecosystemNavCents` has no live scoring caller).

---

## F3 — High: the explicit tool pays the whole multi-year contract on first verification; the per-year helper is unwired

**File/symbol:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits:151-180` sets `years = Math.max(1, program.contract_years)` at line 165 and issues `ecosystemCreditUnits(program, acres, years, uncertainty)`; `#verifyEcosystemCreditsForYear:186-210` is the per-year, once-per-eligibility variant with a `lastVerificationYearIndex` guard.

**Live-caller chain:** `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool:1336-1413` calls `verifyEcosystemCredits` at line 1364 (not `verifyEcosystemCreditsForYear`); the settled amount is then computed by `#settleEcosystemTool:1450-1453` from the full `creditsIssued`. A repository-wide search finds no `verifyEcosystemCreditsForYear` call in `src/` or `scripts/`.

**`--seed 1` probe:** `probe-03-explicit.ts` — `eco-water-quality` has `contract_years: 3`; a single verification on day 1 of year 0 issued `creditsIssued: 360` (10 ac × 12 credits/ac-yr × 3 yr) and the explicit tool paid `324000` cents immediately; `probe-06-year-and-comparator.ts` shows the same result at day 1 with no later yearly payments.

**Impact:** `lat.md/marketing-channels.md#Ecosystem markets` describes credits with a one-time, per-eligibility nature; the shipped loop collapses every eligibility-year into one early payment, and the helper that would enforce the cadence is dead code.

**Fix:** Wire `verifyEcosystemCreditsForYear` into `verifyEcosystemTool` and track `creditsSettledThroughYearIndex` so each eligibility-year pays at most once, or delete the unused helper and amend the doc to state the whole-contract-up-front behavior explicitly.

---

## F4 — Medium: a double-credit attempt is silent outside the failed envelope, and the ledger cannot be scanned for it

**File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool:1436-1438` (`ALREADY_SETTLED`) and `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:236-240` (note guard); the two posting memos are `Ecosystem credits <id>` (advanced-systems.ts:1460) and `Auto-settle ecosystem credits <id>` (financial-lifecycle.ts:253) — neither contains `credits settled`.

**Live-caller chain:** dispatcher `invokeTool` → `settleEcosystemTool` (explicit) and `createFinanceSystem → financialLifecyclesNight → advanceFinancialLifecycles` (Night); neither branch appends a notice, and `src/farmbench/engine/observe.ts#buildObservation:667` has no idempotency field or ecosystem entry (zero literal `ecosystem` occurrences).

**`--seed 1` probe:** `probe-03-explicit.ts` — second `settle_ecosystem_credits` returned `ok:false, code:'ALREADY_SETTLED'` with no notice in `session.run.state.notices`; `probe-01-orientation.ts` — `get_observation` had no ecosystem/idempotency key; `probe-06-year-and-comparator.ts` — `settlementPostings: ['Ecosystem credits ECO-0-1-1']` only.

**Impact:** an agent that loses the tool envelope, or that tries to reconcile by scanning postings for a duplicate `credits settled` marker, sees nothing; the audit question "duplicate posting, idempotency notice, or silent?" resolves to silent.

**Fix:** Append a uniquely id-ed `ECOSYSTEM_CREDITS_ALREADY_SETTLED` notice on the rejection branch; expose an idempotency field in `buildObservation`; route both paths through one helper that writes a shared memo `Ecosystem credits settled <recordId>` with structured posting metadata.

---

## F5 — Medium: orientation gives the agent no ecosystem signal and no dispatcher tool discovery

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` (no ecosystem opportunity/deadline) and `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (no ecosystem entry); `src/farmbench/tools/registry.ts#TOOL_REGISTRY` does register the four ecosystem tools, but no public `list_tools` handler is wired.

**Live-caller chain:** dispatcher `get_observation` → `buildObservation`; provider prompt assembly `src/farmbench/providers/prompt.ts#buildDayPrompt` sizes that observation for the model. The read tool `get_ecosystem_markets` is reachable only if the agent already knows its name.

**`--seed 1` probe:** `probe-01-orientation.ts` — `listToolsOk: false`, `hasEcosystemMarkets: false`; `probe-02-discover.ts` — the four tool definitions exist in `TOOL_REGISTRY` but the raw `get_observation` JSON had no ecosystem hit (only an unrelated `owner_equity` `credit` string).

**Impact:** an agent playing a normal season has no prompt-level reason to enroll, verify or settle, so the whole at-most-once loop is unreachable in practice even though the tools work.

**Fix:** Add an ecosystem opportunity to `visibleProfitOpportunities`/`buildObservation` naming the three tools and the contract-end day; implement a read-only `list_tools` dispatcher tool or include the ecosystem tools in the prompt cheat-sheet; document in `lat.md/marketing-channels.md#Ecosystem markets` that the opening state has no records.

---

## F6 — Medium: completion is a free-form string and zero-value records skip the marker

**File/symbol:** `EcosystemMarketRecordState.note` written as `'credits settled'` at `src/farmbench/tools/registry/advanced-systems.ts:1474` and `src/farmbench/engine/financial-lifecycle.ts:280`; guarded by string comparison at `advanced-systems.ts:1436` and `financial-lifecycle.ts:237`. Both writes are gated on `paymentCents > 0` (`advanced-systems.ts:1454-1456`, `financial-lifecycle.ts:249-282`).

**Live-caller chain:** `src/farmbench/engine/state/invariants-extra.ts` validates ecosystem seams by bounds/enums but has no settlement-completion field; `verify_ecosystem_credits` spreads the record at `advanced-systems.ts:1364-1407`, preserving `note` accidentally rather than by invariant.

**`--seed 1` probe:** `probe-04-dual.ts standard no 4500` — record expired with **no** `note` because the standard path never paid; `probe-04-dual.ts standard yes 4500` — note preserved through expiry. The focused probe's no-programs case likewise expired with no note.

**Impact:** the at-most-once guarantee rests on an unvalidated string that no invariant protects, and a verified zero-credit record has no completion marker at all.

**Fix:** Add typed `creditsSettledYearIndex`/`settlementState` to `EcosystemMarketRecordState`, validate it in `invariants-extra.ts`, have both paths check/set it, and write it unconditionally on expiry; keep `note` only as a display string.

---

## F7 — Low: related comparators are advisory or unreachable at the reference seed

**File/symbol:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts:482-539` has a correct per-year guard (`lastSettledYearIndex`, lines 487–489, 497, 533) reached via `src/farmbench/tools/registry/diversification.ts:101-123`; `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents:118-141` has live callers at `src/farmbench/tools/registry/insurance.ts:542` (advisory quote, no state change) and `:759` (settling claim, posts ledger and increments claim count at 783–819).

**Live-caller chain:** `settle_energy_contracts` tool → `settleEnergyContracts` (guard sound); `get_non_crop_insurance` → `claimPayoutCents` (quote only) and `claim_non_crop_loss` → `claimPayoutCents` → ledger posting.

**`--seed 1` probe:** `probe-06-year-and-comparator.ts` — `convert_field_to_energy {fieldId:'F-001', technology:'solar'}` → `INSUFFICIENT_FUNDS` (900,000 c/ac × 40 ac > 10,000,000 c opening cash); both `settle_energy_contracts` calls → `NO_ENERGY_SITES`, `otherIncome: 0`.

**Impact:** the at-most-once energy comparator cannot be exercised at the benchmark's reference seed, and the non-crop payout quote changes no cash or decision; neither is the lens seam, but both were requested as comparators.

**Fix:** Provide a smaller/dearer-capital test path (or difficulty tier) so `settle_energy_contracts` is reachable at seed 1 and assert `ALREADY_SETTLED` on the second call; mark `get_non_crop_insurance` output `advisory: true` in its `data` and description.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `catalogSystemOptions` withholds `ecosystemPrograms` from standard runs; Night auto-settlement never pays |
| F2 | High | Paid record still reports `navCents 321500` because `ecosystemNavCents` ignores the completion note |
| F3 | High | First verification pays all 3 contract years; `verifyEcosystemCreditsForYear` has no live caller |
| F4 | Medium | `ALREADY_SETTLED` is silent outside the envelope; memo strings cannot reveal duplicate `credits settled` |
| F5 | Medium | No ecosystem signal in observation and no callable `list_tools`; loop unreachable in normal play |
| F6 | Medium | Completion is an unvalidated string, and zero-credit records never get the marker |
| F7 | Low | Energy comparator unreachable at seed 1; non-crop payout quote is advisory-only |

## Blockers to full end-to-end evidence

- A realism-v1 dispatcher advance to contract end (`probe-04-dual.ts realism_v1 no 4500`) exceeded a 300 s shell timeout on grid ticks, so the wired Night path is evidenced by the focused `advanceFinancialLifecycles` probe rather than a full realism season.
- No 1-year ecosystem program exists (shortest contract is 3 years), so the Night path cannot fire inside the scored 365-day horizon even after F1 is fixed.
