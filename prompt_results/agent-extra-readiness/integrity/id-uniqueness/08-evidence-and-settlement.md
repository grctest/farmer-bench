# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed season with a sell/re-buy pivot show no collisions at settlement?

## Evidence

- **Runtime-probed:** seed-1 machine sell → `M-1` rebuy, no duplicates, hub `PASS`; direct duplicate-notice injection rejected. No full 365-day replay with pivots was executed, so "no collisions at settlement across a whole year" is not runtime-probed here.
- **Source-verified:** `uniquePrefixedId:190-200` allocates the lowest unused sequence (e.g. `WC-###` in `wildlife.ts:614`), which can recycle an id if records are removed; I did not probe a control-expiry removal, so this is recorded as a low-severity risk rather than an observed collision.

## Verdict

**PARTIAL.** Findings F1–F3 in [findings-and-fixes.md](findings-and-fixes.md).
