# Findings and fixes - union representative (`union_rep`)

Counts: Critical 0 - High 0 - Medium 3 - Low 4.
All findings are **source-verified**; none are runtime-probed. Runtime behaviour is **not re-probed**.

---

## UN-01 (Medium) - The global 24-consult cap is lifetime, and the readout counts lifetime use against a per-year cap

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/consultation.ts:95,388-398,1330-1345`; `src/farmbench/tools/registry/consultation.ts:188-195`.
- **Why:** resolved requests are never pruned, so 24 lifetime requests permanently exhaust the tool, while the per-specialist 6 cap resets yearly and the counters sum lifetime use.
- **Fix:** prune or per-year the global cap; count current-year per-specialist use and label it.
- **Positive regression:** a year-2 union request succeeds after six year-1 consults; the readout shows 0/6.
- **Negative regression:** the seventh same-year union consult is still refused without charge.

## UN-02 (Medium) - The advice never changes a wage or condition term; it only blocks payroll

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1176-1247`; `src/farmbench/tools/registry/labor-payroll.ts:51-62`; `src/farmbench/engine/workforce.ts:68,860`.
- **Why:** the only consumer of union advice is `unionRepLabourBlock`, which refuses `pay_payroll` when advice is stale or below threshold. No wage, benefit, shift or condition field is written from the advice, and `MAX_SPEND_AUTHORITY_CENTS` (published as relevant to union wage decisions) is used only by `setSpendLimit` validation, not by any union path.
- **Fix:** either apply the advice to a real term (e.g., a bounded wage/condition adjustment with worker state effects) or document that the union rep is a compliance gate, and connect or drop the spend-authority reference.
- **Positive regression:** a `treat`/`change_plan` union reply changes a defined labour term that payroll reads.
- **Negative regression:** a `seek_second_opinion` reply still blocks payroll until rebooked.

## UN-03 (Medium) - A `seek_second_opinion` union reply cannot be resolved

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1019-1028`; `:570-575`; `:1112-1128`.
- **Why:** low confidence yields `seek_second_opinion`, and the alert names `resolve_second_opinion`, but `resolveSecondOpinion` accepts only agronomist/crop and nutritionist/nutrition; union_rep returns `PRECONDITION_FAILED`.
- **Fix:** accept union_rep/labour records or map the label to a working rebook action.
- **Positive regression:** the low-confidence union reply resolves against a second reply, or the alert names a working tool.
- **Negative regression:** other specialists' reconciliation is unchanged.

## UN-04 (Low) - The union representative is standing-neutral

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/reputation.ts:18-41`.
- **Why:** no counterparty key exists, so no reputation band can move.
- **Fix:** document the neutrality in status/catalog or add a counterparty.
- **Positive regression:** status states standing-neutral (or a standing moves).
- **Negative regression:** no other counterparty is affected.

## UN-05 (Low) - Two booking entries expose the same consult

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/consultation.ts:35-50,324-340`.
- **Why:** `manage_consultation action=request` and `consult_union_rep` both book the same 5,000c labour consult, and `request_consultation` is an alias, so the "standard request exactly once" shape is not literal. Both route to the same engine function, so there is no double ledger path.
- **Fix:** document the direct tool as a convenience alias, or collapse it into the canonical entry.
- **Positive regression:** docs describe one canonical booking surface plus the convenience tool.
- **Negative regression:** both names still book once and dedupe by requestKey.

## UN-06 (Low) - Legacy union replies never expire

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1136-1152`.
- **Why:** `consultationIsFresh` returns true when `expiresYearIndex/expiresDay` are absent, so a pre-expiry saved record can gate payroll forever. New records always carry expiry.
- **Fix:** backfill a default expiry from `arrival + STALE_ADVICE_DAYS` for legacy records.
- **Positive regression:** a legacy reply becomes stale after 90 days.
- **Negative regression:** a fresh reply still gates payroll.

## UN-07 (Low) - The alert names the action tool before the reply is ready

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1112-1128,1348-1365`.
- **Why:** `consultEnablingTool` ignores arrival, so a pending labour consult already names the action mapping instead of status/reply day.
- **Fix:** for unresolved requests name `manage_consultation action=status`; expose the action tool after resolution.
- **Positive regression:** pending alerts name status; resolved alerts name the action.
- **Negative regression:** the resolved advice alert is unchanged.

---

## Shared notes

- H-1 (closed schema) and H-2 (same-day duplicate dedupe) are confirmed resolved in the current source.
- S-02 is resolved: cancel reverses standing where a counterparty exists (the union rep has none).
- `lat.md` lists the union-rep advice as advisory-only; UN-02 is the precise gap.
