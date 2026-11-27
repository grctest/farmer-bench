# Findings and fixes — bankruptcy terminal freeze

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical finding was found: the shared `bankruptcyReason` predicate, dispatcher guard, `endPhase` freeze, snapshot basis and scoring override are live and identical across all four bankruptcy reasons.

---

## F1 — High: `get_lender_status` reports the holding NAV after bankruptcy while every other surface reports forced

**File/symbol:** `src/farmbench/tools/registry/finance.ts#financeToolEntries:969-980` — `get_lender_status` computes `navCents = Math.max(0, computeNav(state).total)`. `computeNav` is the raw holding fold (`src/farmbench/engine/scoring.ts#computeNav:322-327`, `RAW_HAIRCUTS:363-378`); the lines never call `bankruptcyReason`, `isBankrupt`, `navSnapshot` or `terminalNavCents`.

**Live-caller chain:** `financeToolEntries` → `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `src/farmbench/runner/dispatcher.ts#availableToolsForSession:482-487` → `#invokeToolCore` (guard at 1085-1094). Because the tool name starts with `get_`, `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked:27-28` explicitly keeps it callable after termination; the probe returned `code: 'OK'`.

**`--seed 1` probe:** with `defaultedLoanId='PROBE-DEFAULT'`, `snapshot.navBasis: 'forced'` and `snapshot.navCents: 16268100`, `buildObservation(...).finance.navCents: 16268100`, dispatcher envelope `navCents: 16268100`, `scoreFarmRun(opening, terminal, 'completed').terminal: 16268100`, but `get_lender_status.navCents: 21166000`. For the `persistent_negative_cash` fixture the split was `5568100` forced vs `10466000` holding (a 4,897,900¢ gap). The 127-tool sweep found no other divergent read (`mutatingGetters: []`, probe2.json:101-104).

**Impact:** the only post-termination read that stays callable contradicts `lat.md/scoring.md#NAV and outcomes:5` ("snapshots, drivers, and leaderboards cannot silently disagree") and can make a bankrupt farm look solvent to the agent.

**Fix:** at `finance.ts:980`, import `isBankrupt` from `../../engine/scoring.ts` and `terminalNavCents` from `../../engine/state/nav.ts`, then set `navCents = Math.max(0, terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed'))`. Keep the zero clamp only for downstream borrowing-base math, and add a regression test asserting `get_lender_status.navCents === snapshot({...run}).navCents` for all four `bankruptcyReason` branches.

---

## F2 — Medium: no terminal/bankrupt status or NAV basis is observable before a rejected call

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` and its `finance.navCents` projection at `:1241-1245`; `src/farmbench/runner/dispatcher.ts#envelope:588-617` (carries `navCents` but no `navBasis`); `src/farmbench/providers/prompt.ts#buildDayPrompt` (no bankruptcy text). `get_lender_status` publishes only `defaultedLoanId` (`finance.ts:1092`), i.e. 1 of 4 reasons.

**Live-caller chain:** `buildObservation` ← `src/farmbench/tools/registry/observe.ts#get_observation:260` ← `invokeToolCore` (allowed post-termination), and ← `src/farmbench/providers/prompt.ts:217` (`cachedObservation`) → every model day prompt. `envelope` wraps every dispatcher result including `BANKRUPT` rejections.

**`--seed 1` probe:** `buildObservation` has 31 keys, none of `outcome`/`terminal`/`navBasis`/`bankrupt`/`bankruptcyReason`; serialized observation contains neither "bankrupt" nor "forced" (`probe2.json:125-131`). `probe4.json:36` shows the 6,881-character day prompt has `mentionsBankrupt: false`.

**Impact:** an agent cannot know the farm is frozen until it spends a round on `order_input`/`sell_spot` and reads `data.reason`; the `lat.md/finance.md#Obligations, tax, and bankruptcy:35` guarantee that bankruptcy is surfaced holds only via rejection, not observation.

