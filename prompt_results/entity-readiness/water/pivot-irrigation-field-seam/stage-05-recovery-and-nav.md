# Stage 05 — Recovery and NAV

**Gate bottom line:** PASS with one recovery gap

machine, right and field are three independent state authorities that must agree at booking and settlement.

## Trace

- **Exposed** — `repair_burst_pipe` and `buy_water_right` are the recovery tools.
- **Reachable** — Both check the relevant state precondition before charging.
- **Executed** — Burst completion writes a durable notice and no cash (`water-rights.ts:1094-1109`); repair clears stamps once (`infrastructure.ts:542`).
- **Effective** — A missing/expired right at completion still no-ops without a notice — SF-01.
- **Observable** — Enabling tools are published on notices and status tools.
- **Settled** — `scoring.ts#waterRightCapitalCents:242,590` counts the right; machinery NAV counts the pivot via its asset seam. No double count was found.
- **Repeatable** — Persistence is reasoned from stamps and expiry; no second-season dispatcher run was authorized.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Burst recovery is non-destructive | `water-rights.ts:1094-1109; infrastructure.ts:542` | source-verified | PASS |
| NAV counted once | `scoring.ts:242,590` | source-verified | PASS |
| Missing-right completion has no notice | `water-rights.ts:1110-1117` | source-verified | FAIL — SF-01 |

## Findings raised in this stage

- **SF-01 (Medium)** — a failed irrigation pass has no typed completion notice when the right is gone. See [findings-and-fixes.md](findings-and-fixes.md).
- **SF-02 (Medium)** — setback distances that would gate the seam have no producer. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
