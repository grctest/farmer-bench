# Stage 8 — Profit, invariants and repeatability

## Stage question

Does a fixed-seed digester year reconcile through 2,000,000¢ capital, 1,000,000¢ flat revenue and digestate value, does a second year persist state and settlement history, and do invariants hold?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Build, settle, apply and status tools registered. |
| Reachable | Pass | source-verified | A 100+ head farm with cash can complete the loop by hand. |
| Executed | Pass | source-verified | Synchronous mutations. |
| Effective | Partial | source-verified | Cash/ledger correct; NAV readout misleading (BG-01). |
| Observable | Partial | source-verified | Constant-gated export slice (BG-04). |
| Settled & durable | Pass | source-verified | Year stamp and lots persist; invariants run per call. |
| Repeatable | Pass | source-verified | A second year settles again; digestate keeps accumulating. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Capital + decommission posted once | `buildDigester` 1016-1041 | source-verified | Confirmed. |
| Flat revenue once per year | `settleBiogasRevenue` 1107-1130 | source-verified | Confirmed. |
| Digestate valued and cost-basis matched | 1111-1176 | source-verified | Confirmed. |
| Second year settles | year guard on `lastSettledYearIndex` | source-verified | Confirmed. |
| Digester invariants | `invariants-extra.ts#assertDiversifiedState` 302-330 | source-verified | Caps count, validates ids/dates/cents and `lastSettledYearIndex >= installedYearIndex`. |
| Invariants run after each call | `dispatcher.ts` 1518-1535 | source-verified | Confirmed. |

## Source-verified arithmetic (100 head, one year)

- Capital out 2,000,000¢; decommission payable 200,000¢; structure 1,200,000¢.
- Flat biogas revenue +1,000,000¢.
- Digestate lot: `100 × 10 = 1,000 kg × 2¢ = 2,000¢`; cash paid for it 2,000¢; handling 1,000¢.
- Net cash from settlement: 1,000,000 − 2,000 − 1,000 = 997,000¢; inventory +2,000¢.
- Simple payback on capital ≈ 2 years (ignoring decommission and digestate application benefits).
- Applying digestate returns nitrogen (`0.075 kg N per kg`) and residue, which has no cash value but improves soil NAV.

Arithmetic only, from source constants. Not a run.

## Source-verified specifics and gaps

- The loop is complete and repeatable by hand (source-verified).
- BG-01: `navDeltaCents` is +200,000¢ while the actual build NAV change is −1,000,000¢.
- BG-02: manual settlement only, no deadline.
- BG-04: observation slice always present.
- Runtime not re-probed; no runtime success claimed.
