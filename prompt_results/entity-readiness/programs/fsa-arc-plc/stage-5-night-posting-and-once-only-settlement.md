# Stage 5 — Night posting and once-only settlement (`arc_plc`)

**Verdict: Partially functional.** `postFsaArcPlc` runs at Night inside `settlementSweepsNight`, posts a balanced cash/gov_payments entry once per crop-year with two independent guards (`fsa_paid:` marker and ledger once key), and emits a specific duplicate-claim code. A replay with the ledger key but a lost marker can still emit a success notice (FA-13), and the settlement fires only on exact day 215. Evidence: **source-verified**; no runtime probe.

## Persona frame

Seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).

## Claim / evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| `postFsaArcPlc` is actually called at Night | `lending-night.ts#postFsaArcPlc:129` (import `:51`); `finance-system.ts:183` runs `settlementSweepsNight` | source-verified | pass (resolved since prior audit) |
| Settlement runs only on day 215 | `programs.ts#postFsaArcPlc:1516` | source-verified | pass with single-day caveat |
| Pays at most once per year per crop | marker `fsa_paid:<year>:<crop>` (`:1534-1535,1742`) + ledger once key `fsa-arc-plc-payment:<year>:<crop>` (`:1721`) | source-verified | pass |
| Duplicate claim returns a specific non-destructive rejection | `FSA_ALREADY_PAID` notice `:1536-1552` | source-verified | pass (resolved since prior audit) |
| Balanced ledger, cash derived from ledger | `programs.ts:1703-1729`; `ledger.ts#postLedgerEntry:150-189`, `#accountBalanceCents` | source-verified | pass |
| Ledger once-key short-circuit returns unchanged ledger | `ledger.ts:169-174`; duplicate-once-key invariant `:470-479` | source-verified | pass |
| Replay can emit `FSA_PAYMENT` when the once key suppressed posting | `programs.ts:1703-1742` (notice unconditional) | source-verified | **fail (FA-13)** |
| Sequestration (5.7%) netted before posting | `programs.ts:1694-1696`; `calibrated-finance.ts#fsaNetPaymentCents:315-317` | source-verified | pass |
| NAV consumes posted cash once | `scoring.ts#computeNav` / `navFor` (docs `scoring.md:13-29`); no separate FSA receivable asset | source-verified | pass |

## Complete trace

- **Public tool / action & exact schema.** None — this stage is Night-owned. The agent can only observe via `get_fsa_payment` (`finance.ts:1825`, `payable:false`) and `get_programs` (`observe.ts:1304`). No tool can post or forge the payment.
- **Registration / availability predicate.** Not applicable (engine-level). The Night composer runs in the lending tail after transfers/compliance (`lat.md/finance-night.md:41-49`).
- **Handler.** `postFsaArcPlc(state, clock)` (`programs.ts:1515-1745`): day check (`:1516`); election map (`:1518-1529`); already-paid guard with `FSA_ALREADY_PAID` notice (`:1534-1554`); eligibility/spot/doc gates (`:1555-1631`); payment computation (`:1632-1692`); sequestration (`:1694-1696`); `fsaReceivableValuation` for the notice memo (`:1697-1702`); `postLedgerEntry` with once key (`:1703-1722`); state update setting `finance.cashCents = accountBalanceCents(ledger,'cash')` and appending the `FSA_PAYMENT` notice (`:1723-1741`); `apps.push(paidKey)` (`:1742`); `withApplications` returns state unchanged when nothing changed (`:1744`, `:1496-1508`).
- **Engine mutation.** One balanced ledger posting per crop-year: debit `cash`, credit `gov_payments` (`:1708-1717`). Cash is re-derived from the ledger (`:1726-1729`). Applications gain `fsa_paid:<year>:<crop>` (`:1742`).
- **Scheduler / Night caller.** `settlementSweepsNight` (`lending-night.ts:106-146`) calls `postFsaArcPlc(next, clock)` at `:129` after compliance sweeps and before `settleDueCropShare`; `finance-system.ts` calls `settlementSweepsNight` at `:183` in the fixed Night order (hash order).
- **Persisted state & invariants.** Ledger postings carry the unique once key; `ledger.ts#assertLedger` rejects empty/duplicate once keys (`:470-479`). `programsState.applications` holds `fsa_paid:`. No dedicated FSA invariant was found in `engine/state/invariants.ts` or `invariants-extra.ts` by grep.
- **Observation / alert.** Codes: `FSA_ALREADY_PAID`, `ACREAGE_REPORT_LATE`, `FSA_PLANTED_EVIDENCE_MISSING`, `FSA_PAYMENT_WITHHELD`, `FSA_SPOT_CHECK_CODE` (`ACREAGE_SPOT_CHECK_FAILED`), `FSA_DOCUMENTS_INCOMPLETE`, `ARC_BENCHMARK_INVALID`, `FSA_BENCHMARK_MISSING`, `FSA_PAYMENT`. `observe-alerts.ts:4449-4450` maps FSA notice codes to the `get_fsa_payment` enabling tool.
- **Ledger / NAV settlement.** Cash increases by the net payment; `gov_payments` credit balances. NAV reads cash through `scoring.ts#computeNav` and `state/nav.ts#navFor`; the advisory receivable (`fsaReceivableValuation`) is not a second NAV asset, so no double count. Ledger once key and marker are independent guards against double posting.
- **Exact source symbols.** `engine/programs.ts#postFsaArcPlc`, `#FSA_PAID_PREFIX`, `#withApplications`, `#fsaReceivableValuation`; `engine/finance/lending-night.ts#settlementSweepsNight`; `engine/finance-system.ts` Night composer; `engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`, `#accountBalanceCents`; `engine/observe-alerts.ts` enabling-tool map.
- **Evidence class.** Source-verified for every row; no runtime probe.

## Gates

- **Exposed / Reachable:** pass (engine-level, no callable setter).
- **Executed:** pass — Night wiring and once-key posting are live.
- **Effective:** pass for single posting; the *amount* is defective at Stage 4 (FA-01/FA-02).
- **Observable / recoverable:** partial — specific codes, but FA-13 misreports a suppressed posting.
- **Settled and durable:** partial — survives the tick and year boundary via marker and once key; year-scope loss is in document closure (FA-04), and exact-day-only settlement (day 215) has no at-or-after fallback for a resumed/truncated clock.
- **Repeatable / economical:** not verifiable (no run).

Open findings: FA-13 (Low). Cross-stage: FA-01/FA-02 (amount), FA-04 (year scope), FA-09 (zero spot).
