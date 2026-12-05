import type { PickContactsErrorCode } from '../types';

export class PickContactsError extends Error {
  readonly code: PickContactsErrorCode;

  constructor(code: PickContactsErrorCode, message: string) {
    super(message);
    Object.setPrototypeOf(this, PickContactsError.prototype);
    this.name = 'PickContactsError';
    this.code = code;
  }
}
