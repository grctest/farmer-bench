# Stage 7 - Cancellation, penalties and failure modes

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Do out-of-scope topics, exhausted budgets and short briefs reject without charge? Does
the conflict or low confidence produce verification? Is a failed/cancelled consult
recoverable without an early reply? Does any path mint cash or crash the harness?

## Evidence matrix

| Guard | Source result | State | Settlement | Class |
|---|---|---|---|---|
| Out-of-scope topic | `VALIDATION_ERROR` with field/reason (`consultation.ts:386-398`) | unchanged | no charge | source-verified |
| Short brief | `VALIDATION_ERROR` (`:412-415`) | unchanged | no charge | source-verified |
| Budget exhausted | `RECORD_CAP_EXCEEDED` (`:451-462`, `:500-502`) | unchanged | no charge | source-verified |
| No cash | `INSUFFICIENT_FUNDS` (`:475-477`) | unchanged | no charge | source-verified |
| Low confidence | `suggestion = 'seek_second_opinion'` when confidence < 0.6 (`:638-641`) | reply recorded | - | source-verified |
| Conflict | Does **not** force `seek_second_opinion` for nutrition (NUT-H3); apply gate refuses (`:877-890`) | reply recorded | - | source-verified |
| Conflict without second opinion | Returns `SECOND_OPINION_REQUIRED`, an **unregistered** code -> dispatcher `HARNESS_ERROR` (NUT-C1) | unchanged | - | source-verified |
| Unsafe copper advice | Returns `COPPER_RISK`, an **unregistered** code -> dispatcher `HARNESS_ERROR` (NUT-C1) | unchanged | - | source-verified |
| Cancel before arrival | Refund: debit cash / credit `professional_fees` (`:1541-1578`) | record removed | refund | source-verified |
| Cancel at/after arrival | Forfeit: debit `losses` / credit `professional_fees` (`:1565-1576`) | record removed | no refund | source-verified |
| Early reply after cancel | Impossible: the record is removed, and only the Night pass writes a reply from a retained record | unchanged | - | source-verified |
| Second-opinion lockout | A persisted `cleared:false` opinion blocks re-resolution and apply forever (NUT-M4) | stuck | - | source-verified |

## Full trace

1. Every request-side rejection happens before the ledger call and returns the same
   state object - no partial record, no charge.
2. The low-confidence path is real: a minimal 12-character brief gives `briefQuality`
   0.66, skill 0.5412, minus bias 0.4412, ±0.1 noise, so confidence is normally below
   0.6 and the reply is `seek_second_opinion`.
3. The conflict path is the problem: the reply can be confident and conflicted, and the
   apply guard then returns an unregistered code. The dispatcher records a harness fault
   and returns `HARNESS_ERROR` (`src/farmbench/runner/dispatcher.ts:1575-1588`). This is
   not a clean domain refusal.
4. The same unregistered-code fault occurs on the copper refusal.
5. Cancellation is balanced and idempotent in effect (the record is gone); no cash is
   minted (`postLedgerEntry` would reject an unbalanced entry).

## Findings

- **NUT-C1** (Critical): unregistered `SECOND_OPINION_REQUIRED` / `COPPER_RISK` codes.
- **NUT-M4** (Medium): permanent second-opinion lockout.
- **NUT-H3** (High): conflict does not drive verification in the reply stream.

## Stage result

**Partial.** Request-side guard paths fail safely and cancellation is recoverable; the
two apply-side guard paths are misclassified as harness errors, and one second-opinion
variant is unrecoverable.
