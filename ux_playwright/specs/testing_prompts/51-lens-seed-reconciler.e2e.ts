import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Lens-seed reconciler - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Lens library on the Evidence desk. Each
 * lens is a card with its seed, profitable flag, careful/control delta and
 * terminal hash, plus a "replay" verb and a claim badge showing which doc
 * sentence it supports or contradicts. A reconciliation panel lists the
 * conflicting claims side by side with the artifact entry that settles each.
 *
 * Analysis (Partially supported): the Lens library exists on the Integrity desk
 * with separate pass and seed-profitability badges, a guarded seed selector and
 * four named verdict rows, but replay, delta-sign checking and claim settlement
 * remain unsupported or not replayed because lens replay is CLI-only and no
 * claims corpus is published.
 *
 * Results (prompt_results/testing-readiness/lens-seed-reconciler): partially
 * consistent; findings 0 critical, 0 high, 2 medium, 5 low - 120 published
 * lenses collapse to 62 unique arm pairs (F-51-1), README lost the profit line
 * reference:check requires (F-51-2), lens evidence is not independently
 * checkable because arm NAV/cash are dropped (F-51-3), a rejected seed promise
 * is cached forever (F-51-4), the fallback seed's unprofitability is not
 * disclosed (F-51-5), harvestedCropLots: 0 contradicts the prose (F-51-6) and
 * two mechanic scenarios share one outcome (F-51-7). All three reference seeds
 * are unprofitable (seed 3: -16,597,981 cents), yet all 120 lenses are graded on
 * seed 3 with positive deltas.
 */
const prompt = loadPrompt('testing_prompts/51-lens-seed-reconciler.md');

