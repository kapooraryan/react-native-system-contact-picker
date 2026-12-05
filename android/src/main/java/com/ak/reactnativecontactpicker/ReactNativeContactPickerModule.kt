package com.ak.reactnativecontactpicker

import com.facebook.react.bridge.ReactApplicationContext

class ReactNativeContactPickerModule(reactContext: ReactApplicationContext) :
  NativeReactNativeContactPickerSpec(reactContext) {

  override fun multiply(a: Double, b: Double): Double {
    return a * b
  }

  companion object {
    const val NAME = NativeReactNativeContactPickerSpec.NAME
  }
}
