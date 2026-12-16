import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Barley (spring) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the spring plan board, the protein gauge
 * during grain fill, the heading spray card, the Harvest banner and the Market
 * desk's malting/feed split.
 *
 * Analysis (Partially supported): the engine grades malting versus feed on
 * protein, moisture, germination and DON, pays a 150 ¢/bu malting premium,
 * applies a 48 lb/bu test weight and a 15% severe gate, and even publishes a
 * projected protein number on the field read, but the dashboard shows none of
 * the malting gates or the premium, the guide is a bare seed-rate row, and the
 * protein gauge the prompt centres on does not exist.
 *
 * Results (prompt_results/entity-readiness/crops/barley): partially functional;
 * findings 1 high, 4 medium, 4 low - malting moisture is judged on field harvest
 * moisture and never restored after drying (BAR-01), germination comes from the
 * planted seed lot (BAR-02), protein is recorded only by in-season N passes
 * (BAR-03), the test-weight grading floor is 46 rather than 48 (BAR-04) and the
 * 43 C malting drying ceiling is not enforced (BAR-05).
 */
const prompt = loadPrompt('plan-prompt/crops-11-barley.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can list the four malting gates after one season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop guide' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the guide is a bare seed-rate row - no malting gate, premium or feed floor is rendered anywhere. The four engine gates are protein 9-12.5%, moisture <= 13.5%, germination >= 95% and cumulative quality >= 0.75 (DON >= 50 rejects); BAR-08 notes the plan still quotes 11.5-13.5% protein against the authoritative 9-12.5% band',
    );
    await expect(office.getByText(/germination/i).first()).toBeVisible();
  });

  test('The protein gauge visibly responds to the nitrogen rate before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The desk explicitly points at the field read instead of showing it.
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: projected protein is published on the field read and dropped by the dashboard - the crop desk even says protein is "on the barley field read, not this view". Protein is computed as 9.5 + (effective N - 60) x 0.022 and BAR-03 records it only when an in-season N pass hit a standing barley stand',
    );
    await expect(office.getByText(/protein/i).first()).toBeVisible();
  });

  test('A DON event is explained and changes the lot\'s grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: DON is stamped on the lot at settlement and can force feed, but no heading-weather card or spray-benefit preview exists and the lot reason is never explained. Fusarium head blight already has a leaf-wetness profile for barley, a heading spray window and a harvest timing adjustment',
    );
    await expect(office.getByText(/DON/).first()).toBeVisible();
  });

  test('Storage time visibly threatens the malting premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: germination decay is computed and then redacted by the saleable-lot whitelist - no premium-at-risk meter in days or dollars exists. Storage-sensitive barley ages at 1.5x and germination decays per 30 stored days',
    );
    await expect(office.getByText(/premium at risk/i).first()).toBeVisible();
  });

  test('Feed and malting channels show their grade reason and net price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await office.getByRole('button', { name: 'Market', exact: true }).click();
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the price board lists quotes with units but no malting-versus-feed split and no per-lot grade reason sentence. The engine pays a 150c/bu malting premium, docks feed 12%, and BAR-01 keeps a malting label from ever being restored after drying',
    );
    await expect(office.getByText(/malting premium/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on a player surface; grades read as words ("feed: protein 13.1% above the malting band").', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: lot ids appear in mono as primary labels and no grade is explained in words like "feed: protein 13.1% above the malting band"',
    );
    await plainLanguage(page);
    await expect(officeGrade(page)).toBeVisible();
  });

  test('The N rate is bounded, unit-labelled (lb/ac) and defaulted, and the protein outcome is marked as an estimate until graded.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fertilize form has a rate and a growth stage but no bound, no malting-band default and no protein outcome at all; get_malting_n_guidance already publishes the response surface and in-band rate range but is never surfaced',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The planner shows current protein, N applied and cash after beside the rate, and the N plan ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no protein plan exists - the N planner has MRTN and credits but no protein lever, and the fertilize receipt is generic',
    );
    await expect(office.getByText(/N applied/i).first()).toBeVisible();
  });

  test('The malting route is disabled with a visible reason when a gate fails or a test is missing ("not tested", never a pass).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await office.getByRole('button', { name: 'Market', exact: true }).click();
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no malting route control exists, and an untested germination gate is indistinguishable from a pass because it never reaches the saleable lot (BAR-02 also sources germination from the planted seed lot, not the harvested grain).',
    );
    await expect(office.getByText(/not tested/i).first()).toBeVisible();
  });

  test('The gauge and checklist are axe-clean, keyboard complete, and fit 360 px with 44 px controls.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no protein gauge or four-gate checklist; only the crop desk could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('list', { name: /malting gates/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: raising N past the band shows the overshoot warning and the feed fallback before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pre-commit overshoot warning exists, and the feed fallback is not offered beside the malting premium',
    );
    await expect(office.getByText(/overshoot/i).first()).toBeVisible();
  });
});

/** The grade-reason sentence the malting split should read as words. */
function officeGrade(page: Page) {
  return page
    .getByRole('dialog', { name: 'Farm office' })
    .getByText(/feed: protein/i);
}
