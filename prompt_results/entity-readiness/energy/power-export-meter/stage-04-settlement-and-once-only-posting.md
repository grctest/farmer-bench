# Stage 4 - Settlement and once-only posting

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `settlePowerExport` post cash once, reject a duplicate specifically, and honour the lien guard?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Tool | `sell_power_export` (canonical) and `settle_power_export` (alias) (`diversification.ts:298-321`). |
| Handler | `settlePowerExportTool` (`:99-144`): lien check, then `settlePowerExport(state, state.clock)`; echoes ignored args; marks canonical/alias. |
| Engine | `settlePowerExport` (`src/farmbench/engine/power-system.ts:634-759`). |
| Once-only | Ledger once key `power-export-settlement:<year>:<sequence>` (`:619-624`), checked `:672-694`, stamped by the posting `:705-718`. |
| Duplicate | Replayed sequence or existing once key -> `ALREADY_SETTLED` with meter and sequence data (`:675-694`); empty meter -> `NO_POWER_EXPORT` (`:695-704`). |
| Cash posting | Balanced `cash` debit / `other_income` credit of `creditCents`; cash re-derived from the ledger (`:705-745`). |
| Meter mutation | On success only: `exportMeterKwh: 0`, `exportedKwh += paid`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex/Day`, `lastExportSequence`, `exportCreditSequence` (`:738-747`). |
| Lien guard | `powerExportLienBlock` checks `power_export` and every energy-site id; `SALE_REQUIRES_LIEN_RELEASE` with `release_lien` (`diversification.ts:82-95`, `:109-124`). |
| Invariants | Meter fields and sequence ordering (`invariants-extra.ts:351-391`). |
| Exact symbols | `settlePowerExport`, `powerExportSettlementOnceKey`, `powerExportLienBlock`. |

## Trace

1. The lien gate runs before any state change; a blocked payout returns the original state.
2. The grid gate runs next (stage 6).
3. The once key is computed from the current credit sequence; a replay of the same sequence is refused even with a forged meter.
4. A successful settlement posts once, zeroes the meter and advances the history.
5. A second call finds an empty meter and is refused without posting.

## What holds

- Exactly-once posting proven by ledger truth, not by the meter stamp.
- Duplicate and empty-meter paths are specific and non-destructive.
- Lien enforcement on the meter and every site.

## Gaps

- The empty-meter code differs between canonical and alias, and the canonical code does not say the meter is empty (EN-PE-04).
