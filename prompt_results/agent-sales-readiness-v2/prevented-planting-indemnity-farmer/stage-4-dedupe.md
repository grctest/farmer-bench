# Stage 4 - Dedupe

Does `preventedPlantingClaimKey` allow one indemnity per policy, event and year across a
multi-day event?

- Probe command (intended): `bun run farmbench smoke --seed 1`, file the same
  policy/event claim twice on two days of a multi-day event, then craft a second
  scheduled item with the same policy/event/year and a different filing day.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` :587-593,
  `#preventedPlantingDedupeKey` :547-563,
  `#preventedPlantingPaidKey` :574-579,
  `#preventedPlantingAcresKey` :604-609,
  `#preventedPlantingCumulativeKey` :620-628,
  `#preventedPlantingPolicyAcresKey` :637-645,
  `#settleDuePreventedPlanting` :681-827.
- `src/farmbench/tools/registry/insurance.ts:842-892` (filing keys and guards).

## Verdict: works

- The claim identity is `pp_claim:<policy>:<event>:<year>`; the filing tool refuses a second
  filing for the same key (`ALREADY_FILED`, :858-867), so a multi-day event cannot be filed
  again on another day.
- The scheduled item id embeds the filing day, but settlement strips it
  (`preventedPlantingDedupeKey`) and checks both an in-pass set and the persisted
  `pp_paid:<identity>` marker before paying (`insurance-engine.ts:694-726, :814-824`). A
  crafted duplicate item settles nothing and is dropped with a
  `PREVENTED_PLANTING_DUPLICATE` notice.
- The per-crop-year acreage pool and per-policy acreage pool cap the total indemnity, and
  the settlement re-reads the persisted acres, so a duplicate cannot pay twice or exceed
  the filed acreage (`insurance.ts:868-892`; `insurance-engine.ts:727-742`).

No defect found in this stage.

Findings: none.
