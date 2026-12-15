import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Advanced-reproduction farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a Breeding board; the
 * protocol card; the AI countdown card; the embryo-transfer sheet; the alerts
 * strip; the calving handoff card; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/70-advanced-reproduction-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Only one incomplete protocol can exist per herd, and the card says so before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no protocol card on the breeding board, so the one-protocol-per-herd rule is never stated before booking',
    );
    await expect(
      office.getByRole('region', { name: /protocol card/i }),
    ).toBeVisible();
  });

  test('The AI date is shown exactly, and resolution is never implied to happen the next Night.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no AI countdown card exists on the breeding board, so the exact resolution day is never shown',
    );
    await expect(
      office.getByRole('region', { name: /AI countdown/i }),
    ).toBeVisible();
  });

  test('A failed AI offers a repeat and a check, and the failure is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no alerts strip, so a failed AI offers neither a repeat nor a check and its failure is not explained',
    );
    await expect(
      office.getByRole('button', { name: /book again/i }),
    ).toBeVisible();
  });

  test('Embryo transfer restricts donors and recipients to valid owned herds and records on both.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no embryo-transfer sheet with donor and recipient pickers, and no transfer record is shown on both herds',
    );
    await expect(
      office.getByRole('region', { name: /transfer sheet/i }),
    ).toBeVisible();
  });

  test('An assisted conception reaches calving through the same birth record exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no calving handoff card or birth record tied to an assisted conception',
    );
    await expect(
      office.getByRole('region', { name: /calving/i }),
    ).toBeVisible();
  });

  test('A year-end protocol that cannot resolve inside the year is labelled as such.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no protocol option exists to be disabled with "will resolve after the year ends" near the horizon',
    );
    await expect(
      office.getByText(/resolve after the year ends/i),
    ).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no reproduction season summary, so technical support and economic viability are never separated',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or herd id appears on the protocol or transfer sheets; every herd is chosen from a labelled picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there are no protocol or transfer sheets; reproduction protocols only exist as raw action-dialog verbs',
    );
    await expect(
      office.getByRole('button', { name: /protocol/i }),
    ).toBeVisible();
  });

  test('Each protocol option shows its interval, AI day and fee, and a disabled option carries its visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no protocol card with ovsynch/presynch/co_synch options showing interval, AI day and fee',
    );
    await expect(
      office.getByRole('radio', { name: /ovsynch/i }),
    ).toBeVisible();
  });

  test('The AI day is exact, the chance band is labelled "(estimate)", and an unpublished band reads "not published", never 0%.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no AI countdown or chance band exists, so there is no "(estimate)" label and no "not published" band state',
    );
    await expect(office.getByText(/\(estimate\)/i)).toBeVisible();
  });

  test('The confirm step shows fee, date or pair, the one-protocol rule and the chance before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no protocol booking or transfer confirm step, and no in-dialog receipt for it',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px both sheets have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the breeding board.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there are no protocol or transfer sheets to measure at 360 px, axe-scan, or close with Escape back to a breeding board',
    );
    await office.getByRole('button', { name: /protocol/i }).first().click();
  });
});
