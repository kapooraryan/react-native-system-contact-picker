export const CONTACT_FIELDS = ['phone', 'email'] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];

export interface PickedContact {
  readonly id?: string;
  readonly name: string;
  readonly phones: readonly string[];
  readonly emails: readonly string[];
}

export interface PickOptions {
  fields?: ContactField[];
  maxContacts?: number | 'unlimited';
  requireAllFields?: boolean;
}

export const PICKER_PROVIDERS = [
  'android-contact-picker',
  'android-legacy-pick',
  'ios-contacts-ui',
  'web-contact-picker',
  'none',
] as const;
export type PickerProvider = (typeof PICKER_PROVIDERS)[number];

export interface Capabilities {
  readonly isAvailable: boolean;
  readonly provider: PickerProvider;
  readonly supportsMultipleSelection: boolean;
  readonly supportsMultipleFields: boolean;
  readonly supportsSelectionLimit: boolean;
}

export type PickContactsErrorCode =
  | 'busy'
  | 'no-foreground-screen'
  | 'picker-unavailable'
  | 'read-failed'
  | 'unsupported';
