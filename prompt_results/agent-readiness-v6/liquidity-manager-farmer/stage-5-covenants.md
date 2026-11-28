# Stage 5 — Covenants (liquidity-manager farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

`file_lender_package`, `pledge_collateral`, `release_lien` and `get_lender_status` cover documents, borrowing base, collateral headroom, lien-sale guards, review windows, covenant tests/remedies and rollover. The read tool's what-if path can display caller-fabricated covenant state (V34-02).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `file_lender_package` / `pledge_collateral` / `release_lien` (M/A/E) | `finance-credit.ts#financeCreditToolEntries` | source-verified |
| `get_lender_status` what-if | `finance.ts:1065-1098` | source-verified |
| Covenants / base / lien | `lender.ts#checkLenderCovenants:795/#covenantRemedy:401/#borrowingBaseCents:199/#lienSaleGuard:661` | source-verified |
| Night covenants | `finance/lending-night.ts#covenantsNight` | source-verified |

## Complete trace

- **Public tool/action & schema:** three M/A/E mutations plus one `*` read.
- **Registration & availability:** `finance-credit.ts`/`finance.ts`; gated by documents/collateral.
- **Handler:** collateral/lien mutations persist; `get_lender_status` default uses state-derived values, what-if recomputes from caller inputs (V34-02).
- **Engine mutation:** pledge/release and package filings mutate programs state.
- **Scheduler/Night caller:** `covenantsNight` tests breaches and remedies.
- **Persisted state/invariants:** unique collateral IDs; lien guards on all sale outlets.
- **Observation/alert:** `get_lender_status` discloses line limit/standing; what-if not clearly distinguished.
- **Ledger/NAV settlement:** no direct posting; base/lien gates affect sales.
- **Exact source symbols:** `lender.ts#checkLenderCovenants/#lienSaleGuard`, `finance.ts#get_lender_status`, `finance-credit.ts#financeCreditToolEntries`.

**Finding:** V34-02 (Medium) — add `basis:'hypothetical'` and separate recorded/what-if sub-objects. Lien enforcement parity across sale outlets is source-supported.
