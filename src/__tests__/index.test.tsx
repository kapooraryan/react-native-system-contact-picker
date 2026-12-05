import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type {
  NativeCapabilities,
  NativePickedContact,
  Spec,
} from '../NativeReactNativeContactPicker';
import type { WebContact, WebContactProperty } from '../internal/web';
import { normalizeOptions, toPickedContact } from '../internal/shared';
import {
  getCapabilities,
  pickContact,
  pickContacts,
  PickContactsError,
} from '../index';

const mockPickContacts =
  jest.fn<(options: object) => Promise<NativePickedContact[]>>();
const mockGetCapabilities = jest.fn<() => NativeCapabilities>();
const mockNative: Pick<Spec, 'pickContacts' | 'getCapabilities'> = {
  pickContacts: mockPickContacts,
  getCapabilities: mockGetCapabilities,
};
let mockIsLinked = true;

jest.mock('../NativeReactNativeContactPicker', () => ({
  __esModule: true,
  get default() {
    return mockIsLinked ? mockNative : null;
  },
}));

function nativeError(code: string, message: string): Error {
  return Object.assign(new Error(message), { code });
}

beforeEach(() => {
  mockIsLinked = true;
  mockPickContacts.mockReset();
  mockGetCapabilities.mockReset();
});

describe('normalizeOptions', () => {
  it('fills in defaults: one phone contact', () => {
    expect(normalizeOptions()).toEqual({
      fields: ['phone'],
      multiple: false,
      limit: 1,
      requireAllFields: false,
    });
  });

  it('maps maxContacts to the native selection settings', () => {
    expect(normalizeOptions({ maxContacts: 1 })).toMatchObject({
      multiple: false,
      limit: 1,
    });
    expect(normalizeOptions({ maxContacts: 3 })).toMatchObject({
      multiple: true,
      limit: 3,
    });
    expect(normalizeOptions({ maxContacts: 'unlimited' })).toMatchObject({
      multiple: true,
      limit: 0,
    });
  });

  it('rejects unknown or empty fields', () => {
    // @ts-expect-error unknown field
    expect(() => normalizeOptions({ fields: ['fax'] })).toThrow(
      /non-empty array of: phone, email/
    );
    expect(() => normalizeOptions({ fields: [] })).toThrow(
      /non-empty array of: phone, email/
    );
  });

  it('rejects a maxContacts that is not a positive integer', () => {
    expect(() => normalizeOptions({ maxContacts: 0 })).toThrow(
      /positive integer/
    );
    expect(() => normalizeOptions({ maxContacts: 1.5 })).toThrow(
      /positive integer/
    );
    // @ts-expect-error wrong literal
    expect(() => normalizeOptions({ maxContacts: 'all' })).toThrow(
      /positive integer/
    );
  });
});

describe('toPickedContact', () => {
  it('maps an empty id to undefined and fills in missing values', () => {
    expect(toPickedContact({ id: '' })).toEqual({
      id: undefined,
      name: '',
      phones: [],
      emails: [],
    });
  });
});

describe('pickContacts (native)', () => {
  it('sends normalized options and returns the contacts', async () => {
    mockPickContacts.mockResolvedValue([
      { id: '1', name: 'Ada', phones: ['+1 555'], emails: [] },
    ]);

    const result = await pickContacts({
      fields: ['phone', 'email'],
      maxContacts: 2,
    });

    expect(mockPickContacts).toHaveBeenCalledWith({
      fields: ['phone', 'email'],
      multiple: true,
      limit: 2,
      requireAllFields: false,
    });
    expect(result).toEqual([
      { id: '1', name: 'Ada', phones: ['+1 555'], emails: [] },
    ]);
  });

  it('never returns more than maxContacts', async () => {
    mockPickContacts.mockResolvedValue([
      { id: '1', name: 'A', phones: ['1'], emails: [] },
      { id: '2', name: 'B', phones: ['2'], emails: [] },
      { id: '3', name: 'C', phones: ['3'], emails: [] },
    ]);
    const result = await pickContacts({ maxContacts: 2 });
    expect(result.map((c) => c.id)).toEqual(['1', '2']);
  });

  it('sends requireAllFields: null from untyped callers as false', async () => {
    mockPickContacts.mockResolvedValue([]);
    // @ts-expect-error null from plain JavaScript
    await pickContacts({ requireAllFields: null });
    expect(mockPickContacts).toHaveBeenCalledWith(
      expect.objectContaining({ requireAllFields: false })
    );
  });

  it('rejects invalid options without opening the picker', async () => {
    // @ts-expect-error unknown field
    await expect(pickContacts({ fields: ['nope'] })).rejects.toThrow(TypeError);
    expect(mockPickContacts).not.toHaveBeenCalled();
  });

  it('explains how to fix a missing native module', async () => {
    mockIsLinked = false;
    await expect(pickContacts()).rejects.toThrow(/native module was not found/);
  });

  it('converts native rejections into PickContactsError', async () => {
    mockPickContacts.mockRejectedValue(nativeError('E_BUSY', 'already open'));

    const error = await pickContacts().catch((e: Error) => e);

    expect(error).toBeInstanceOf(PickContactsError);
    expect(error).toMatchObject({ code: 'busy', message: 'already open' });
  });

  it('passes through rejections it does not recognise', async () => {
    const original = nativeError('E_SOMETHING_ELSE', 'boom');
    mockPickContacts.mockRejectedValue(original);
    await expect(pickContacts()).rejects.toBe(original);
  });
});

