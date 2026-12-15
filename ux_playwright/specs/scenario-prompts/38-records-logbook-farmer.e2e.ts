import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Records-and-logbook farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Records desk with a coverage meter, the
 * Due list, the Log composer, the Audit packet preview and the filing
 * calendar; suggestion cards ("3 field work orders have no log entry");
 * journal and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/38-records-logbook-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The due list is truthful and each row has an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Records', exact: true }).first().click();
    const records = page.getByRole('dialog', { name: 'Farm records' });
    await expect(
      records.getByRole('heading', { name: 'Farm records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Records view is a flat id directory with no due list, no countdown and no enabling action per obligation',
    );
    await expect(
      records.getByRole('region', { name: /^Due list$/ }),
    ).toBeVisible();
  });

  test('Filing an entry shows every work order it would clear before it is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Records', exact: true }).first().click();
    const records = page.getByRole('dialog', { name: 'Farm records' });
    await expect(records.getByLabel('Search records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no log composer and no live "this will clear" list of matched work orders before filing',
    );
    await expect(records.getByText(/this will clear/i).first()).toBeVisible();
  });

  test('Every entry shows whether it was filed by the player or automatically.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Records', exact: true }).first().click();
    const records = page.getByRole('dialog', { name: 'Farm records' });
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: entries carry no source chip saying whether the player or the machine filed them',
    );
    await expect(
      records.getByRole('region', { name: /^Entry source$/ }),
    ).toBeVisible();
  });

  test('Late filings post a visible penalty with its source.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the MMP panel shows a charged late-penalty amount, but no source line for the posting and no filing row with an enabling action',
    );
    await expect(office.getByText('Late penalty').first()).toBeVisible();
    await expect(office.getByText(/penalty source/i).first()).toBeVisible();
  });

  test('A verification finding names the missing record and its price.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Records', exact: true }).first().click();
    const records = page.getByRole('dialog', { name: 'Farm records' });
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: no verification findings are shown, so a finding cannot name a missing record or its rework price',
    );
    await expect(
      records.getByRole('region', { name: /^Verification findings$/ }),
    ).toBeVisible();
  });

  test('The audit packet preview distinguishes complete from missing evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Records', exact: true }).first().click();
    const records = page.getByRole('dialog', { name: 'Farm records' });
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no audit packet preview with a completeness count and per-entry source chips',
    );
    await expect(
      records.getByRole('region', { name: /^Audit packet preview$/ }),
    ).toBeVisible();
  });

  test('No raw tool schema key, engine id or JSON appears as a form field label or on the due list; the composer uses named fields and pickers.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Records', exact: true }).first().click();
    const records = page.getByRole('dialog', { name: 'Farm records' });
    await expect(records.getByLabel('Search records')).toBeVisible();
    test.fail(
      true,
      'gap: the Records view is built from raw ids as its primary content, and no composer with named fields and pickers exists',
    );
    await expect(
      records.getByRole('region', { name: /^Log composer$/ }),
    ).toBeVisible();
  });

  test("Every composer field is bounded and labelled, optional fields are marked, and the entry defaults are defensible (today's date, suggested target).", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Records', exact: true }).first().click();
    const records = page.getByRole('dialog', { name: 'Farm records' });
    await expect(records.getByLabel('Record kind')).toBeVisible();
    test.fail(
      true,
      'gap: there is no entry composer, so no field is bounded, marked optional or defaulted to today and a suggested target',
    );
    await expect(
      records.getByRole('region', { name: /^Composer fields$/ }),
    ).toBeVisible();
  });

  test('Coverage, deadline exposure and already-retained entries sit beside the filing choice, and a machine-filed entry is labelled as such.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Records', exact: true }).first().click();
    const records = page.getByRole('dialog', { name: 'Farm records' });
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: no coverage meter, deadline exposure or retained-entry count is shown, and no machine-filed label exists',
    );
    await expect(
      records.getByRole('region', { name: /^Coverage meter$/ }),
    ).toBeVisible();
  });

  test('Filing ends in an in-dialog receipt, and a test names it: filing one entry clears exactly the work orders shown in its match preview.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Records', exact: true }).first().click();
    const records = page.getByRole('dialog', { name: 'Farm records' });
    await expect(records.getByRole('heading', { name: 'Farm records' })).toBeVisible();
    test.fail(
      true,
      'gap: no filing flow exists, so there is no receipt and no match preview to prove that filing clears exactly the shown work orders',
    );
    await expect(
      records.getByRole('region', { name: /^Filing receipt$/ }),
    ).toBeVisible();
  });
});
