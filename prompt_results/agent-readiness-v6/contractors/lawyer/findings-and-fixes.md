# Findings and fixes — Lawyer (paid specialist) (re-run 2026-11-28)

**Verdict: Partially functional.** Contract-review verdict, fee and lag are live and now gate several sale outlets; naming, ready alerts, silent forfeiture on cancel and two un-gated outlets remain.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Severity: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding |
|---|---|---|---|
| S-01 | Medium | OPEN | `request_consultation` is an alias, not a provider-visible schema entry |
| S-03 | Medium | OPEN | Ready lawyer reply emits notice but no advisory alert naming the next tool |
| S-04 | Medium | OPEN | Lawyer cancellation forfeits the fee silently with no receipt |
| LAW-06 | Medium | OPEN | Blocked contract verdict is still omitted by spot and specialty sale outlets |

## Findings in detail

### S-01 — `request_consultation` is an alias, not a provider-visible schema entry (Medium, OPEN)

**Evidence (source-verified).** `tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31`; `findTool` resolves it (`registry.ts:675-677`) but `providerVisibleTools`/`exportToolSchemas` use `nonPlaceholderTools()` (`:741,819`).

**Fix (exact file/symbol).** Register the documented name in `consultationToolEntries` or update docs to the canonical `manage_consultation action=request`.

**Positive regression scenario.** Provider schema listing includes `request_consultation`.

**Negative regression scenario.** Provider sees only `manage_consultation`.

### S-03 — Ready lawyer reply emits notice but no advisory alert naming the next tool (Medium, OPEN)

**Evidence (source-verified).** `consultation.ts#consultationAlerts:1215-1290` gives resolved-advice alerts only to agronomist/crop (`:1251-1271`); due replies post `CONSULT_REPLY_READY` at `:630-639`.

**Fix (exact file/symbol).** Emit a freshness-checked resolved alert for lawyer naming `consultEnablingTool`.

**Positive regression scenario.** A fresh contract review appears in observation with its verdict and next tool.

**Negative regression scenario.** Only a generic notice appears; agent must re-open status.

### S-04 — Lawyer cancellation forfeits the fee silently with no receipt (Medium, OPEN)

**Evidence (source-verified).** `consultation.ts#cancelConsultation:1312-1348` sets `refundable` only for accountant/union_rep; other specialists delete the record with no ledger or receipt entry. The policy is disclosed in the tool description (`tools/registry/consultation.ts:138`) but no forfeiture posting exists.

**Fix (exact file/symbol).** Post a documented forfeiture/reversal entry in `cancelConsultation` for every specialist, or publish an explicit per-specialist forfeiture receipt.

**Positive regression scenario.** A cancelled lawyer consult has a balanced, visible fee outcome.

**Negative regression scenario.** The 30,000c debit remains with no receipt or explanation.

### LAW-06 — Blocked contract verdict is still omitted by spot and specialty sale outlets (Medium, OPEN)

**Evidence (source-verified).** `contractReviewBlock` now gates `markets.ts:139,580,773` and `market-channels.ts:371`, but `markets-specialty.ts` and `markets-tool-sell-spot.ts` call `lienSaleGuard` without it (repo-wide scan), so the same blocked contract can settle on those outlets.

**Fix (exact file/symbol).** Call `contractReviewBlock(state)` beside `lienSaleGuard` in `markets-specialty.ts` and `markets-tool-sell-spot.ts` sale handlers.

**Positive regression scenario.** A blocked verdict is honoured by every contract-sensitive outlet.

**Negative regression scenario.** A blocked verdict stops one channel while spot/specialty settle.

## Now-fixed items (claimed gaps that no longer reproduce)

### LAW-05 — Contract-review verdict bound to one outlet only — now multi-outlet — NOW-FIXED

**Evidence (source-verified).** Current `consultation.ts#contractReviewVerdict:119-128` is state-derived and persisted (`:597-599`), and `contractReviewBlock` is consumed at `markets.ts:139,580,773` plus `market-channels.ts:371`. The original "one outlet" claim no longer reproduces; the residual coverage gap is LAW-06.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.

### S-02 — Booking standing granted at request is now reversed on cancellation — NOW-FIXED

**Evidence (source-verified).** `consultation.ts#cancelConsultation:1350-1384` (commit `54238115`) applies matching `-1` deltas for vet/agronomist+cropConsultant/nutritionist; the prior ratchet gap no longer reproduces.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.
