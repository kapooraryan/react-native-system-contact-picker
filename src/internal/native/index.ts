import { Platform } from 'react-native';
import NativeModule, { type Spec } from '../../NativeReactNativeContactPicker';
import { PickContactsError } from '../../PickContactsError';
import {
  PICKER_PROVIDERS,
  type PickContactsErrorCode,
  type PickerProvider,
} from '../../types';
import { PACKAGE_NAME } from '../shared';

const LINKING_ERROR =
  `${PACKAGE_NAME}: the native module was not found. Make sure that:\n` +
  Platform.select({ ios: "- you ran 'pod install'\n", default: '' }) +
  '- you rebuilt the app after installing the package\n' +
  '- you are not using Expo Go (use a development build)\n';

export function hasNativePicker(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export function getNativeModule(): Spec {
  if (!hasNativePicker()) {
    throw new PickContactsError(
      'unsupported',
      `${PACKAGE_NAME} is not supported on ${Platform.OS}. Use getCapabilities().isAvailable to check before picking.`
    );
  }
  if (!NativeModule) {
    throw new Error(LINKING_ERROR);
  }
  return NativeModule;
}

const NATIVE_ERROR_CODES: Readonly<Record<string, PickContactsErrorCode>> = {
  E_BUSY: 'busy',
  E_NO_ACTIVITY: 'no-foreground-screen',
  E_NO_PICKER: 'picker-unavailable',
  E_READ_FAILED: 'read-failed',
  E_UNSUPPORTED: 'unsupported',
};

export function toPickContactsError<T>(error: T): PickContactsError | T {
  if (error instanceof Error && 'code' in error) {
    const code = NATIVE_ERROR_CODES[String(error.code)];
    if (code) return new PickContactsError(code, error.message);
  }
  return error;
}

export function toPickerProvider(value: string): PickerProvider {
  const provider = PICKER_PROVIDERS.find((p) => p === value);
  if (!provider) {
    throw new Error(
      `Unexpected contact picker provider ${JSON.stringify(value)}`
    );
  }
  return provider;
}
