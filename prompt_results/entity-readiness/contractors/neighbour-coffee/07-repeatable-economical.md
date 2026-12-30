# Gate — Repeatable and economical

Evidence class: **source-verified**. No runtime probe; no fixed-seed dispatcher
run was executed.

## Result

**Not met (technical) / Not verifiable (economic).**

| Check | Result | Evidence |
|---|---|---|
| Second cycle works | **fail** | the never-reset `adviceOwnerHoursToday` blocks every read after 16 accumulated hours (64 reads), within season 1 and into season 2 (`NC-04`) |
| Guard paths fail safely | pass | owner-hour guard, cash gate, duplicate, stale and validation rejections are non-destructive |
| 365-day run reaches terminal state without harness faults | not probed | source-derived: the read loop stalls with `NO_OPERATOR` at read 65, not a crash; no runtime probe performed |
| Economics | not verifiable | expected effect bounded at 100 bps (`NC-01`), realized direction not accuracy-calibrated (`NC-07`), no per-read realized-outcome record (`NC-03`) |

See [08-profit-invariants-and-repeatability.md](08-profit-invariants-and-repeatability.md).

