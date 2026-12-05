package com.ak.reactnativecontactpicker;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;

import androidx.annotation.Nullable;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.BaseActivityEventListener;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;

import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class PickContactsImpl extends BaseActivityEventListener {
  static final String NAME = "ReactNativeContactPicker";
  private static final int REQUEST_CODE = 0x5EC7;

  private final ReactApplicationContext reactContext;
  private final ExecutorService ioExecutor = Executors.newSingleThreadExecutor();

  @Nullable private Promise pendingPromise;
  @Nullable private PickRequest pendingRequest;

  PickContactsImpl(ReactApplicationContext reactContext) {
    this.reactContext = reactContext;
    reactContext.addActivityEventListener(this);
  }

  WritableMap getCapabilities() {
    boolean modern = ModernContactPicker.isAvailable();
    WritableMap caps = Arguments.createMap();
    caps.putString("provider", modern ? "android-contact-picker" : "android-legacy-pick");
    caps.putBoolean("supportsMultipleSelection", modern);
    caps.putBoolean("supportsMultipleFields", modern);
    caps.putBoolean("supportsSelectionLimit", modern);
    return caps;
  }

  synchronized void pickContacts(ReadableMap options, Promise promise) {
    Activity activity = reactContext.getCurrentActivity();
    if (activity == null) {
      promise.reject("E_NO_ACTIVITY", "No foreground Activity to present the contact picker from.");
      return;
    }
    if (pendingPromise != null) {
      promise.reject("E_BUSY", "A contact picker is already open.");
      return;
    }

    PickRequest req = PickRequest.from(options);
    pendingPromise = promise;

    if (req.modern) {
      try {
        pendingRequest = req;
        activity.startActivityForResult(ModernContactPicker.buildIntent(req), REQUEST_CODE);
        return;
      } catch (ActivityNotFoundException e) {
        req = req.asLegacy();
      } catch (Exception e) {
        clearPending();
        promise.reject("E_NO_PICKER", "Could not open the contact picker: " + e.getMessage(), e);
        return;
      }
    }

    try {
      pendingRequest = req;
      activity.startActivityForResult(LegacyContactPicker.buildIntent(req), REQUEST_CODE);
    } catch (ActivityNotFoundException e) {
      clearPending();
      promise.reject("E_NO_PICKER", "No app on this device can pick contacts.", e);
    } catch (Exception e) {
      clearPending();
      promise.reject("E_NO_PICKER", "Could not open the contact picker: " + e.getMessage(), e);
    }
  }

  @Override
  public void onActivityResult(Activity activity, int requestCode, int resultCode, @Nullable Intent data) {
    if (requestCode != REQUEST_CODE) return;

    final Promise promise;
    final PickRequest req;
    synchronized (this) {
      promise = pendingPromise;
      req = pendingRequest;
      clearPending();
    }
    if (promise == null || req == null) return;

    final Uri uri = data != null ? data.getData() : null;
    if (resultCode != Activity.RESULT_OK || uri == null) {
      promise.resolve(Arguments.createArray()); // Cancelled → []
      return;
    }

    // ContentResolver queries must not run on the UI thread. Access to the
    // returned URI is temporary, so everything is read right away.
    ioExecutor.execute(() -> {
      try {
        List<PickedContact> contacts = req.modern
            ? ModernContactPicker.read(reactContext, uri)
            : LegacyContactPicker.read(reactContext, uri, req);
        promise.resolve(PickedContact.toWritableArray(contacts));
      } catch (Exception e) {
        promise.reject("E_READ_FAILED", "Could not read the selected contact(s): " + e.getMessage(), e);
      }
    });
  }

  void invalidate() {
    reactContext.removeActivityEventListener(this);
    Promise promise;
    synchronized (this) {
      promise = pendingPromise;
      clearPending();
    }
    if (promise != null) {
      promise.reject("E_NO_ACTIVITY", "React context was destroyed while the picker was open.");
    }
    ioExecutor.shutdown();
  }

  private void clearPending() {
    pendingPromise = null;
    pendingRequest = null;
  }
}
