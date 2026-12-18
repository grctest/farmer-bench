# Traceability and chain audit - agent-readiness audit

Lens: lot lineage and custody records should reduce sale risk and rejection.
Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface with no live model provider. Every documented mechanic is treated
as suspect until a live caller and a real cash, receivable, NAV or buyer-standing
effect are traced.

**Verdict: NOT READY.** Record and report tools exist and persist real state,
but custody records do not transmit value: the chain-completeness predicate is
unreachable in legitimate play ([findings T-01](findings-and-fixes.md#t-01)),
honey lots are minted without lineage so every harvested honey sale refuses
([T-02](findings-and-fixes.md#t-02)),
and the named remedy for the traceability refusal cannot clear it
([T-03](findings-and-fixes.md#t-03)).
The clean-audit credit and the traceability NAV bucket are unreachable for the
same reason ([T-04](findings-and-fixes.md#t-04)).
What does work is cheaper and narrower: lot-level lineage scopes withdrawal
probes and adds a 20% foreign-matter risk band to untraceable lots, and a paid
residue screen can post a fine and move buyer standing.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Lineage is shown per lot; chain status is shown as record counts, not duty gaps. |
| 2 | Record creation | [02-record-creation.md](02-record-creation.md) | `record_chain_audit` persists rows, but engine callers persist `missing` and the response echoes the requested status. |
| 3 | Completeness | [03-completeness.md](03-completeness.md) | `traceable` needs 31/31 duties complete; only 5 are ever evidenceable, and waivers do not count. |
| 4 | Audit report | [04-audit-report.md](04-audit-report.md) | `chainAuditReport` is a real projection with five readers; the only sale reader is an unreachable honey gate. |
| 5 | Residue coupling | [05-residue-coupling.md](05-residue-coupling.md) | Lineage changes only the foreign-matter branch; seed 1: 0/100 traced failures vs 19/100 untraced. |
| 6 | Rejection and risk | [06-rejection-and-risk.md](06-rejection-and-risk.md) | Untraced animal-product lots are refused outright; grain sees no difference; honey is always refused. |
| 7 | Remediation | [07-remediation.md](07-remediation.md) | A paid residue screen is a real cure; custody gaps and chain duties have no cure at all. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | No chain-audit value reaches cash or NAV in a year; only residue screens settle. |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked findings and
exact fixes.

## Method and evidence labels

**source-verified** = read in this checkout (file/symbol with its live-caller
chain). **fixed-seed probe** = executed here against the real helper or the real
registered tool handler at seed `1`, with the snippet and output recorded in the
citing document. **committed-artifact** = a committed artifact or lat.md
statement. **historical** = CHANGELOG/lat.md description of a past change.

Constraints honoured: no source file was modified, the test suite was not run,
and no full 365-day season was replayed. The operator forbids compute-heavy
runs, so the 365-day loop is traced statically through the tick call graph and
substituted with fixed-seed probes of the exact helpers and tool handlers the
loop calls (each probe below is a single pure call, not a simulation). The
seeded probes use the default fixed seed `'1'` from
`src/farmbench/settings.ts#resolveSeed` and
`src/farmbench/settings.ts#loadSettings`; the pure probes address no RNG.

## Probe register

| Probe | Snippet location | Seed | Output used |
|---|---|---|---|
| A. residue outcome | [05-residue-coupling.md](05-residue-coupling.md#probe-a) | `'1'` | 100 lots: traced 0 fail, untraced 19 fail, withdrawal 67 fail; `L-probe-1` traced and untraced both pass |
| B. lot lineage | [03-completeness.md](03-completeness.md#probe-b) | n/a (pure) | honey-like lot `false`; `+origin.herdId`, `+harvestReport`, `+processedFromLotId` all `true` |
| C. duty evidence reach | [02-record-creation.md](02-record-creation.md#probe-c) | n/a (pure) | 5 of 31 duties evidenceable |
| D. chain report | [03-completeness.md](03-completeness.md#probe-d) | n/a (pure) | record-all-complete -> 0 complete / 31 missing / `traceable:false`; waive-all -> 31 waived / `traceable:false` |
| E. record retention | [02-record-creation.md](02-record-creation.md#probe-e) | n/a (pure) | complete count 1 -> 0 after 70 later rows; year-0 record read as complete in year 1 |
| F. real tool handlers | [02-record-creation.md](02-record-creation.md#probe-f) | n/a (pure) | `record_chain_audit` returns `status:"complete"` with `record.status:"missing"`; `get_chain_audit` 0/31 complete, `traceable:false` |
| G. provider schema keys | [01-orientation.md](01-orientation.md#provider-schema-check) | n/a | `chainId`, `dutyId`, `status`, `evidenceTool`, `note` are all expressible on `record_chain_audit` |

## Prompt cross-checks

- **Caller-supplied prices are rejected; the engine quote settles.** PASS.
  `src/farmbench/engine/markets.ts#sellSpotLot` lines 1032-1039 use the caller
  price only when `priceIsStateDerived`, and a `sample` grade always settles at
  the authoritative quote; lines 1018-1021 refuse a quote carrying a refusal.
  `src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 517-530
  reject `PRODUCT_PRICE_ARGS` outright, and `settle_elevator`'s lot path
  (`src/farmbench/tools/registry/logistics.ts` lines 1412-1431) takes no price
  argument and settles from lot state; its no-lot branch is `PREVIEW_ONLY` with
  no cash, ledger or inventory mutation.
- **Sale opportunities, grade outcomes and buyer terms are surfaced with
  enabling tools before the sale.** PARTIAL.
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` publishes
  per-lot `traceable`, `provenanceLotId`, grade, discount, buyer multiplier,
  sample suspicion and `enablingTool:'sell_spot'` (lines 1326-1364), buyer
  standing rows with their own enabling tool (lines 1747+), `honeySaleBlocked`
  and a chain block pointing at `get_chain_audit` (lines 1677-1744). Gaps: a
  `traceable:false` lot has no lineage remedy, and the chain block counts
  records rather than duties (T-06).
- **Provider schema for the chain tools.** PASS. `record_chain_audit` can
  express `chainId`, `dutyId`, `status`, `evidenceTool` and `note` (Probe G,
  01-orientation).

## What the year looks like for this agent

An agent that plays the documented traceability loop spends real money and
rounds on `record_chain_audit`, `file_log_entry`, residue lab fees and
verification orders. At the end of the year the ledger shows the fees but no
traceability credit: the chain report stays `traceable:false`, the clean-audit
credit is never posted, and the only settlement the loop can reach is a
residue screen, which does not read chain records at all. The one outlet where
a chain audit could matter - honey to a neighbour or the co-op - is blocked by
the same unreachable predicate, before any price is quoted.
