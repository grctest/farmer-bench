import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Lens-seed reconciler - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Lens library on the Evidence desk. Each
 * lens is a card with its seed, profitable flag, careful/control delta and
 * terminal hash, plus a "replay" verb and a claim badge showing which doc
 * sentence it supports or contradicts. A reconciliation panel lists the
 * conflicting claims side by side with the artifact entry that settles each.
 */
const prompt = loadPrompt('testing_prompts/51-lens-seed-reconciler.md');

/** The Integrity desk hosts the lens library on its Lens library tab. */
async function openLensLibrary(page: Page) {
  await startFarm(page);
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
    const office = await openLensLibrary(page);
    await expect(office.getByText('Seed selector')).toBeVisible();
    test.fail(
      true,
      'gap: the lens Replay verb is disabled ("no lens replay endpoint"), so no season is recomputed and the recorded profitable flag has nothing to match',
    );
    await expect(office.getByText(/recomputed season/i)).toBeVisible();
  });

  test('Only seeds marked profitable in the artifact are graded.', async ({
    page,
  }) => {
    const office = await openLensLibrary(page);
    await expect(
      office.getByText(/Only seeds marked profitable in the artifact are graded/),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: 'Seed 3' })).toBeEnabled();
    test.fail(
      true,
      'gap: the committed artifact records only seed 3, which is profitable, so the disabled losing-seed path is never rendered',
    );
    await expect(
      office.locator('button:disabled', { hasText: /^Seed \d+$/ }).first(),
    ).toBeVisible();
  });

  test('Careful/control delta signs match the claimed mechanic.', async ({
    page,
  }) => {
    const office = await openLensLibrary(page);
    await expect(office.getByText(/Delta [+−]\$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the artifact publishes no claimed mechanic per lens and the claim ledger has no published claims, so the delta sign cannot be checked against a claim',
    );
    await expect(office.getByText(/claimed mechanic/i)).toBeVisible();
  });

  test('Replayed terminal hashes match the published artifact exactly.', async ({
    page,
  }) => {
    const office = await openLensLibrary(page);
    await expect(office.getByText('Careful').first()).toBeVisible();
    await expect(office.getByText('Control').first()).toBeVisible();
    test.fail(
      true,
      'gap: no replay can run, so the terminal hashes are only the recorded artifact values and are never compared with recomputed ones',
    );
    await expect(office.getByText(/recomputed hash/i)).toBeVisible();
  });

  test('Every conflicting claim is marked supported or wrong with a cited artifact entry.', async ({
    page,
  }) => {
    const office = await openLensLibrary(page);
    await expect(office.getByText('Claim ledger')).toBeVisible();
    await expect(office.getByText('unsupported').first()).toBeVisible();
    test.fail(
      true,
      'gap: no curated document claim is published, so no conflicting claim can be marked supported or wrong and no artifact citation is rendered',
    );
    await expect(office.getByRole('link', { name: /artifact entry/i })).toBeVisible();
  });

  test('The seed selector lists every artifact seed, defaults to the recorded one, and disables a non-profitable seed with its reason in text.', async ({
    page,
  }) => {
    const office = await openLensLibrary(page);
    await expect(office.getByText('Seed selector')).toBeVisible();
    await expect(office.getByText(/fixture seed/i)).toBeVisible();
    test.fail(
      true,
      'gap: the selector does not mark which seed is the recorded default (the fixture seed is only a status line), and no non-profitable seed exists to render disabled with a reason',
    );
    await expect(office.getByText(/default: seed/i)).toBeVisible();
  });

  test('Each replay result stays on the card as a four-row receipt with the artifact line it matched, until the student moves to another lens.', async ({
    page,
  }) => {
    const office = await openLensLibrary(page);
    await expect(office.getByRole('button', { name: 'Replay' }).first()).toBeDisabled();
    test.fail(
      true,
      'gap: the Replay verb is disabled, so no four-row receipt (flag, sign, hash, claim) with the matched artifact line is ever produced',
    );
    await expect(office.getByText(/replay another lens/i)).toBeVisible();
  });

  test('A missing recorded value reads "not recorded", never zero, and an unsupported claim is never styled as confirmed.', async ({
    page,
  }) => {
    const office = await openLensLibrary(page);
    await expect(
      office.getByText(/every lens is unsupported|unsupported/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no missing recorded value is rendered at all, so the "not recorded" wording does not exist',
    );
    await expect(office.getByText('not recorded').first()).toBeVisible();
  });

  test('At 360 px the claim ledger does not overflow horizontally; the seed selector and verdict rows are keyboard complete.', async ({
    page,
  }) => {
    const office = await openLensLibrary(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText('Claim ledger')).toBeVisible();
    test.fail(
      true,
      'gap: the verdict rows are a static list with no keyboard navigation, and the claim ledger has no claim rows to navigate',
    );
    await expect(
      office.getByRole('table', { name: /verdict rows/i }),
    ).toBeVisible();
  });

  test('A test names each verdict (flag, sign, hash, claim) and fails if a losing seed can be graded.', async ({
    page,
  }) => {
    const office = await openLensLibrary(page);
    await expect(office.getByRole('button', { name: 'Replay' }).first()).toBeDisabled();
    test.fail(
      true,
      'gap: no replay endpoint exists so the four verdicts cannot be produced, and the artifact carries no losing seed whose grading could be attempted',
    );
    await expect(office.getByText(/verdicts: flag.*sign.*hash.*claim/i)).toBeVisible();
  });
});
