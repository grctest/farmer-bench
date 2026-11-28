# Stage 4 — Bounded recovery

**Stage verdict: mint defect.** **Evidence: source-verified.**

Intent: `lat.md/events-markets.md#Event magnitude and breadth`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` filing a claim with a valid policy and no incident/event; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source shows the `asset` fallback (`engine/non-crop-insurance.ts:598-603`) returns `min(asset.valueCents, sumInsuredCents)` with `source: 'asset'`; `tools/registry/insurance.ts:1051-1054,1106-1113` reports but does not reject that source. Event-magnitude bounding (`:583-595`) is bypassed.
- Source symbols inspected: `engine/non-crop-insurance.ts#deriveNonCropLossCents` (`:537-605`), `#insuredAssetValueCents` (`:512-534`), `#resolveNonCropLoss` (`:608-637`); `engine/events-breadth.ts#eventLossCents` (`:121-142`), `#eventMagnitude` (`:56-67`); `tools/registry/insurance.ts:1079,1187`.

An agent can realize an indemnity up to the sum insured without a priced event (F-01) — this is the primary finding of the pack.
