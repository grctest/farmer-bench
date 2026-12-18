# Verification

**Evidence basis.** seed: none executed (source-only); rulesetId: `realism_v1`; opening scenario:
`standard` (`CANONICAL_OPENING_ID`); horizon: 365 days / 1,460 ticks. No seed was consumed and no
run state was created.

## Constraints honoured

- No `bun test`, no full check chain, no model provider, no dispatcher probe (the operator did not
  authorize a fixed-seed public-dispatcher probe).
- No source, test, catalog, configuration or `lat.md/` file was modified. `plans/` and `deferred/`
  were not read.
- All deliverables are new files under
  `prompt_results/agent-readiness-v6/contract-derivatives-marketer-farmer/`.

## What was done

1. **Design-doc pass.** Read the non-test Markdown under `lat.md/` (focus: marketing-channels,
   enterprise-economics, events-markets, finance, community-welfare, scoring, invariants,
   tool-catalog, tool-plumbing, tool-domains, lat, provenance-integrity, plus architecture,
   simulation, tools, state-model, error-model, scheduler, information-programs, compliance-trade,
   land-water, machinery-labor and others) and root `README.md`/`CHANGELOG.md`. Coverage note: every
   non-test file under `lat.md/` was read except the final ~725 lines of `web-client.md` (the UI
   component inventory), which was out of scope for this persona; the truncated tails of `crops.md`
   and `livestock-systems.md` were read separately. These are **committed-artifact / documentation
   claims**, used to know where to look, never as proof of current status.
2. **Source-first tracing.** For each stage I opened the current source and followed
   registry entry → `fallbackArgKeysFor` / `withRequiredArgs` → `validateToolArgs` /
   `normalizeToolArgKeys` → `invokeTool` guard chain → handler → engine helper → Night caller →
   persisted state / invariant → observation / ledger / NAV. Exact symbols and lines are cited in
   the stage docs and `findings-and-fixes.md`.
3. **Schema projection (no dispatch).** I evaluated `exportToolSchemas()` from
   `src/farmbench/tools/registry.ts` in-process to list the exported provider schema keys for the
   sixteen persona tools. This executed no farm, no dispatcher call and no test; it is the same
   projection the provider prompt receives. Claims resting on it are labelled source-verified with
   the method noted here.
4. **Arithmetic checks by hand.** Where a claim is an impossibility (margin falling while a put's
   liability rises; delivered + shortfall ≠ quantity under shrink), the arithmetic is recorded in
   the finding itself and labelled source-derived. Per the prompt, source-derived arithmetic can
   prove an impossibility but cannot prove a dispatcher path succeeds.

## Evidence classes actually used

| Class | Used? | Where |
| --- | --- | --- |
| source-verified | Yes | every stage doc and finding |
| committed-artifact | Only for documentation claims and the reference-year profitability prose in `docs/reference/scripted-year-baseline.json` via `lat.md`; no test was run | stage 7 |
| runtime-probed | No | - |
| historical | Only the V35-01/V35-02 leads named in the task prompt | CDM-13 (V35-02 re-derived) |

## Remediation spot-check named by the task

| Symbol | What current source does | Verdict |
| --- | --- | --- |
| `src/farmbench/engine/market-system.ts#depositFuturesMargin` (line 1248) | validates the position and amount against state-owned cash, posts `margin` debit / `cash` credit once, adds the deposit to `marginCents`, and clears the call only when post-deposit equity reaches the standing-aware floor | Sound; a token deposit cannot restart the liquidation clock |
| `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL` (line 1244) | `'deposit_futures_margin'`, emitted on the `MARGIN_CALL` notice (line 1394); the tool is registered in `marketsToolEntries` (line 1384) | Resolves to a real registered tool |
| `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS` (line 1243) | 3; deadline is `clock.day + 3`, liquidation on the next visit at/after it | Consistent between notice and enforcement |

The V35-01 area (a repeated-settlement money mint on margin deposits) reads as closed in current
source: margin deposits and option margin calls both increase the stored position margin, so the
same shortfall is not charged twice. No test was run to confirm it.

## Per-finding verification method

| Finding | Method | Confidence |
| --- | --- | --- |
| CDM-01 | Read writer `settleDueForwardContracts` and invariant `assertMarket`; reconciled the arithmetic for shrink and excusal | High (source-derived impossibility) |
| CDM-02 | Read schema pipeline; projected `exportToolSchemas()`; compared with handler reads | High |
| CDM-03 | Read both handlers, `excusedContractTerms`, status whitelist, dispatcher invariant call | High |
| CDM-04 | Read the marker writer and its two readers; traced deferred-pay branch | High |
| CDM-05 | Read margin formula and its three consumers; worked the put example | High |
| CDM-06 | Read spec validation, storage and excusal branch | High |
| CDM-07 | Read appeal handler; confirmed `granted = true` and unscoped evidence predicate | High |
| CDM-08 | Read recovery constant, collection booking condition and only producer of `collection` items | High |
| CDM-09 | Read NAV sums and nightly mark report; confirmed no derivative bucket | High |
| CDM-10 | Read dual write and both invariants/readers | High |
| CDM-11 | Read calibration call and handler call sites; compared with live weather path | High |
| CDM-12 | Read filing handler, eligibility, record persistence and claim path | High |
| CDM-13 | Read option open/settle handlers and engine; absence confirmed by grep | High (absence) |
| CDM-14 | Read `REQUIRED_TOOL_ARGS`, raw keys and handler read | High |
| CDM-15 | Grepped every fee helper's callers; only advice/observation read them | High |
| CDM-16 | Read id generators, removal sites and fee once keys; confirmed no position invariant | High |
| CDM-17 | Read settlement and cash-flow helpers; traced the zero-cash boundary | High (narrow edge) |
| CDM-18 | Read schema narrowing, handler bodies and ignored-arg policy | High |

## Not established

- **Runtime behaviour of every path.** No dispatcher call was made. Per the prompt, source can
  establish a defect or an impossibility but cannot claim runtime success.
- **Persona profitability.** No 365-day attempt was run. The committed reference year is a
  different persona and publishes all three seeds unprofitable; seed 1 profitability or generic
  reference profitability would not prove this persona anyway.
- **A second contract/option cycle and terminal reconciliation.** These need an authorized run
  (probe design is in `stage-7-profit.md`).
- **Whether some findings are deliberate product decisions** (naked options, caller-set contract
  moisture, fee bands not charged). The findings state the source truth and propose a fix or an
  explicit documentation decision.

## How to re-verify without repeating the whole audit

1. Start at `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and re-project
   `exportToolSchemas()` for the persona tools; diff property names against
   `handlerArgSurfaceFor(name, { strict: true })`.
2. Re-run the invariant arithmetic in `CDM-01` by reading `settleDueForwardContracts` lines
   1305-1329 against `assertMarket` lines 1810-1851.
3. Re-check the status whitelist in `assertMarket` against `EXCUSED_CONTRACT_STATUSES`.
4. Grep `buyer_default:` writers and `kind: 'collection'` producers.
5. If a dispatcher probe is later authorized: use a fixed seed, the `standard` opening and
   `realism_v1`, and compare NaV/cash/invariants against the paired control described in
   `stage-7-profit.md`.
