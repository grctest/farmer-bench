import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Breeding and genetics farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card and a Genetics screen with
 * Herd, Mating plan, Breeding, Protocols, Ledger and Cull tabs; a sire/dam
 * comparison card; a pregnancy timeline; suggestion cards ("Bull 12 improves
 * growth +3.2 with 1.8% inbreeding"); journal lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/47-breeding-genetics-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A pairing shows both index and inbreeding, and an over-ceiling pairing is rejected with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no mating plan, so no pairing is shown with an index or an inbreeding value and none can be rejected against a ceiling',
    );
    await expect(office.getByText(/inbreeding/i)).toBeVisible();
  });

  test('The breeding window and gestation are visible with units.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the herd page has a reproduction timeline, but no breeding window or gestation length with its day units is shown',
    );
    await expect(office.getByText(/gestation/i)).toBeVisible();
  });

  test('A sync protocol shows its schedule, cost and pending AI date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Protocols tab or protocol card - no schedule, cost or pending timed-AI date is displayed',
    );
    await expect(office.getByRole('tab', { name: 'Protocols' })).toBeVisible();
  });

  test('An embryo transfer records donor and recipient and stamps the donor genetics.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no embryo-transfer record exists on the desk; donor and recipient genetics are never recorded or stamped',
    );
    await expect(office.getByText(/embryo transfer/i)).toBeVisible();
  });

  test('The genetics ledger is paged, capped and free of duplicates.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no genetics ledger at all - no paging, no cap indicator and no cursor to keep stable',
    );
    await expect(office.getByText(/genetics ledger/i)).toBeVisible();
  });

  test('A cull shows the state-derived value and the outlet gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cull tab or cull value card; a cull quote only appears as a linked record row when one exists',
    );
    await expect(office.getByRole('region', { name: 'Cull list' })).toBeVisible();
  });

  test('The recap separates one-year economics from multi-year genetic potential.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no genetics recap exists - the season recap has no genetic-gain line, one-year or multi-year',
    );
    await expect(office.getByText(/multi-year/i)).toBeVisible();
  });

  test("Sire, dam, protocol and semen are pickers from the herd's own lists; no raw animal id or tool name appears on the Genetics screen.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // The herd board addresses the herd by raw id ("Herd H-001").
    await expect(
      office.getByRole('group', { name: 'Herd H-001' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Genetics screen, and herd records are addressed by raw engine id (H-001) rather than a labelled sire/dam/semen picker',
    );
    await expect(
      office.getByRole('combobox', { name: /sire/i }),
    ).toBeVisible();
  });

  test('Index weights are bounded, unit-labelled and defaulted, and their sum is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no selection-index control with bounded, labelled weights or a visible sum',
    );
    await expect(
      office.getByRole('slider', { name: /index weight/i }),
    ).toBeVisible();
  });

  test('A pairing shows index and inbreeding together, and an over-ceiling pairing is disabled with the ceiling, the value in words and alternative sires.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no pairing row exists, so the ceiling, the value in words and the alternative sires are never shown',
    );
    await expect(office.getByText(/over the .* ceiling/i)).toBeVisible();
  });

  test('The ledger states rows shown out of total and keeps a stable cursor across pages.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no paged ledger, so no "showing N of M animals" line and no cursor exists',
    );
    await expect(
      office.getByText(/showing \d+ of \d+ animals/i),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names that a conception is shown as a probability, not a birth.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no conception event is shown at all, so its probability wording cannot be named',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/conception.*probab|probab.*conception/i),
    ).toBeVisible();
  });
});
