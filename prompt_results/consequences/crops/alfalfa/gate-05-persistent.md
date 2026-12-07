# Gate 5 — Persistent

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| State | Survives | Evidence |
|---|---|---|
| Stand age to floor | Recomputed from `plantingYear` each season, floored 0.65 | `crop-quality.ts:592`; `crop-completion-harvest.ts:1184` |
| Rotation history | Field-history row, 3-year interval | `crop-quality.ts:1649` |
| Missed-cut history | Skipped years recorded via `recordBlockSkippedYear` analogue / history gap | `perennial-blocks.ts#recordBlockSkippedYear` (block path); annual forage history via field-history |
| Bale state | Forage lots persist across Night until sold/baled | `forage.ts` (`MAX_FORAGE_LOTS`) |
| Receivables | Ledger posting | `engine/ledger.ts` |

Stand age is derived from the clock, so a year rollover does not reset it.
**Verdict: pass (source-verified for age/rotation; bale rollover not re-probed).**
