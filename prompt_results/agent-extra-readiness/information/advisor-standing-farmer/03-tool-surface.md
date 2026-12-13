# Stage 3 — Tool surface

Do `get_advice`, `get_info_network` and `get_standing` surface both the band and the advice?

| Tool | Band | Advice | Notes |
|---|---|---|---|
| `get_advice` | `standing` + `appliedWeighting` on free guidance and paid reads | `advice`/`lines` on free guidance; source observation on paid reads | `standingEffect: 'none'` (`info-advice.ts:340`, `744`); `readOnly: false` because paid reads charge cash/time (`info-advice.ts:242-243`) |
| `get_info_network` | none | network snapshot: sources, sensors, subscriptions, scouting, trials, marketing plan, forecast submissions | `info-economy.ts:144-185`; does not include `pendingAdviceRequests` |
| `get_standing` | `standing` (farm credit band) | `reputation` and `community` reports | `observe.ts:1413-1436` |

All three are `phase: '*'`, registered, and callable (subject to normal cash/hour checks for
paid reads). `get_advice` is the only one that surfaces the band together with advice, and
it discloses that the band has no effect.

## Defects

- The band surfaced is not an *advisor* band (01-standing-contract.md); `get_standing`'s
  description says "counterparty standing" but returns the farm's own credit band.
- `get_info_network` publishes the advice source catalog (accuracy, bias, cost, lag) but no
  standing-weighted view; an agent cannot observe any weighting from it.
- No payload shows the *effect* of the weight because there is none (04-weighting-change.md).

**Runtime not re-probed.**
