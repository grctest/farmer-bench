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
 * Conservation easement - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Conservation" card in Holdings; an
 * easement tab on each eligible parcel; a payment card in the inbox; a duty
 * reminder in the plan queue.
 *
 * Analysis (Partially supported): the engine has a complete easement
 * lifecycle (published per-acre bands, prorated annual payment, duty day with
 * a clawback on breach, an early-exit clawback preview, cropping exclusion and
 * a NAV haircut key) and the dashboard exposes an enrollment action plus
 * count-only readouts; but there is no contract card, no duty checklist, no
 * payment card, no exit dialog, and the termination and duty tools are
 * uncurated text-id chips.
 *
 * Results (prompt_results/entity-readiness/land/conservation-easement):
 * partially functional; seed 42, realism_v1, 365 days, runtime not re-probed;
 * findings 1 critical, 1 high, 2 medium, 1 low - enroll/terminate/re-enroll
 * mints 80% of the annual payment per cycle (CE-01), NAV double counts the
 * payment as a receivable (CE-02), the documented payment day is dead
 * metadata (CE-03) and a standing crop is not refused (CE-04).
 */
const prompt = loadPrompt('plan-prompt/land-10-conservation-easement.md');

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
  test('A student can enroll acreage and receive a payment without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await programsDesk(page);
    // The desk is a real surface with an application wizard and deadlines.
    await expect(
      office.getByRole('button', { name: 'Guided application' }),
    ).toBeVisible();
    await expect(office.getByText('Open deadlines')).toBeVisible();
    test.fail(
      true,
      'gap: there is no easement enrollment flow from eligible acres to a posted payment - the desk lists records and quick actions only, and the richest landEnterprise slice is thrown away for two counts (office-dialog.tsx:421-437)',
    );
    await expect(
      office.getByRole('region', { name: /easement contract/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Enrolled acres disappear from planting and harvest choices.', async ({
    page,
  }) => {
    const plant = await openAction(page, 'Plant a crop');
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: agronomy excludes enrolled acres (agronomy.ts:1243-1253) but the picker explains nothing - no field card states "N ac in easement, M ac croppable" and the omitted parcel is a silent refusal',
    );
    await expect(
      plant.getByText(/in easement.*croppable|excluded from planting/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The annual payment preview and the clawback are shown before signing and before exiting.', async ({
    page,
  }) => {
    await startFarm(page);
    const enroll = await openAction(page, 'Enroll an easement');
    await expect(enroll.getByRole('button', { name: 'Review' })).toBeVisible();
    // Engine authority (stage 1): the status tool publishes the rate, duty
    // day, payment day and clawback share the preview should show.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_land_enterprise_status', args: {} },
      ]);
      expect(status.ok, `get_land_enterprise_status answers: ${status.code}`).toBe(
        true,
      );
      const published = JSON.stringify(status);
      expect(published, 'the annual rate is published').toMatch(/6500|65[,.]?00/);
      expect(published, 'the clawback share is published').toMatch(/clawback/i);
      expect(published, 'the payment day is published').toMatch(/paymentDueDay/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: enrollment is a bare form - the rate, the prorated payment, the duty day and the clawback share are never shown before signing, and no exit preview exists',
    );
    await expect(enroll.getByText(/clawback/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A duplicate enrollment is refused with a reason.', async ({ page }) => {
    const office = await programsDesk(page);
    await expect(office.getByText('Applications')).toBeVisible();
    test.fail(
      true,
      'gap: the engine returns PRECONDITION_FAILED for a second active enrollment on a field (land-enterprises.ts:193-203) and language.ts has no easement-specific explanation - no surface states the reason',
    );
    await expect(office.getByText(/already enrolled/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Duties are listed with deadlines and a way to complete them.', async ({
    page,
  }) => {
    await programsDesk(page);
    // Engine authority (stage 1): the duty tool exists in the registry even
    // though no curated checklist reaches it.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the duty tool exists').toContain(
        'honour_land_enterprise_duty',
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: honour_land_enterprise_duty is an uncurated specialist chip with a raw enrollmentId and dutyCode (tools/registry/land-enterprises.ts:95-124) - no checklist lists the duties with deadlines and a completion verb',
    );
    await expect(officeText(page, /dut(y|ies) checklist|complete duty/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The payment posts once and appears in the inbox and ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Night settles the annual amount (advanceLandEnterpriseNight, land-enterprises.ts:492-520) but the inbox shows a generic turn line - no payment card reconciles acres × rate with the ledger; CE-02 double counts the payment in NAV and CE-03 shows the documented payment day is never honoured',
    );
    await expect(page.getByText(/payment calendar|posted payment/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Exiting early restores the acres and debits the published share once.', async ({
    page,
  }) => {
    await programsDesk(page);
    // Engine authority (stage 5): the exit tool exists, and its clawback is
    // the published 20% share posted once per enrollment.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the exit tool exists').toContain('terminate_land_enterprise');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: terminate_land_enterprise is uncurated with a text enrollmentId (tools/registry/land-enterprises.ts:66-94) - it books the clawback immediately with no preview, no receipt and no restored-acres line; CE-01 shows a terminate and re-enroll mints another 80% because no once-per-year marker survives',
    );
    await expect(officeText(page, /acres restored|restored acres/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The enroll and exit dialogs share one shell, and no program code, contract id or tool name appears on a player surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const enroll = await openAction(page, 'Enroll an easement');
    await expect(enroll.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(enroll.getByText('How this works')).toBeVisible();
    // The easement kind is published with a player-facing label.
    await expect(
      enroll.getByRole('combobox').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no exit dialog to share the shell - terminate_land_enterprise is a text-id chip, and the contract id is the only handle on the contract',
    );
    await expect(enroll.getByRole('combobox', { name: /parcel/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Enrolled acres are bounded and defaulted, the annual amount shows its rate and term, and it is labelled `est.` until the payment posts.', async ({
    page,
  }) => {
    await startFarm(page);
    const enroll = await openAction(page, 'Enroll an easement');
    // Acres is a bounded number input, but only min: 1 from the schema.
    await expect(enroll.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: acres is a plain number with min: 1 only (action-fields.ts:427) - no eligible-acres bound or default - and no annual amount with rate and term is shown, let alone labelled est.',
    );
    await expect(enroll.getByText(/annual amount/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(enroll.getByText(/est\./).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Enrollment, payment and exit each end in a receipt, and the exit dialog defaults to `Cancel` with the exact clawback shown.', async ({
    page,
  }) => {
    await programsDesk(page);
    test.fail(
      true,
      'gap: no receipt set covers enrollment, payment and exit, and there is no exit dialog with Cancel as the default and a clawback figure',
    );
    await expect(officeText(page, /repaid today/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "an early exit debits exactly the published clawback share once".', async ({
    page,
  }) => {
    await programsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no clawback meter with a text value, and the named early-exit scenario has no surface or test',
    );
    await expect(officeText(page, /repaid today/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});

/** Text inside the open farm office dialog. */
function officeText(page: Page, text: RegExp) {
  return page.getByRole('dialog', { name: 'Farm office' }).getByText(text).first();
}