**Fix:** add a `terminal` view to `buildObservation` with `{ outcome, reason: bankruptcyReason(state), navBasis, callBlocked }`; add `navBasis: snap.navBasis` to `ToolEnvelope`; render the same fields in `buildDayPrompt`. Add a read-only `get_terminal_status` tool in `observabilityToolEntries`.

---

## F3 — Medium: the documented `reflect`/`get_*` post-termination exceptions are callable but never advertised, and `reflect` cannot actually close out

**File/symbol:** `src/farmbench/runner/dispatcher.ts#availableTools:1453-1456` returns `[]` when `isBankrupt`; `src/farmbench/providers/prompt.ts:167`, `:285`, `:470-475` and `dispatcher.ts#envelope:616` consume that empty list. `src/farmbench/tools/registry/clock.ts:128` declares `reflect` with phase `R`, while `src/farmbench/engine/facade.ts#endPhase:274-277` freezes the clock on bankruptcy and `invoke-guards.ts:16-17` claims "reflect stays callable so a run can close out."

**Live-caller chain:** `isBankrupt` (scoring) → `availableTools` → `{buildDayPrompt/providerToolsForSession/ToolEnvelope}`; `isTerminatedCallBlocked` (invoke-guards) → `invokeToolCore:1086`, which does allow `reflect`/`get_*` through to phase gating.

**`--seed 1` probe:** with an evening-phase bankrupt session, `get_observation`/`get_lender_status` returned `OK`, `reflect` returned `PHASE_NOT_ALLOWED`, `availableTools: []`, `providerToolsForSession` returned 0 tools (`probe4.json:5-33`). The 127 `get_*` tools are safe (`mutatingGetters: []`), so the gap is advertisement and reachability, not settlement.

**Impact:** the contract in `lat.md/runner-internals.md#Guards, limits, and validation:23` is only half true in practice — a provider cannot offer the reads the guard preserves, and the reflection exit path is dead on a bankrupt run.

**Fix:** in `availableTools`, return `TOOL_REGISTRY` entries where `readOnly === true || name.startsWith('get_') || name === 'reflect'` on a bankrupt session instead of `[]`. Either open a single reflection window before the bankruptcy freeze (so `reflect` works) or correct `invoke-guards.ts:16-17` and the lat doc to say only `get_*` reads survive. Add a test asserting the advertised list equals the guard's exception set for each of the four reasons.

---

## F4 — Low: `buildObservation` trusts a caller-supplied `navCents` with no basis enforcement

**File/symbol:** `src/farmbench/engine/observe.ts#ObservationOptions.navCents:620` and `#buildObservation:1245` (`options.navCents ?? terminalNavCents(...)`). `src/farmbench/providers/prompt.ts:221` and `src/farmbench/tools/registry/observe.ts:260` are the two live callers; the prompt passes `navSnapshot(...).navCents` (basis-correct), the tool passes no override.

**`--seed 1` probe:** `buildObservation(bankrupt.state, {navCents: 123456789}).finance.navCents === 123456789` while the same state's snapshot is `16268100/forced` (probe3.json, all four reasons). No production caller currently supplies an untrusted value, so this is a latent seam rather than an observed wrong number.

**Impact:** a public API caller can present a holding-basis (or invented) NAV as the terminal observation, violating the dual-basis contract in `lat.md/scoring.md#NAV and outcomes:5`.

**Fix:** ignore `options.navCents` when `isBankrupt(state)`, or change the option to a `{cents, basis}` pair and assert it matches `navSnapshot`/`terminalNavCents` before projecting it.

---

## F5 — Low: tool envelopes expose `navCents` without `navBasis`

**File/symbol:** `src/farmbench/runner/dispatcher.ts#envelope:588-617` copies `snap.stateHash` and `snap.navCents` but drops `snap.navBasis` (available from `snapshotCached:559-580`). Every post-termination `BANKRUPT` rejection carries the forced `navCents` with no label.

**Live-caller chain:** `snapshot`/`navSnapshot` (`facade.ts:299-320`) → `snapshotCached` → `envelope` → every `ToolEnvelope` consumed by `invocationBatch`, provider sessions and CLI play.

