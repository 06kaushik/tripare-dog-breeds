package com.pawatlas

import android.app.Application
import com.facebook.common.internal.Suppliers
import com.facebook.imagepipeline.cache.MemoryCacheParams
import com.facebook.imagepipeline.core.DownsampleMode
import com.facebook.imagepipeline.core.ImagePipelineConfig
import com.facebook.react.shell.MainPackageConfig
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.load
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost
import com.facebook.react.soloader.OpenSourceMergedSoMapping
import com.facebook.soloader.SoLoader

class MainApplication : Application(), ReactApplication {

  private val packageConfig by lazy {
    val mib = 1024 * 1024
    val decoded = MemoryCacheParams(6 * mib, 36, 2 * mib, 12, 2 * mib)
    val encoded = MemoryCacheParams(mib, 24, mib / 2, 12, mib / 2)
    val config = ImagePipelineConfig.newBuilder(this)
        .setDownsampleMode(DownsampleMode.ALWAYS)
        .setBitmapMemoryCacheParamsSupplier(Suppliers.of(decoded))
        .setEncodedMemoryCacheParamsSupplier(Suppliers.of(encoded))
        .build()
    MainPackageConfig(config)
  }

  override val reactNativeHost: ReactNativeHost =
      object : DefaultReactNativeHost(this) {
        override fun getPackages(): List<ReactPackage> =
            PackageList(this, packageConfig).packages

        override fun getJSMainModuleName(): String = "index"

        override fun getUseDeveloperSupport(): Boolean = BuildConfig.DEBUG

        override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
        override val isHermesEnabled: Boolean = BuildConfig.IS_HERMES_ENABLED
      }

  override val reactHost: ReactHost
    get() = getDefaultReactHost(applicationContext, reactNativeHost)

  override fun onCreate() {
    super.onCreate()
    SoLoader.init(this, OpenSourceMergedSoMapping)
    if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
      load()
    }
  }
}
