# Gate 10 — Repeatable and economical

Run identity: seed 1 (2, 3), standard, 730-day horizon for the second season. Runtime not re-probed.

- Second-season planting after a sugar-beet year is allowed but priced: rotation
  interval 3 years (`crop-quality.ts:1645`) feeds `refinedRotationQualityFactor`
  (`:640`), and a root-crop repeat gets ×0.96 (`:658`).
- Mandatory next-season plow: `PLOW_OBLIGATION_HISTORY_MARKERS.sugar_beet`
  (`field-history.ts:791`) with `plowObligationResumeDecision` holding a follower
  plant until cleared.
- Guard paths fail safely: clamp already protected → `PRECONDITION_FAILED`
  (`storage.ts:173`); out-of-band hold → `INVALID_CLAMP_HOLD_DAYS`
  (`storage.ts:2334`); insufficient cash → `INSUFFICIENT_FUNDS` (`storage.ts:184`).
- Support cost is separate from viability: base price is a cooperative-contract
  basis (`sugar_beet.json:67`) and unsigned lots take the 0.8× fallback.

A 365-day run can reach terminal state because harvest (Sep 20–Nov 15) and sale
fit inside the horizon. **Verdict: pass (source-verified; not re-probed).**
