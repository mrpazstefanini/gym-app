const packageJson = require("./package.json");
const path = require("path");
const fs = require("fs");

// ─── Environment ──────────────────────────────────────────────────────────────
const ENV = process.env.NODE_ENV || "development";
const isDev = ENV !== "production";
const skipDotenv =
  process.env.EXPO_NO_DOTENV === "1" || process.env.EXPO_NO_DOTENV === "true";

const useLocalEnvFile = !skipDotenv || process.env.USE_LOCAL_ENV_FILE === "1";

console.log(`\n[app.config] ENV: ${ENV}`);
console.log(`[app.config] isDev: ${isDev}`);
console.log(`[app.config] skipDotenv: ${skipDotenv}`);
console.log(`[app.config] useLocalEnvFile: ${useLocalEnvFile}`);

if (useLocalEnvFile) {
  const dotenv = require("dotenv");
  const envFile = isDev ? ".env.development" : ".env.production";
  const envPath = path.resolve(__dirname, envFile);

  if (!fs.existsSync(envPath)) {
    if (!isDev) {
      throw new Error(
        `[app.config] Arquivo obrigatório não encontrado: ${envFile}`,
      );
    }
    console.warn(`[app.config] Arquivo não encontrado: ${envFile}`);
  } else {
    const fileVars = dotenv.parse(fs.readFileSync(envPath));
    const loadedVars = [];

    for (const [key, value] of Object.entries(fileVars)) {
      if (!process.env[key]?.trim()) {
        process.env[key] = value;
        loadedVars.push(key);
      }
    }

    console.log(`[app.config] Loaded fallback: ${envFile}`);
    console.log(
      `[app.config] Variables filled from file: ${loadedVars.length}`,
    );
  }
} else {
  console.log("[app.config] Usando variáveis fornecidas pelo ambiente do EAS.");
}

// ─── Production validation ────────────────────────────────────────────────────
if (!isDev) {
  const requiredVars = [
    "EXPO_PUBLIC_GOOGLE_MAPS_API_KEY",
    "EXPO_PUBLIC_FIREBASE_API_KEY",
    "EXPO_PUBLIC_FIREBASE_PROJECT_ID",
    "EXPO_PUBLIC_WEB_ID",
    "EXPO_PUBLIC_ANDROID_ID",
    "EXPO_PUBLIC_BASE_URL_PROD",
    "PUBLISH_KEY",
  ];

  const missingVars = requiredVars.filter((key) => !process.env[key]?.trim());

  if (missingVars.length > 0) {
    throw new Error(
      `[app.config] Variáveis de produção ausentes ou vazias: ${missingVars.join(", ")}`,
    );
  }

  console.log("[app.config] Variáveis obrigatórias de produção presentes.");
}

console.log(
  `[app.config] BASE_URL: ${isDev ? process.env.EXPO_PUBLIC_BASE_URL_DEV || "ausente" : process.env.EXPO_PUBLIC_BASE_URL_PROD || "ausente"}`,
);

