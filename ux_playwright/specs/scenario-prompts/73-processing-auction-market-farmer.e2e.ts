import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Processing-and-auction-market farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a "Sale line" header
 * (ready head, gate clocks, processor capacity, auction day), the herd strip,
 * the outlet comparison card, the movement certificate drawer and the
 * settlement tray; the Barn view for herd detail.
 */
const prompt = loadPrompt('scenario-prompts/73-processing-auction-market-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every pen shows withdrawal, quarantine and standstill clocks with days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Market desk has no herd strip or pen badges, so withdrawal, quarantine and standstill clocks are never shown per pen',
    );
    await expect(
      office.getByRole('region', { name: /herd strip/i }),
    ).toBeVisible();
  });

  test('The outlet comparison shows species-specific price and the full fee breakdown for processor and auction, with cash-today versus receivable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet comparison card, so species price, fee breakdowns and cash-today versus receivable are never shown together',
    );
    await expect(
      office.getByRole('region', { name: /outlet comparison/i }),
    ).toBeVisible();
  });

  test('Processor slot capacity is finite and visible, and a full day offers a next-day alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: processor slot capacity by day is not published on the Market desk, so a full day cannot offer a next-day alternative',
    );
    await expect(office.getByText(/slots left|capacity left/i)).toBeVisible();
  });

  test('The same gate blocks the same pen across every outlet, and a blocked sale consumes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet card or pen, so the shared gate cannot be compared across outlets or shown to consume nothing',
    );
    await expect(
      office.getByRole('region', { name: /outlet/i }),
    ).toBeVisible();
  });

  test('Weight advice is labeled advisory and cannot create a price or bypass a gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no weight-advice readout on the outlet card, advisory or otherwise',
    );
    await expect(office.getByText(/advisory/i)).toBeVisible();
  });

  test('Auction gavel, fees and net appear on one receipt, and processor receivables clear once on their date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no auction gavel receipt and no processor receivable ledger, so neither can be shown to settle once',
    );
    await expect(office.getByText(/gavel/i)).toBeVisible();
  });

  test('The exit recap counts head and net by outlet and shows NAV without double counting herds, lots and receivables.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no season exit recap by outlet, and no NAV breakdown that proves herds, lots and receivables are counted once',
    );
    await expect(
      office.getByRole('region', { name: /exit recap/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON, gate code or auction code appears on the outlet card or receipt; pens, outlets and days are labelled choices.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet card or receipt, so the absence of gate/auction codes and the labelled pen/outlet/day choices cannot be checked',
    );
    await expect(
      office.getByRole('combobox', { name: /outlet/i }),
    ).toBeVisible();
  });

  test('Head is a bounded whole number with its unit and default, capped by the transport welfare limit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet head stepper, unit, default or transport welfare limit on the Market desk',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('A full processor day is disabled with "full" and the next open day named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no processor pickup day list, so no day can be disabled as "full" with the next open day named',
    );
    await expect(office.getByText(/^full$|full · next/i)).toBeVisible();
  });

  test('The review shows both nets, the gates and the pickup or auction day before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet review stage showing both nets, the gates and the pickup or auction day, and no in-dialog receipt',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px the comparison has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the pen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet comparison or pen row to measure at 360 px, axe-scan, or close with Escape and focus return',
    );
    await office.getByRole('button', { name: /pen|outlet/i }).first().click();
  });
});