/** The Integrity desk hosts the lens library on its Lens library tab. */
async function lensLibrary(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Lens library' }).click();
  await expect(office.getByText('Lens library').first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Each lens's recorded `profitable` flag matches a recomputed season on its seed.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    await expect(office.getByText('Seed selector')).toBeVisible();
    // The pass badge and the seed badge never merge.
    await expect(office.getByText(/^(pass|fail)$/).first()).toBeVisible();
    await expect(
      office.getByText(/seed (profitable|loss|not reported)/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-51-3/F-51-5 - the flag verdict compares two recorded values and the Replay verb is disabled ("no lens replay endpoint"), so no season is recomputed on the seed; the published lens entry drops the arm NAV/cash, and the fallback seed 3 (profit -16,597,981 cents) is not disclosed as unprofitable in the lens entries',
    );
    await expect(office.getByText(/recomputed season/i)).toBeVisible();
  });

  test('Only seeds marked profitable in the artifact are graded.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    // The committed artifact records only seed 3, which is profitable.
    await expect(office.getByRole('button', { name: 'Seed 3' })).toBeEnabled();
    await expect(office.getByText(/Only seeds marked profitable/).first()).toBeVisible();
    test.fail(
      true,
      'gap: F-51-5 - the artifact marks every reference seed unprofitable (all three attempts have profitable:false), yet the harness grades fallback seed 3 and the lens entries do not disclose it; the disabled losing-seed path - a seed greyed with "not profitable in the artifact" written under it - is never rendered',
    );
    await expect(
      office.locator('button:disabled', { hasText: /^Seed \d+$/ }).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/not profitable in the artifact/i).first(),
    ).toBeVisible();
  });

  test('Careful/control delta signs match the claimed mechanic.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    // The signed delta keeps its true minus sign.
    await expect(office.getByText(/Delta [+−]\$/).first()).toBeVisible();
    await expect(office.getByText('Careful').first()).toBeVisible();
    await expect(office.getByText('Control').first()).toBeVisible();
    test.fail(
      true,
      'gap: F-51-1 - the artifact publishes no claimed mechanic per lens and the claim ledger has no published claims, so the sign verdict is permanently unsupported; all 120 deltas are positive but 77 lenses share one of 62 arm pairs, so the named seam is not what is priced',
    );
    await expect(office.getByText(/claimed mechanic/i)).toBeVisible();
    await expect(office.getByText(/62 unique|duplicate arm pair/i)).toBeVisible();
  });

  test('Replayed terminal hashes match the published artifact exactly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    // Both recorded terminal hashes are grouped in 8-character blocks.
    await expect(
      office.getByRole('button', { name: 'Copy Careful hash' }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Copy Control hash' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-51-3 - there is no replay route, so the hash verdict is "not replayed": the terminal hashes are only the recorded artifact values and never a recomputed comparison, and the harness never actually compares carefulHash to controlHash even though its prose promises differing hashes',
    );
    await expect(office.getByText(/recomputed hash/i)).toBeVisible();
  });

  test('Every conflicting claim is marked supported or wrong with a cited artifact entry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    await expect(office.getByText('Claim ledger')).toBeVisible();
    await expect(office.getByText('unsupported').first()).toBeVisible();
    test.fail(
      true,
      'gap: no curated document claim is published, so no conflicting claim can be marked supported or wrong and no artifact citation is rendered; the two documents the prompt names are absent from the tree, and the surviving summary "only profitable seeds are graded" is the one claim the artifact contradicts',
    );
    await expect(
      office.getByRole('link', { name: /artifact entry/i }),
    ).toBeVisible();
    await expect(office.getByText(/contradicted/i).first()).toBeVisible();
  });

  test('The seed selector lists every artifact seed, defaults to the recorded one, and disables a non-profitable seed with its reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    await expect(office.getByText('Seed selector')).toBeVisible();
    await expect(office.getByText(/fixture seed/)).toBeVisible();
    test.fail(
      true,
      'gap: F-51-5 - the selector does not mark which seed is the recorded default (the fixture seed is only a status line), and no non-profitable seed exists to render disabled with its reason',
    );
    await expect(office.getByText(/default: seed/i)).toBeVisible();
    await expect(
      office.getByText(/not profitable in the artifact/i).first(),
    ).toBeVisible();
  });

  test('Each replay result stays on the card as a four-row receipt with the artifact line it matched, until the student moves to another lens.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    const replay = office.getByRole('button', { name: 'Replay' }).first();
    await expect(replay).toBeDisabled();
    await expect(replay).toHaveAttribute(
      'title',
      /no lens replay endpoint/i,
    );
    test.fail(
      true,
      'gap: the Replay verb is disabled, so no four-row receipt (flag, sign, hash, claim) with the matched artifact line is ever produced and no "Replay another lens" exists; the verdict rows persist only recorded strings',
    );
    await expect(office.getByText(/replay another lens/i)).toBeVisible();
    await expect(office.getByText(/artifact line/i).first()).toBeVisible();
  });

  test('A missing recorded value reads "not recorded", never zero, and an unsupported claim is never styled as confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    // Unsupported is an outline badge, never the secondary "match" style.
    await expect(office.getByText('unsupported').first()).toBeVisible();
    test.fail(
      true,
      'gap: no missing recorded value is rendered as "not recorded" - the seed badge says "seed not reported" and whole rows with a missing field are dropped silently and uncounted',
    );
    await expect(office.getByText('not recorded').first()).toBeVisible();
    await expect(office.getByText(/skipped \d+ rows?/i)).toBeVisible();
  });

  test('At 360 px the claim ledger does not overflow horizontally; the seed selector and verdict rows are keyboard complete.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the verdict rows are a static list with no keyboard navigation and no live region, and the claim ledger has no claim rows to navigate',
    );
    await expect(
      office.getByRole('table', { name: /verdict rows/i }),
    ).toBeVisible();
  });

  test('A test names each verdict (flag, sign, hash, claim) and fails if a losing seed can be graded.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await lensLibrary(page);
    await expect(office.getByRole('button', { name: 'Replay' }).first()).toBeDisabled();
    test.fail(
      true,
      'gap: F-51-5 - no replay endpoint exists so the four verdicts cannot be produced, and the artifact carries no profitable seed to grade: the harness falls back to seed 3, which loses 16,597,981 cents',
    );
    await expect(
      office.getByText(/verdicts: flag.*sign.*hash.*claim/i),
    ).toBeVisible();
    await expect(office.getByText(/seed 3/).first()).toBeVisible();
  });
});
