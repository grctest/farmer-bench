import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Movement-certificate farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Programs desk with a Movement log; the
 * Certificate card; the Arrival checklist; the Standstill banner; the
 * Chain-audit panel; the sale ticket; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/74-movement-certificate-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The movement log is paged with an explicit cursor and a count, and shows certificates.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Movement log on the Programs desk, so it can have no cursor, count or certificate column',
    );
    await expect(
      office.getByRole('region', { name: /movement log/i }),
    ).toBeVisible();
  });

  test('A movement action both records the movement and issues its certificate, and the UI says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement action on the Programs desk, so nothing records a movement together with its certificate',
    );
    await expect(
      office.getByRole('button', { name: /log a movement/i }),
    ).toBeVisible();
  });

  test('A standstill is visible before any move or sale it blocks, with the release day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Standstill banner with a release day on the Programs desk; a standstill only surfaces as a sale-block sentence',
    );
    await expect(
      office.getByRole('region', { name: /standstill/i }),
    ).toBeVisible();
  });

  test('The six-day arrival standstill and the purchase-record requirement are state-derived and identical at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Arrival checklist, so the six-day standstill and purchase-record requirement are not shown per outlet',
    );
    await expect(
      office.getByRole('region', { name: /arrival checklist/i }),
    ).toBeVisible();
  });

  test('A disease order blocks movement and sales, and rejection is non-destructive.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no disease order or standstill banner exists to block a movement, and there is no movement form to reject non-destructively',
    );
    await expect(
      office.getByRole('button', { name: /report a disease/i }),
    ).toBeVisible();
  });

  test('The chain-audit panel states whether any movement was actually sampled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Chain-audit panel stating what evidence exists or whether a movement was sampled',
    );
    await expect(
      office.getByRole('region', { name: /chain audit/i }),
    ).toBeVisible();
  });

  test('A retention cap is disclosed where it could drop a needed certificate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no certificate history or retention cap is disclosed anywhere on the Programs desk',
    );
    await expect(office.getByText(/retention/i)).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Programs desk has no movement-compliance season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or premises id is the only label on the movement card; premises are chosen from a named picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement card or premises picker on the Programs desk',
    );
    await expect(
      office.getByRole('combobox', { name: /premises/i }),
    ).toBeVisible();
  });

  test('Head is a bounded whole number with its unit and default, and the remaining herd head is shown beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement head stepper with a unit, default or remaining head beside it',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('A missing certificate reads "not published", never "none", and the unreported option is worded as a violation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no certificate row or unreported checkbox exists, so neither the "not published" state nor the violation wording can be checked',
    );
    await expect(office.getByText(/not published/i)).toBeVisible();
  });

  test('The review shows the movement record, destination, certificate and standstill before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement review stage or in-dialog receipt restating the record, destination, certificate and standstill',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px the log and card have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the log row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement log or card to measure at 360 px, axe-scan, or close with Escape back to a log row',
    );
    await office.getByRole('button', { name: /movement/i }).first().click();
  });
});
