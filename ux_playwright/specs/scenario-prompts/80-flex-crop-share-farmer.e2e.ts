import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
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
 *
 * Analysis (Partially supported): the engine already models fixed, flex,
 * crop-share and grazing structures with installments, notice windows, a 5%
 * missed-notice rent uplift and auction reserves, and the Land desk lists
 * parcels, lease files and deadlines with a guided renewal wizard; but there
 * is no terms comparison, notice calendar or share settlement sheet, the
 * create_lease and settle_crop_share tools are absent from the dashboard
 * action catalog, and the pasture lease form exposes both rent bases at once.
 *
 * Results (prompt_results/agent-readiness-v6/flex-crop-share-farmer):
 * partially functional; findings 0 critical, 1 high, 2 medium, 3 low - a lease
 * created after an installment day never pays that installment (FL-1),
 * renegotiations have no per-lease/year guard (FL-2), the payable wall
 * misstates crop-share and flex obligations (FL-5), the renegotiation id is
 * length-based (FL-3), notice identity is written twice (FL-4) and lease_pasture
 * discards caller values silently (FL-6); the prior notice-key, id-reuse, flex
 * and shortfall findings are not reproduced.
 */
const prompt = loadPrompt('scenario-prompts/80-flex-crop-share-farmer.md');

/** The farm office with the Land desk open. */
async function landDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Land');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every lease shows its next payment or notice date with a countdown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // Lease files list rent, term end and notice days...
    await expect(office.getByText('Lease files').first()).toBeVisible();
    // ...but no next payment or notice date with a countdown.
    test.fail(
      true,
      'gap: FL-1 (High) - a lease row is a badge strip (acres, rent, term end, notice days) with no next installment date or amount, no countdown chip and no share schedule; get_lease_status hides past-due installments (unpaid only when day >= today), so a lease created after day 1 or 215 never pays that installment',
    );
    await expect(
      office.getByText(/next installment|notice closes/i).first(),
    ).toBeVisible();
  });

  test('The terms comparison explains fixed, flex and share in plain words with their cash rhythm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine models fixed, flex, crop_share and grazing structures, but there is no three-column terms comparison of fixed, flex and 50/50 with rent rhythm, trigger, upside and downside - the renewal wizard offers term years only',
    );
    await expect(
      office.getByRole('region', { name: /terms comparison/i }),
    ).toBeVisible();
  });

  test('A share settlement itemizes bushels, price, share and input cost with estimate/settled markers.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: FL-5 (Medium) - settle_crop_share has no dashboard action, so there is no share settlement sheet and bushels, price, share and input cost are never itemized or marked estimate/settled; the payable wall also shows the gross revenue for crop-share (landlord gets half) and base rent for flex',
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
    // ...but the form offers both fields and the engine silently honours AUM.
    test.fail(
      true,
      'gap: FL-6 (Low) - the engine refuses both bases with VALIDATION_ERROR ("price by acres or by AUM, not both") and converts at 1 AUM = 1 acre, but the one-basis rule is explanatory text only: the form exposes per-acre and per-AUM inputs together, no form disables the inactive basis with a written reason, and superseded caller values are discarded without an ignoredArgs echo',
    );
    await expect(
      office.getByText(/basis is active|clear that rate/i).first(),
    ).toBeVisible();
  });

  test('A notice preview states the consequence of filing and of missing it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no notice filing dialog or preview - the Land desk shows only a flat deadline list, with no renewal date for filing and no recurrence explanation for a miss (notice day is 185; a timely notice is filedDay <= noticeDay, the caller filedDay is ignored, and a miss auto-renews with a 5% rent uplift)',
    );
    await expect(
      office.getByText(/renews for a year|recurrence/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON, parcel id or lease id appears on the Land desk, the parcel card or the share sheet; the lease is named by parcel and structure, and an id is only secondary text.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Land desk leads each lease and parcel row with its raw id in mono text (LEASE-... and parcel ids); there is no share sheet, and no lease is named by parcel and structure with the id as secondary text',
    );
    await expect(office.getByText(/50\/50|flex lease/i).first()).toBeVisible();
  });

  test('Acres, rent, rate and filing day are bounded, unit-labelled and defaulted (acres from the parcel, filing day today inside the window).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no lease form with bounded acres, rent, rate or filing-day inputs - the parcel table is unit-labelled, but no input is defaulted from the parcel or the notice window (create_lease bounds acres by the parcel and always uses the catalog rent, echoing a caller rate)',
    );
    await expect(office.getByRole('spinbutton', { name: /acres/i })).toBeVisible();
  });

  test('The confirm step shows current lease state (next installment, notice window, share schedule) beside the new choice, and the deal - rent rhythm, notice consequence, share math - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: FL-1 (High) - there is no lease action confirm step showing current lease state beside the new choice - the renewal preview says "The engine settles the real terms" instead of restating the deal, and a mid-year lease hides its unpaid installment',
    );
    await expect(office.getByText(/current lease state/i).first()).toBeVisible();
  });

  test('Every lease action ends in an in-dialog receipt naming the posted amount or cleared obligation, with `Do another`.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: lease actions end in no lease-specific receipt - the shared receipt prints raw cents keys and offers no "Do another" (the receipt should name the posted amount or cleared obligation)',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test("A share settlement total is never labelled settled while any line is an estimate; the weakest line's status wins.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no share settlement sheet and no estimate/settled tag on any lease line, so no total can carry the weakest line status; the engine prices delivered lots from the graded quote, so some lines would be settled and others estimated',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The Land desk and notice dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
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
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the notice key is year-stamped and the renewal reader treats another year as stale, but no notice can be filed from the desk and no share line can be priced, so neither behaviour can be exercised; the renewal wizard only picks term years',
    );
    await expect(office.getByText(/renewal date/i).first()).toBeVisible();
  });
});
