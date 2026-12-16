# Verification - loaders and attachments

## Source-derived checks (performed)

- `equipment.json`: skid loader (`construct`, 5 L/h, 70 L, rated 1.5 T,
  grade/dig/lift/carry) plus bucket (0.8 T, dig/lift/carry), blade (1.2 T,
  grade), forks (1.0 T, lift/carry); none opening.
- `application-constraints.ts`: `ATTACHMENT_CONSTRUCT_SUITABILITY` is the table
  the gate reads; `constructAttachmentGate` refuses wrong attachment (unless
  `misuseOverride`, +25% hours) and refuses overload; `loaderOverloadWearUpliftPct`
  and `loaderTipHazardPct` exist.
- `catalog/equipment.ts` parses `suitableConstructTasks` but no runtime reader
  was found (grep across `src/`).
- `labor.ts#loaderOperatorSafetyGate`: training certification, fatigue, injury
  risk; `machineCapabilityVerdict` passes catalog `ratedLoadT` and order
  `actualLoadT`.
- `infrastructure-assets.ts`: construction gain 10 points, idempotency stamps,
  weather/flood damage, due-day service.

## Positive/negative scenarios (source-derived)

- N: bucket on a grade job -> `WRONG_ATTACHMENT`. P: blade -> allowed.
- N: load above rating -> `LOADER_OVERLOAD`. P: within rating -> allowed.
- N: untrained operator -> `LOADER_TRAINING_REQUIRED`. P: trained -> gate passes.
- N: failed culvert -> field work blocked. P: repair -> gate open.

## Replay / year-boundary assertions

- Construct stamps and infrastructure failure flags persist across day 365;
  no reset writer found.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
