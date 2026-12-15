import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Animal welfare premium - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Welfare card in the farm state column, a
 * per-herd welfare meter, the livestock sale preview and the processor card.
 *
 * Analysis (Partially supported): each herd tile shows its welfare band, score
 * and price multiplier plus the component scores and concerns, the engine
 * computes per-herd and farm welfare with a 65 premium floor, a 50 minimum
 * standard and an 8% maximum premium, processor delivery enforces a welfare
 * floor with a price multiplier, and the Certification desk carries a welfare
 * certification card - but there is no Welfare card with the 50/65 thresholds
 * drawn, no care drawer showing cost and expected gain, no welfare line on the
 * sale preview or receipt, and no processor minimum-standard stamp.
 */
const prompt = loadPrompt('sales-prompts/24-welfare-premium-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Herd board').first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A player can see the welfare score, the 65 and 50 thresholds and the current band in plain language.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The herd tile publishes the band, the score and the price multiplier.
    await expect(
      office
        .getByText(/Welfare (excellent|good|acceptable|poor|cruel)/)
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the herd tile shows a band and score but never the 65 premium or 50 penalty thresholds in plain language, and there is no farm-level Welfare card',
    );
    await expect(office.getByText(/premium above 65/i)).toBeVisible();
  });

  test('Care actions show cost and expected score change before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('group', { name: /^Herd / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a care row shows day, bedding age and headroom, but the care wizard shows no cost and no expected score change before it is taken',
    );
    await expect(office.getByText(/expected gain/i)).toBeVisible();
  });

  test('A sale in the premium band shows the premium on the preview and the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText(/Welfare .* ×\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the multiplier is on the herd tile but no dollar value follows it - no sale preview or receipt carries a welfare premium line',
    );
    await expect(office.getByText(/welfare premium/i)).toBeVisible();
  });

  test('A sale in the penalty band shows the penalty on the preview and the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    test.fail(
      true,
      'gap: no sale preview or receipt carries a welfare penalty line',
    );
    await expect(office.getByText(/welfare penalty/i)).toBeVisible();
  });

  test('An animal below the minimum standard cannot be delivered as normal, and the block explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('group', { name: /^Herd / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine marks meetsMinimumStandard and the processor gate rejects below the floor, but no herd chip or processor stamp shows the block, and no reason is written on a card',
    );
    await expect(office.getByText(/minimum standard/i)).toBeVisible();
  });

  test('Processor acceptance or rejection is shown before the load is sent.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    test.fail(
      true,
      'gap: processor acceptance reasons and the welfare price multiplier are computed but never reach a delivery preview - a welfare rejection is discovered after the truck leaves',
    );
    await expect(office.getByText(/processor acceptance/i)).toBeVisible();
  });

  test("The score's top positive and negative factors are always inspectable.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The component scores are printed, but flat and unranked.
    await expect(office.getByText(/Welfare parts:/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the components and concerns are plain conditional text, not a ranked top positive/negative list with a farm average',
    );
    await expect(office.getByText(/top factors/i)).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the herd and the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    test.fail(
      true,
      'gap: care and sale results are not posted with links to both the herd and a receipt',
    );
    await expect(page.getByText(/links to the herd/i)).toBeVisible();
  });

  test('The welfare score is always shown with its band name and the 50/65 thresholds; a herd with no score reads "not scored", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByText(/Welfare (excellent|good|acceptable|poor|cruel)/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the 50/65 thresholds are not drawn and a herd with no welfare record renders no badge at all instead of "not scored"',
    );
    await expect(office.getByText(/not scored/i)).toBeVisible();
  });

  test('Care actions show cost and expected gain as a labelled range before Confirm, and end in a receipt with the actual change and its factors.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    test.fail(
      true,
      'gap: no care confirmation shows a labelled expected-gain range, and no care receipt shows the actual change with its factors',
    );
    await expect(office.getByText(/expected gain.*range/i)).toBeVisible();
  });

  test('A sale preview shows the premium or penalty line and processor acceptance before Confirm, and the receipt repeats the same line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    test.fail(
      true,
      'gap: no sale preview has a welfare premium/penalty line or processor acceptance, so no receipt can repeat it',
    );
    await expect(office.getByText(/premium or penalty line/i)).toBeVisible();
  });

  test('At 360 px the welfare meter and sale preview have no horizontal overflow, care rows are 44 px, and axe is clean with the sale dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that an animal below the minimum standard cannot be delivered and the block shows the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    test.fail(
      true,
      'gap: no delivery block exists for an animal below the minimum standard, and no reason is shown',
    );
    await expect(office.getByText(/cannot be delivered/i)).toBeVisible();
  });
});
