# Stage 4 — Spend authority (v4)

**Works.** `setSpendLimit` persists per-worker limits and an over-limit foreman delegation returns `APPROVAL_REQUIRED` (engine delegation path, carried from v3 and preserved by `tests/unit/engine/v3-owned-fixes.test.ts`). The manager-vs-auto review distinction is also live: `delegationQuality` scores manager reviews above auto-verification (`engine/worker-performance.ts`, asserted at `tests/unit/engine/v3-owned-fixes.test.ts:379-400`).

**Verdict.** No NEW or REGRESSED spend-authority finding in v4. Source-verified, runtime not re-probed.
