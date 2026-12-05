package com.ak.reactnativecontactpicker;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;

public class ReactNativeContactPickerModule extends NativeReactNativeContactPickerSpec {
  private final PickContactsImpl impl;

  public ReactNativeContactPickerModule(ReactApplicationContext reactContext) {
    super(reactContext);
    impl = new PickContactsImpl(reactContext);
  }

  @NonNull
  @Override
  public String getName() {
    return PickContactsImpl.NAME;
  }

  @Override
  public void pickContacts(ReadableMap options, Promise promise) {
    impl.pickContacts(options, promise);
  }

  @Override
  public WritableMap getCapabilities() {
    return impl.getCapabilities();
  }

  @Override
  public void invalidate() {
    impl.invalidate();
    super.invalidate();
  }
}
