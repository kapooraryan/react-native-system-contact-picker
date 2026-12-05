package com.ak.reactnativecontactpicker;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;

public class ReactNativeContactPickerModule extends ReactContextBaseJavaModule {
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

  @ReactMethod
  public void pickContacts(ReadableMap options, Promise promise) {
    impl.pickContacts(options, promise);
  }

  @ReactMethod(isBlockingSynchronousMethod = true)
  public WritableMap getCapabilities() {
    return impl.getCapabilities();
  }

  @Override
  public void invalidate() {
    impl.invalidate();
    super.invalidate();
  }
}
