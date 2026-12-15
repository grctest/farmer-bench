# Playwright verification pass

> Theories from the report cards in [11-report-card-round-3.md](11-report-card-round-3.md) checked against a real Chromium instead of code reading and screenshots.

## Harness

| Piece | Choice |
|---|---|
| Framework | `@playwright/test` + `@axe-core/playwright`, already in `src/_astro` |
| Config | `src/_astro/playwright.config.ts`, specs in `src/_astro/e2e/*.e2e.ts` (the `*.e2e.ts` suffix keeps them out of `bun test`) |
| Hosting | The Elysia app serves the built web client and the API on one origin, so there is one `webServer` entry: `bun src/index.ts --no-open --data-dir /tmp/farmbench-e2e` from `src/_elysia/app` |
| Isolation | The API runs against `/tmp/farmbench-e2e`, never the real farm data |
| Cleanup | A `page` fixture presses Escape and ends the run after each test, because the API allows four active farms at a time |
| Run | `bun run e2e` (build, then Playwright) or `bun run e2e:only` |

Chromium runs in the container with `--disable-gpu --renderer-process-limit=1` because the pids cgroup cap is low; the suite runs with `--workers=1`.

## Specs and what they prove

| Spec | Theory checked | Result |
|---|---|---|
| `game.e2e.ts` | The start screen explains the loop; a new farm renders HUD, board, dock and tray. | Pass |
| `board.e2e.ts` | Hovering a card fills the inspector; selecting a field updates the detail card and dock tab; selecting a herd switches the intent; focus inspects too. | Pass |
| `dock.e2e.ts` | The recommendation hero always opens a working dialog; a chip dialog has a Review step; Escape closes it. | Pass |
| `a11y.e2e.ts` | Axe finds no serious or critical violations on the start screen, the farm screen or the action dialog. | Pass after fixes |
| `responsive.e2e.ts` | At 390x844 there is no horizontal overflow and the board is visible. | Pass |
| `keyboard.e2e.ts` | `?` opens the shortcut help, Escape closes it, `j` opens the Journal. | Pass |
| `motion.e2e.ts` | With reduced motion emulated, every `fb-stamp`/`fb-rise`/`fb-sweep` computes `animation-name: none`. | Pass |

Full suite: **13 passed, 0 failed** in about 36 seconds.

## Defects the browser found (and fixed)

| Defect | Evidence | Fix |
|---|---|---|
| Deadline badge failed WCAG contrast | Axe: 4.37:1, needs 4.5:1 at 12px (destructive text on a 10% destructive background) | Darkened the badge text in light mode (`text-red-700 dark:text-red-300`) |
| Field and herd cards had a name/content mismatch | Axe `label-content-name-mismatch`: the `aria-label` omitted visible text such as acres, sensors and welfare | Removed the redundant explicit labels; the card content is now the accessible name and the sentence-length `title` carries the summary |
| `MAM` season code leaked to the HUD | Screenshot review | `seasonLabel` maps `MAM/JJA/SON/DJF` to Spring/Summer/Fall/Winter (unit tested) |
| Suite died on the fourth farm | API `429 SESSION_LIMIT` (four active human sessions) | Per-test cleanup fixture ends each run |
| Trace writes failed on the shared 9p mount | `ENOENT` on trace artifact copy during teardown | Traces off in the config |

## Pre-existing failures touched

`tests/game-desks.test.ts` (uncommitted work in the shared workspace) rendered the florist bench with a context missing the required `records` array. Adding `records: []` to the fixture restored the suite. No component changed.

## Updated grades

| Aspect | Before | Now | Basis |
|---|---|---|---|
| Accessibility | B (assumed) | A- | Axe clean on three surfaces; contrast and name issues fixed |
| Responsive | Inc. | B+ | No overflow at 390px; one viewport verified |
| Reduced motion | B+ | A- | Verified in a real browser |
| Keyboard | A- | A- | `?`, `j`, Escape verified |
| Interaction (select / inspect / dock) | B+ | A- | Verified end to end |
| Visual quality / delight | B | B | Not measurable by axe; still needs a human eye |
| Fun / flow | B- | B- | Cannot be proven without players |

## What still cannot be verified here

- Whether it is *fun*, or the right amount of challenge - needs real players.
- Aesthetic judgement of the scene and typography - needs a human look (the machine parts, overflow, contrast and semantics are now covered).
- Audio pleasantness - the cues are opt-in and synthesized.
- Long-run performance under a full season - the specs cover the first day only.