describe('pickContact', () => {
  it('selects one contact and returns it', async () => {
    mockPickContacts.mockResolvedValue([
      { id: '7', name: 'Grace', phones: ['1'], emails: [] },
    ]);

    const contact = await pickContact({ fields: ['phone'] });

    expect(mockPickContacts).toHaveBeenCalledWith(
      expect.objectContaining({ multiple: false, limit: 1 })
    );
    expect(contact?.name).toBe('Grace');
  });

  it('returns undefined when the user cancels', async () => {
    mockPickContacts.mockResolvedValue([]);
    await expect(pickContact()).resolves.toBeUndefined();
  });
});

describe('getCapabilities (native)', () => {
  it('returns the native capabilities synchronously', () => {
    mockGetCapabilities.mockReturnValue({
      provider: 'ios-contacts-ui',
      supportsMultipleSelection: true,
      supportsMultipleFields: true,
      supportsSelectionLimit: false,
    });

    expect(getCapabilities()).toEqual({
      isAvailable: true,
      provider: 'ios-contacts-ui',
      supportsMultipleSelection: true,
      supportsMultipleFields: true,
      supportsSelectionLimit: false,
    });
  });

  it('rejects provider names it does not know', () => {
    mockGetCapabilities.mockReturnValue({
      provider: 'something-new',
      supportsMultipleSelection: false,
      supportsMultipleFields: false,
      supportsSelectionLimit: false,
    });
    expect(() => getCapabilities()).toThrow(
      /Unexpected contact picker provider/
    );
  });
});

describe('web implementation', () => {
  const web = {
    pickContacts: jest.requireActual<typeof import('../pickContacts/index')>(
      '../pickContacts/index.ts'
    ).pickContacts,
    getCapabilities: jest.requireActual<
      typeof import('../getCapabilities/index')
    >('../getCapabilities/index.ts').getCapabilities,
  };
  const select =
    jest.fn<
      (
        properties: WebContactProperty[],
        options?: { multiple?: boolean }
      ) => Promise<WebContact[]>
    >();
  function setNavigator(value: { contacts?: { select: typeof select } }) {
    Object.defineProperty(globalThis, 'navigator', {
      value,
      configurable: true,
      writable: true,
    });
  }

  beforeEach(() => {
    select.mockReset();
    setNavigator({ contacts: { select } });
  });

  it('reports unsupported browsers', async () => {
    setNavigator({});
    expect(web.getCapabilities()).toMatchObject({
      isAvailable: false,
      provider: 'none',
    });
    await expect(web.pickContacts()).rejects.toMatchObject({
      code: 'unsupported',
    });
  });

  it('maps browser contacts and applies the field filter and maxContacts', async () => {
    select.mockResolvedValue([
      { name: ['A'], tel: ['1'], email: [] },
      { name: ['B'], tel: [], email: [] },
      { name: ['C'], tel: ['3'], email: ['c@x'] },
      { name: ['D'], tel: ['4'], email: [] },
    ]);

    const result = await web.pickContacts({
      fields: ['phone'],
      maxContacts: 2,
    });

    expect(select).toHaveBeenCalledWith(['name', 'tel'], { multiple: true });
    expect(result).toEqual([
      { id: undefined, name: 'A', phones: ['1'], emails: [] },
      { id: undefined, name: 'C', phones: ['3'], emails: [] },
    ]);
  });

  it('honours requireAllFields', async () => {
    select.mockResolvedValue([
      { name: ['A'], tel: ['1'], email: [] },
      { name: ['C'], tel: ['3'], email: ['c@x'] },
    ]);
    const result = await web.pickContacts({
      fields: ['phone', 'email'],
      maxContacts: 'unlimited',
      requireAllFields: true,
    });
    expect(result.map((c) => c.name)).toEqual(['C']);
  });

  it('maps browser errors to PickContactsError codes', async () => {
    select.mockRejectedValue(
      Object.assign(new Error('open'), { name: 'InvalidStateError' })
    );
    await expect(web.pickContacts()).rejects.toMatchObject({ code: 'busy' });
  });
});
