import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  openTray,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * CRP-ready strip 35 - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a parcel card on the farm map with a leaf
 * badge; a "Conservation strip" detail screen; a deadline suggestion in the
 * plan queue; an annual-payment card in the inbox; a decision card comparing
 * enroll / farm / sell.
 *
 * Analysis (Partially supported): the CRP pipeline is real end to end in the
 * engine (eligibility gate, timely acreage-report prerequisite, capped Night
 * rental with a breach path) and the catalog exposes `Enroll a parcel in CRP`
 * and `File the acreage report`, but the strip has no card outside the Land
 * desk, there is no conservation tab with practice, term, duties or calendar,
 * the acreage deadline is a generic row with a raw tool chip, and the payment
 * is legible only as a ledger line.
 *
 * Results (prompt_results/entity-readiness/land/crp-ready-strip-35): partially
 * ready; stages 1-12 audited, 9 functional, 2 partially functional (2, 9) and
 * 1 not verifiable (12); findings 1 medium, 4 low - the sale lot shows a
 * rent-capitalisation engine quote (~8,922¢/ac) beside the 180,000¢/ac sale
 * gate (CR-01), the enrolment effects object is advisory (CR-02) and acquired
 * fields lose `program_eligible` (CR-04).
 */
const prompt = loadPrompt('plan-prompt/land-05-crp-ready-strip-35.md');

/** Open the Programs desk, where conservation contracts are filed. */
async function programsDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Program records')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can lease or buy the strip, enroll, file and receive a payment without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await programsDesk(page);
    // The desk publishes the application wizard and the open-deadline count.
    await expect(
      office.getByRole('button', { name: 'Guided application' }),
    ).toBeVisible();
    await expect(office.getByText('Open deadlines')).toBeVisible();
    // Engine authority (stages 1 and 10): the auction readout publishes the
    // strip's program eligibility even though the parcel table drops it.
    const { sessionId } = await createSession(page.request);
    try {
      const lots = await submitTurn(page.request, sessionId, [
        { name: 'get_land_auctions', args: {} },
      ]);
      expect(lots.ok, `get_land_auctions answers: ${lots.code}`).toBe(true);
      expect(JSON.stringify(lots), 'program eligibility is published').toMatch(
        /program.?eligible/i,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the desk lists program records and quick actions, but there is no enroll / file / payment flow with a practice picker and a deadline card',
    );
    await expect(
      office.getByRole('region', { name: /conservation contract/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Eligibility, the filing deadline and the payment estimate are visible before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    const enroll = await openAction(page, 'Enroll a parcel in CRP');
    await expect(enroll.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the enrollment form shows required fields only - no eligibility line, filing deadline or payment estimate appears before the player commits',
    );
    await expect(enroll.getByText(/filing deadline/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(enroll.getByText(/annual payment/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Early exit shows the clawback before the player confirms.', async ({
    page,
  }) => {
    const office = await programsDesk(page);
    await expect(office.getByText('Applications')).toBeVisible();
    // Engine authority (stages 3 and 9): the exit tool exists in the registry
    // and a leased CRP parcel carries the CRP_COVER clawback.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the exit tool exists').toContain('unenroll_crp');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: unenroll_crp is a registry tool outside the curated catalog (leases.ts:2269-2325) - no exit flow previews the clawback before confirming',
    );
    await expect(
      office.getByText(/clawback preview|year-one clawback/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A duplicate enrollment is refused with a plain reason and a link to the existing contract.', async ({
    page,
  }) => {
    const office = await programsDesk(page);
    await expect(office.getByText('Program records')).toBeVisible();
    test.fail(
      true,
      'gap: the engine returns ALREADY_ENROLLED or PROGRAM_CONFLICT with conflictsWith (leases.ts:2194-2226) and language.ts explains both, but no surface links to the existing contract',
    );
    await expect(office.getByText(/existing contract/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The annual payment appears in the inbox, journal and ledger and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    // The journal itself is a real, inspectable surface.
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: crpRentalNight posts the rental (transfers-night.ts:349-440) but no payment card names acres × rate, and the inbox only shows generic turn lines',
    );
    await expect(
      page.getByText(/CRP payment|annual payment/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Selling the strip removes it from NAV exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The NAV breakdown is a real ledger panel.
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    // Engine authority (stage 11): the strip is not held at the start, so a
    // sale is refused specifically rather than posting twice.
    const { sessionId } = await createSession(page.request);
    try {
      const sell = await submitTurn(page.request, sessionId, [
        { name: 'sell_land', args: { parcelId: 'crp_ready_strip_35' } },
      ]);
      expect(sell.ok, 'selling a parcel that is not held is refused').toBe(false);
      expect(JSON.stringify(sell), 'the refusal names the unknown parcel').toMatch(
        /UNKNOWN_PARCEL/,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no sale flow posts to NAV once - the asset-sales slice is a generic engine readout and the conservation bucket is not singled out (market-desk.tsx:1145-1149, finance-desk.tsx:1436-1468)',
    );
    await expect(office.getByText(/removed from NAV/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The strip can be farmed after the term ends.', async ({ page }) => {
    const office = await programsDesk(page);
    await expect(office.getByText('Leases / easements')).toBeVisible();
    test.fail(
      true,
      'gap: the contract term end is not shown with a release decision, and nothing says the strip returns to cropping',
    );
    await expect(office.getByText(/after the term|term ends/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The enroll and filing dialogs share one shell, and no program code, parcel id or tool name appears where the practice name and acres work.', async ({
    page,
  }) => {
    await startFarm(page);
    const enroll = await openAction(page, 'Enroll a parcel in CRP');
    await expect(enroll.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(enroll.getByText('How this works')).toBeVisible();
    await page.keyboard.press('Escape');
    const file = await openAction(page, 'File the acreage report');
    await expect(file.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(file.getByText('How this works')).toBeVisible();
    test.fail(
      true,
      'gap: the parcel is a free-text id input because no parcel entity family exists (entity-options.ts:171-199, action-catalog.ts:1251-1256) - no practice-name picker is offered',
    );
    await expect(enroll.getByRole('combobox', { name: 'Parcel' })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The practice picker names each practice, its rate and term; acres are bounded to eligibility; the annual amount is labelled `est.` until settled.', async ({
    page,
  }) => {
    await startFarm(page);
    const enroll = await openAction(page, 'Enroll a parcel in CRP');
    await expect(enroll.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no practice picker with rate and term exists, acres are not bounded to eligibility, and the annual amount is never labelled est.',
    );
    await expect(enroll.getByText(/est\./).first()).toBeVisible({
      timeout: 2_000,
    });
    await expect(enroll.getByText(/rate/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Enrollment and filing each end in a receipt, and `prepared` is visibly different from `filed`.', async ({
    page,
  }) => {
    await startFarm(page);
    const enroll = await openAction(page, 'Enroll a parcel in CRP');
    await enroll.getByRole('button', { name: 'Review' }).click();
    // The review step does answer with a receipt or a refusal in words.
    await expect(
      enroll.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    // The filing form is real: it asks for the crop and the filed acres.
    await page.keyboard.press('Escape');
    const file = await openAction(page, 'File the acreage report');
    await expect(file.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no filing receipt distinguishes a prepared report from a filed one',
    );
    await expect(
      enroll.getByRole('region', { name: /filing receipt/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The decision card stacks at 360 px with no overflow, axe is clean for serious/critical, and a test names "an overlapping enrollment is refused with a link to the existing contract".', async ({
    page,
  }) => {
    await programsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no enroll / farm / sell decision card, and the named overlapping-enrollment scenario has no surface or test',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /decision card/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
