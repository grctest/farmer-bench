# 86 Stage 3 — Chain audits

Gate: **Partial** (source-verified).

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Tool | `record_chain_audit` (chainId/dutyId/status complete|missing|waived, evidenceTool, note) → `recordChainAudit` | `chain-audit.ts:115-189` |
| Validation | unknown chain/duty or `evidenceTool ∉ duty.toolNames` ⇒ engine returns **state unchanged silently** (no error code at this layer); tool layer surfacing not fully traced — labelled source-verified engine behaviour | ibid. 125-135 |
| Status derivation | caller `complete` only sticks with state evidence; `waived` needs non-empty note; else forced `missing` — good anti-forge core | ibid. 136-144 |
| Evidence | completed order OR logged-action string match (stage 2) — forgeable via `file_log_entry action=<toolName>` | ibid. 97-112 |
| Report | latest row per duty (reverse find), counts, dates; `traceable` only when complete==total over `LIFECYCLE_CHAINS` | ibid. 37-94 |
| ID/dedup | same chain+duty+year+day replaces row (stable id); cap `slice(-64)` records retained | ibid. 146-184 |
| Double-count | manual row + automatic evidence both feed same derivation (not additive rows); latest-per-duty wins | ibid. 42-44 |
| Ledger/NAV | none direct; traceability gates consumers downstream (e.g. community traceable read) | `community.ts:398` |

## Trace notes
- **Cap risk (Medium):** 64 retained rows; a diligent year recording multiple duties across many days evicts earliest rows, flipping duties back to `missing` in the report despite work done. Report has no archive.
- **Silent no-op (Medium):** invalid chain/duty/evidenceTool returns unchanged state; if the tool wrapper echoes OK, the agent believes it recorded. Wrapper not re-probed — fix proposes engine-level result codes regardless.
→ V-01 (evidence channel), V-05 (cap/silent), V-06 (pending chains).
All source-verified; runtime not re-probed.
