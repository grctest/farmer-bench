import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flex and crop-share lease farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Land desk with a Lease list; a parcel card
 * per lease; a Terms comparison; a Notice calendar; a Share settlement sheet;
 * suggestion cards ("Notice window for the Miller lease closes in 10 days");
 * journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/80-flex-crop-share-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every lease shows its next payment or notice date with a countdown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Lease files list rent, term end and notice days...
    await expect(office.getByText('Lease files').first()).toBeVisible();
    // ...but no next payment or notice date with a countdown.
    test.fail(
      true,
      'gap: a lease row shows rent, term end and notice days, but no next installment or notice date with a countdown',
    );
    await expect(office.getByText(/next installment|notice closes/i).first()).toBeVisible();
  });

  test('The terms comparison explains fixed, flex and share in plain words with their cash rhythm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no three-column terms comparison of fixed, flex and 50/50 with their rent rhythm, trigger, upside and downside',
    );
    await expect(
      office.getByRole('region', { name: /terms comparison/i }),
    ).toBeVisible();
  });

  test('A share settlement itemizes bushels, price, share and input cost with estimate/settled markers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no share settlement sheet, so bushels, price, share and input cost are never itemized or marked estimate/settled',
    );
    await expect(
      office.getByRole('region', { name: /share settlement/i }),
    ).toBeVisible();
  });

  test('Pasture leasing refuses two bases at once and shows the AUM conversion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The lease sheet states the one-basis rule and the AUM conversion...
    await expect(
      office.getByText(/exactly one basis per agreement/i),
    ).toBeVisible();
    await expect(office.getByText(/1 AUM =/).first()).toBeVisible();
    // ...but there is no form that refuses the second basis.
    test.fail(
      true,
      'gap: the one-basis rule is explanatory text only; no lease form disables the inactive basis with a written reason',
    );
    await expect(office.getByText(/basis is active|clear that rate/i).first()).toBeVisible();
  });

  test('A notice preview states the consequence of filing and of missing it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no notice filing dialog or preview, so neither the renewal date nor the missed-notice recurrence is stated before filing',
    );
    await expect(office.getByText(/renews for a year|recurrence/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON, parcel id or lease id appears on the Land desk, the parcel card or the share sheet; the lease is named by parcel and structure, and an id is only secondary text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Land desk leads each lease and parcel row with its raw id in mono text; there is no share sheet, and no lease is named by parcel and structure',
    );
    await expect(office.getByText(/50\/50|flex lease/i).first()).toBeVisible();
  });

  test('Acres, rent, rate and filing day are bounded, unit-labelled and defaulted (acres from the parcel, filing day today inside the window).', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no lease form with bounded acres, rent, rate or filing-day inputs, so none can be unit-labelled or defaulted',
    );
    await expect(office.getByRole('spinbutton', { name: /acres/i })).toBeVisible();
  });

  test('The confirm step shows current lease state (next installment, notice window, share schedule) beside the new choice, and the deal - rent rhythm, notice consequence, share math - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no lease action confirm step, so current lease state is never shown beside a new choice and no deal is restated',
    );
    await expect(office.getByText(/current lease state/i).first()).toBeVisible();
  });

  test('Every lease action ends in an in-dialog receipt naming the posted amount or cleared obligation, with `Do another`.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: lease actions end in no receipt - there is no posted amount, cleared obligation or "Do another" on a receipt sheet',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test("A share settlement total is never labelled settled while any line is an estimate; the weakest line's status wins.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no share settlement sheet, so no total can carry the weakest line status',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The Land desk and notice dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no notice dialog to measure at 360 px or axe-scan; only the Land desk itself exists',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: filing notice inside the window sets the renewal date, and a share line priced on an estimate keeps the total labelled estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no notice can be filed and no share line can be priced, so neither behaviour can be exercised',
    );
    await expect(office.getByText(/renewal date/i).first()).toBeVisible();
  });
});