// ─── Config ───────────────────────────────────────────────────────────────────
module.exports = ({ config }) => {
  const stripeInitialKey = process.env.PUBLISH_KEY;

  return {
    ...config,
    name: isDev ? "gym-app (dev)" : "gym-app",
    slug: "gym-app",
    version: packageJson.version,
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "gymapp",
    userInterfaceStyle: "automatic",

    splash: {
      image: "./assets/images/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff",
    },

    // ─── iOS ─────────────────────────────────────────────────────────────────
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.gymapp.ios",
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        // ✅ Required for background location on iOS
        UIBackgroundModes: ["location", "fetch"],
        NSLocationWhenInUseUsageDescription:
          "GymApp uses your location to track your running route and speed.",
        NSLocationAlwaysAndWhenInUseUsageDescription:
          "GymApp uses your location to track your running route, distance, and speed even when the screen is locked.",
        NSLocationAlwaysUsageDescription:
          "GymApp needs background location to continue tracking your run when the screen is locked.",
      },
    },

    // ─── Android ─────────────────────────────────────────────────────────────
    android: {
      package: "com.gymapp.android",
      // ✅ ACCESS_BACKGROUND_LOCATION requires API 29+ (Android 10+)
      minSdkVersion: 29,
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#ffffff",
      },
      permissions: [
        // Network
        "android.permission.INTERNET",
        "android.permission.ACCESS_NETWORK_STATE",
        // Location - all three required for background tracking
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
        "android.permission.ACCESS_BACKGROUND_LOCATION", // ✅ "Allow all the time"
        // Foreground service - required to keep tracking with screen locked
        "android.permission.FOREGROUND_SERVICE",
        "android.permission.FOREGROUND_SERVICE_LOCATION", // ✅ Required API 34+
        // Keep CPU alive while tracking
        "android.permission.WAKE_LOCK",
        // Notifications (foreground service notification)
        "android.permission.POST_NOTIFICATIONS",
        // ✅ Receive boot completed to restore tracking after reboot
        "android.permission.RECEIVE_BOOT_COMPLETED",
      ],
      config: {
        googleMaps: {
          apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
        },
      },
    },

    // ─── New Architecture ─────────────────────────────────────────────────────
    // ✅ Required for Reanimated, Realm, Gesture Handler
    newArchEnabled: true,

    // ─── Plugins ─────────────────────────────────────────────────────────────
    plugins: [
      // ─── Custom plugins ───────────────────────────────────────────────────
      "./plugins/withReleaseSigning",
      "./plugins/withGoogleServices",
      ["./plugins/withStripeInit", { publishableKey: stripeInitialKey }],
      "./plugins/withBuildConfigFields",

      // ─── Stripe ──────────────────────────────────────────────────────────
      [
        "@stripe/stripe-react-native",
        {
          merchantIdentifier: "merchant.com.gymapp",
          enableGooglePay: true,
        },
      ],

      // ─── Expo core ───────────────────────────────────────────────────────
      "expo-router",
      "expo-localization",

      // ❌ REMOVED: "expo-task-manager" → no config plugin, JS-only
      // ❌ REMOVED: "expo-keep-awake" → no config plugin, JS-only

      // ─── Location (background tracking) ──────────────────────────────────
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission:
            "GymApp uses your location to track your running route, distance, and speed even when the screen is locked.",
          locationWhenInUsePermission:
            "GymApp uses your location to track your running route and speed.",
          locationAlwaysPermission:
            "GymApp needs background location to continue tracking your run when the screen is locked.",
          isIosBackgroundLocationEnabled: true,
          isAndroidBackgroundLocationEnabled: true,
        },
      ],

      // ─── Notifications (foreground service) ──────────────────────────────
      [
        "expo-notifications",
        {
          icon: "./assets/images/notification_icon.png",
          color: "#ffffff",
        },
      ],

      // ─── Google Sign-In ───────────────────────────────────────────────────
      [
        "@react-native-google-signin/google-signin",
        { iosUrlScheme: process.env.EXPO_URL_SCHEME },
      ],

      // ─── Media ───────────────────────────────────────────────────────────
      [
        "expo-image-picker",
        {
          photosPermission:
            "The app accesses your photos to let you share them with your friends.",
        },
      ],
      [
        "expo-video",
        {
          supportsBackgroundPlayback: false,
          supportsPictureInPicture: false,
        },
      ],
    ],

    // ─── Extra ───────────────────────────────────────────────────────────────
    extra: {
      router: { origin: false },
      eas: { projectId: "8936a338-308b-4704-96ed-0fc65405e242" },
      NODE_ENV: ENV,
      // Firebase
      EXPO_PUBLIC_FIREBASE_API_KEY: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
      EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN:
        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
      EXPO_PUBLIC_FIREBASE_PROJECT_ID:
        process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
      EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET:
        process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
      EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
        process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      EXPO_PUBLIC_FIREBASE_APP_ID: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
      EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID:
        process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
      // Auth IDs
      EXPO_PUBLIC_IOS_ID: process.env.EXPO_PUBLIC_IOS_ID,
      EXPO_PUBLIC_ANDROID_ID: process.env.EXPO_PUBLIC_ANDROID_ID,
      EXPO_PUBLIC_WEB_ID: process.env.EXPO_PUBLIC_WEB_ID,
      // Maps
      EXPO_PUBLIC_GOOGLE_MAPS_API_KEY:
        process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      // App
      EXPO_PUBLIC_LOG: process.env.EXPO_PUBLIC_LOG || "true",
      // Stripe
      PRICE_ID: process.env.PRICE_ID,
      PUBLISH_KEY: process.env.PUBLISH_KEY,
      IS_TEST_CARD_MODE: process.env.IS_TEST_CARD_MODE,
      // API
      BASE_URL: isDev
        ? process.env.EXPO_PUBLIC_BASE_URL_DEV
        : process.env.EXPO_PUBLIC_BASE_URL_PROD,
    },
  };
};
