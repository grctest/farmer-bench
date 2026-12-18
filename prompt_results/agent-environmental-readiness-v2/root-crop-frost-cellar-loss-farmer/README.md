# Root-crop frost cellar loss — agent-readiness audit

Lens: sub-zero nights after harvest shrink and regrade unprotected potato and sugar-beet root
lots in storage. Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider), restricted to root crops in storage.

**Verdict: NOT-READY.** The Night writer is real: `applyRootFrostExposure` shrinks quantity and
value, regrades the persisted lot and emits one notice per lot-night. But it is gated on a random
one-day `frost` event (0.18/year in the catalog), not on the sub-zero minimum, so in most seasons
the lens never fires; when it does, the alert points at `configure_root_store`, which cannot set
clamp protection, and the only protection that works is a paid one-time `protect_clamp`. A heated
store has no effect on frost loss, and no paired clamp/no-clamp counterfactual lens exists.

This is a re-audit after remediation. It is **static only**: `lat.md` docs, root `README.md`,
`src/` and grep/glob were read; **no runtime probe was run** — no tests, check chain or 365-day
season simulation.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `frostProtected` and clamp age are visible; no projected frost loss, and the storage tool omits clamp state. |
| 2 | Exposure | [02-exposure.md](02-exposure.md) | 0.5%/degree below zero, capped 5% — but only when a one-day `frost` event is active. |
| 3 | Night writer | [03-night-writer.md](03-night-writer.md) | Night applies once and regrades; frost and rot share one loss accumulator. |
| 4 | Protection | [04-protection.md](04-protection.md) | `protect_clamp` works; the alert points elsewhere, clamp state ratchets, no heated store. |
| 5 | Profit | [05-profit.md](05-profit.md) | Grade is threaded to every outlet but can be capped by book value; no counterfactual lens. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and each
disposition.

## Re-audit result at a glance

- Previous findings: 5 still present (F1, F2, F3, F4, F5), 0 partially resolved, 0 resolved.
  F3 is re-rated **High** because the catalog frost event is 0.18/year for 4 ticks.
- New findings: 12 (N1–N12), all Medium/Low.
- The prompt's post-remediation claim was checked directly: the suspected notice-only seam is
  indeed resolved (`agronomy.ts:2203-2210` calls `crop-quality.ts:483-537`), while its stated
  remaining caveat (F1) is still true.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; static audit only, no runtime probe was run);
**historical** = CHANGELOG/lat.md past change.
