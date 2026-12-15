import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Species-chore steward farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a Chore board; the
 * Species card per herd; the brooder and litter panels; the egg basket; the
 * guardian-dog walk card; the predation opt-in; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/76-species-chore-steward-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every eligible species can be registered for free, and a repeat registration is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Animals desk is open...
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    // ...but nothing registers an eligible species or explains a repeat.
    test.fail(
      true,
      'gap: the Species chores card has no register action, no fee line and no "already registered" message',
    );
    await expect(office.getByText(/already registered/i).first()).toBeVisible();
  });

  test('Each chore shows its interval, next due day, cost and effect before it is done.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a chore row shows only severity, a message and a due day - never its interval, cost or effect before it is done',
    );
    await expect(office.getByText(/interval/i).first()).toBeVisible();
  });

  test('A duplicate same-day chore is rejected without a charge.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no chore can be performed from the card, so a duplicate same-day call is never rejected with its next day and no charge',
    );
    await expect(office.getByText(/not due yet|next in \d+ day/i).first()).toBeVisible();
  });

  test('A chore that only records a stamp is labelled record-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: chore rows never say what consumes their stamp, so a record-only chore is not labelled as one',
    );
    await expect(office.getByText(/record.only/i).first()).toBeVisible();
  });

  test('Missed chores produce an observable notice and any neglect penalty on both owner-run and crewed farms.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: missed chores have no notice and no neglect penalty readout, and nothing distinguishes an owner-run farm from a crewed one',
    );
    await expect(office.getByText(/neglect penalty/i).first()).toBeVisible();
  });

  test('The guardian-dog walk and predation management are shown as separate effects on risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no guardian-dog walk card and no predation opt-in, so the walk and management are never shown as separate effects on risk',
    );
    await expect(
      office.getByRole('region', { name: 'Protection' }),
    ).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no chore season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or species id appears on the chore board; herds are chosen from a labelled picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    // The chore board has no way to choose a herd.
    test.fail(
      true,
      'gap: the chore board has no herd picker - chores are listed as a flat projection and the desk has no labelled herd choice',
    );
    await expect(office.getByRole('combobox', { name: /herd/i })).toBeVisible();
  });

  test('Brooder warmth is bounded, unit-labelled and defaulted inside the safe band, with the current temperature beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Lifecycle' }).click();
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no brooder panel with a bounded warmth control in C, a marked safe band, a default inside it or a current temperature',
    );
    await expect(
      office.getByRole('spinbutton', { name: /°c|temperature|warmth/i }),
    ).toBeVisible();
  });

  test('A not-due or already-registered action is disabled with its reason and next day on its face.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the chore row button is never disabled with "not due" or "already registered", and shows no next due day on its face',
    );
    await expect(office.getByText(/next due/i).first()).toBeVisible();
  });

  test('The review shows cost, labour, interval reset and effect before commitment, and each chore ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no chore review stage and no in-dialog receipt restating cost, labour, interval reset and effect',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
  });

  test('At 360 px the board has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the chore row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no chore row dialog to open and close - the board has no focusable chore action - so Escape cannot return focus to a chore row',
    );
    await expect(
      office.getByRole('region', { name: /chore board/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