**`--seed 1` probe:** all eleven probe2 calls reported `navCents: 16268100` with no basis field; only a separate `snapshot(run)` call revealed `navBasis: 'forced'`.

**Fix:** add `navBasis: snap.navBasis` to the envelope (and to `ToolEnvelope` in `tools/registry-types.ts` / public barrel if the type is pinned there), then regenerate `api-manifest.json`.

---

## F6 — Low: the docs' terminal-settlement helpers have no live production caller

**File/symbol:** `src/farmbench/engine/scoring.ts#terminalSettlementPayout:759-815` and `#terminalLiquidationBeatsHolding:824-840`. Grep over `src/` finds no call sites outside their definitions; `public/engine-core.ts:138-143` / `public/engine.ts` and `api-manifest.json` do not export them. Their only callers are tests: `tests/unit/engine/terminal-nav-hardening.test.ts:57-109`, `tests/unit/engine/agent-readiness-wave-f.test.ts:259`, `tests/unit/validity/engine-executed-exploits.test.ts:40`, `tests/unit/validity/scoring-validity.test.ts:132`.

**Impact:** `lat.md/scoring.md#NAV and outcomes:11` says `terminalSettlementPayout` "settles the final basis" and `lat.md/design-decisions.md#Gameability resistance:47` says `terminalLiquidationBeatsHolding` "proves terminal liquidation cannot beat holding". Both are advisory test-only helpers; the freeze works through `scoreFarmRun`/`navSnapshot`, so the benchmark's published end-of-run settlement claim rests on no runtime path.

**Fix:** call `terminalSettlementPayout` from the run-close/season-settlement path (`src/farmbench/persistence/run-manager.ts#finishManagedRun` or `src/farmbench/season/attempt.ts#executeAttempt`) and persist its `payoutCents`/`insolvency`; wire `terminalLiquidationBeatsHolding` into the exploit gate or relabel both as advisory in the two lat.md sections.

---

## F7 — Low: `get_credit_status` still answers caller-trusted what-if questions after termination

**File/symbol:** `src/farmbench/tools/registry/finance.ts#get_credit_status:940-963` — `creditDecision(rating, amount, product, …)` is built entirely from `asRecord(args)` (`rating`, `amountCents`, `product`, `commercialDenialOnRecord`, `cashFlowProjectionFiled`, `farmPlanFiled`, `downPaymentPct`, `newStorage`, `promotionalRateOffered`); the handler never reads `bankruptcyReason(state)`.

**Live-caller chain:** `financeToolEntries` → `TOOL_REGISTRY` → `invokeToolCore`; the `get_` prefix makes `isTerminatedCallBlocked` return false (`invoke-guards.ts:27-28`).

**`--seed 1` probe:** probe2's bankrupt session returned `get_credit_status: {ok:true, code:'OK', stateUnchanged:true}` with `{}` arguments. The tool is therefore an advisory-only surface during the freeze: it cannot move cash, but it can imply a credit path still exists.

**Fix:** include `terminal: { bankrupted: isBankrupt(state), reason: bankruptcyReason(state) }` in the response and force `approved: false` when bankrupt, or suppress the tool from `availableTools` on a bankrupt session together with the F3 advertisement fix.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `get_lender_status` computes holding NAV (21,166,000¢) after bankruptcy while snapshot/score/observation report forced (16,268,100¢) |
| F2 | Medium | No terminal status/basis in observation, envelope or prompt; agent learns bankruptcy only via a rejected call |
| F3 | Medium | `availableTools()` returns `[]` on bankruptcy, so the `get_*` exceptions are invisible and `reflect` is unreachable |
| F4 | Low | `buildObservation` accepts an unchecked caller-supplied `navCents` override |
| F5 | Low | Tool envelope omits `navBasis` despite the snapshot carrying it |
| F6 | Low | `terminalSettlementPayout` and `terminalLiquidationBeatsHolding` are test-only; lat.md claims them as production guarantees |
| F7 | Low | `get_credit_status` answers caller-trusted credit what-ifs after termination |
