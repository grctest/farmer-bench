import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Landlord Hansen (named lessor) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Landlord directory, the Hansen lease
 * card, the Renewals calendar and the standing panel.
 *
 * Analysis (Partially supported): Hansen is the named lessor in the catalog
 * and his standing is a real reputation key priced into NAV, while the Land
 * desk, guided renewal wizard, negotiation room and pasture lease sheet already
 * show leases, rent, notice and renewal dates and conservation clawback; but
 * there is no named lessor card, no standing panel on the lease, no act-by
 * alert, no lease-form comparison and no rent ledger.
 *
 * Results (prompt_results/entity-readiness/workers/landlord): partially
 * functional; findings 0 high, 2 medium, 3 low; LL-02 collapses the grazing and
 * crop-share lease forms, LL-03 leaves the landlord's accept/counter/refuse to
 * the agent itself, and LL-05 makes the named lessor cosmetic.
 */
const prompt = loadPrompt('plan-prompt/workers-19-landlord-hansen.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can identify Hansen as the lessor behind a field and see the lease terms.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Land');
    // Lease files and their terms are published, under raw ids.
    await expect(office.getByText('Land desk')).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Lease files' }),
    ).toBeVisible();
    // Engine authority (stage 1): the named lessor really exists as the
    // default lessor and its reputation key resolves.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_reputation', args: { counterpartyId: 'landlord' } },
      ]);
      expect(turn.ok, `the landlord standing should answer: ${turn.code}`).toBe(
        true,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: Hansen has no face - no component maps the landlord id to the catalog name, and the lease card has no lessor link; the named lessor exists in the catalog (LL-01) but is cosmetic (LL-05)',
    );
    await expect(office.getByText(/Hansen, named lessor/).first()).toBeVisible();
  });

  test('A renewal deadline is visible with an act-by date and an alert.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Land');
    // Deadlines exist as generic obligation rows...
    await expect(
      office.getByRole('heading', { name: 'Lease obligations' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No land deadlines reported|day \d+/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no act-by date, countdown or renewal alert per lease - only generic deadline rows in Land and Money, though LEASE_NOTICE_DAY is persisted on every agreement',
    );
    await expect(office.getByText(/act by/i).first()).toBeVisible();
  });

  test('Standing changes with a reason and affects terms.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Landlord standing is a real reputation key, shown as a band.
    await expect(office.getByRole('heading', { name: 'Standing causes' })).toBeVisible();
    test.fail(
      true,
      'gap: the reputation slice publishes only id, score and band - no per-change reasons, no lessor standing panel on the lease and no terms effect; LL-03 also lets the agent itself decide the rent renegotiation, so the counterparty has no autonomy',
    );
    await expect(
      office.getByRole('region', { name: /standing panel/i }),
    ).toBeVisible();
  });

  test('Conservation restrictions and clawback risk are explained before signing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Land');
    // Easement obligations are listed...
    await expect(office.getByRole('heading', { name: 'Easements' })).toBeVisible();
    test.fail(
      true,
      'gap: conservation terms are raw fields (code, notice day, clawback cents) with no plain-language clause and no payment plan before signing; the engine clawback posts once per lease-year as a fines debit',
    );
    await expect(
      office.getByText(/A conservation breach can trigger a clawback/i),
    ).toBeVisible();
  });

  test("Rent posts once and appears in the farm's finances.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    // Rent posts as an obligation at night...
    await expect(office.getByRole('heading', { name: 'Obligations' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-lease rent ledger with due/paid/late rows and no pay-rent action - rent is only a night obligation on installments 1 and 215, with persisted installment keys preventing a double pay',
    );
    await expect(
      office.getByRole('region', { name: /rent ledger/i }),
    ).toBeVisible();
  });

  test('A missed deadline has a visible consequence and a recovery path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Land');
    await expect(
      office.getByRole('heading', { name: 'Lease obligations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no renewal window, consequence or "Request new offer" recovery exists; a missed notice auto-renews with a 5% rent uplift and a standing loss rather than showing the consequence first',
    );
    await expect(
      office.getByRole('button', { name: /request new offer/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or lessor id appears on the lease card; it reads "Hansen, named lessor" and links the field to the lease.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Land');
    await plainLanguage(page);
    await expect(
      office.getByRole('heading', { name: 'Lease files' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lease card exists - the Land desk lists records by raw id and the lessor only as a landlordId string (the named lessor is cosmetic, LL-05)',
    );
    await expect(office.getByText(/Hansen, named lessor/).first()).toBeVisible();
  });

  test('Renewal term and rent fields are bounded with defaults, and the comparison table labels every figure as an estimate or a settled term.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Land');
    await office.getByRole('button', { name: 'Guided renewal' }).click();
    // The wizard opens on its lease step with a bounded 1/3/5-year term list.
    await expect(
      office.getByText('Pick the lease, agreement or easement to renew.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no lease-form comparison (fixed/flex/share/grazing) and no estimate-versus-settled labels - the wizard only offers a 1/3/5-year term; grazing and crop-share lose their defining terms through create_lease (LL-02) and a negotiated lease is always fixed (LL-04)',
    );
    await expect(office.getByText(/lease comparison/i).first()).toBeVisible();
    await expect(office.getByText(/estimate|settled term/i).first()).toBeVisible();
  });

  test('The renewal preview shows rent, restrictions and the next act-by date, and signing or paying ends in an in-dialog receipt linked to the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Land');
    await office.getByRole('button', { name: 'Guided renewal' }).click();
    await expect(
      office.getByText('Pick the lease, agreement or easement to renew.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview lists plan lines and warnings only - no rent, restrictions or next act-by date - and the signing receipt is generic with no ledger link',
    );
    await expect(
      office.getByRole('region', { name: /renewal preview/i }),
    ).toBeVisible();
  });

  test('A rent payment settles once; a repeat attempt shows the original receipt and is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await expect(office.getByRole('heading', { name: 'Obligations' })).toBeVisible();
    test.fail(
      true,
      'gap: no rent payment action exists, so the settle-once guard and the repeat refusal cannot be exercised',
    );
    await expect(
      office.getByRole('button', { name: /^pay rent/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/original receipt/i).first()).toBeVisible();
  });

  test('At 360 px the card and comparison stack without horizontal overflow, axe is clean of serious/critical violations, and a test names the act-by alert.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Land');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no act-by alert to name and no lessor card or comparison table to stack',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/act by/i).first()).toBeVisible();
  });
});
