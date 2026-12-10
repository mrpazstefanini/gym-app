import * as TaskManager from "expo-task-manager";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { calculateDistance } from "@/shared/utils/calculateDistance";
import { LocationObjectCoords } from "expo-location";
import { StoragesEnum } from "@/shared/enum/StoragesEnum";

export const LOCATION_TRACKING = "location-tracking";

const BG_CONFIG = {
  MAX_ACCURACY: 50,
  MIN_DISTANCE_KM: 0.0003,
  MIN_TIME_S: 0.5,
  FORCE_UPDATE_S: 1.5,
  MIN_SPEED_KMPH: 0.3,
};

interface LocationCoordsWithTimestamp extends LocationObjectCoords {
  timestamp?: number;
}

interface RunningData {
  coordinates: LocationCoordsWithTimestamp[];
  distance: number;
  startTime: number;
  lastUpdate: number;
  isRunning: boolean;
  elapsedTime: number;
}

const isValidMovement = (
  distanceKm: number,
  timeDeltaS: number,
  speedKmh: number,
): { shouldAddPoint: boolean; shouldCountDistance: boolean } => {
  const distMeters = distanceKm * 1000;

  if (
    distanceKm >= BG_CONFIG.MIN_DISTANCE_KM &&
    timeDeltaS >= BG_CONFIG.MIN_TIME_S
  ) {
    return { shouldAddPoint: true, shouldCountDistance: true };
  }

  if (speedKmh >= BG_CONFIG.MIN_SPEED_KMPH && distanceKm > 0) {
    return { shouldAddPoint: true, shouldCountDistance: true };
  }

  if (timeDeltaS >= BG_CONFIG.FORCE_UPDATE_S) {
    const shouldCountDist = distMeters >= 5;
    return { shouldAddPoint: true, shouldCountDistance: shouldCountDist };
  }

  return { shouldAddPoint: false, shouldCountDistance: false };
};

// ─── Format helpers for notification ─────────────────────────────────────────

const formatDistanceNotification = (km: number): string => {
  if (km < 1) return `${(km * 1000).toFixed(0)}m`;
  return `${km.toFixed(2)}km`;
};

const formatTimeNotification = (startTime: number): string => {
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  const h = Math.floor(elapsed / 3600);
  const m = Math.floor((elapsed % 3600) / 60);
  const s = elapsed % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
};

const formatPace = (distanceKm: number, startTime: number): string => {
  if (distanceKm <= 0.001) return "--:--";
  const elapsed = (Date.now() - startTime) / 1000;
  const paceSeconds = elapsed / distanceKm;
  if (paceSeconds > 1800) return "--:--";
  const mins = Math.floor(paceSeconds / 60);
  const secs = Math.floor(paceSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")} min/km`;
};

// ─── Task Definition ──────────────────────────────────────────────────────────

TaskManager.defineTask(
  LOCATION_TRACKING,
  async ({ data, error }: { data: any; error: any }) => {
    if (error) {
      console.error("[BG Task] Error:", error);
      return;
    }

    if (!data?.locations?.length) return;

    const newCoord: LocationObjectCoords = data.locations[0].coords;
    const speedKmh = Math.max(0, (newCoord.speed ?? 0) * 3.6);

    // Filter bad accuracy
    if (
      newCoord.accuracy !== null &&
      newCoord.accuracy > BG_CONFIG.MAX_ACCURACY
    ) {
      console.log(`[BG] ⚠️ Bad accuracy: ${newCoord.accuracy?.toFixed(1)}m`);
      return;
    }

    try {
      const raw = await AsyncStorage.getItem(StoragesEnum.RUNNING_DATA_KEY);
      if (!raw) return;

      let runningData: RunningData;
      try {
        runningData = JSON.parse(raw);
      } catch {
        return;
      }

      if (!runningData.isRunning) {
        console.log("[BG] Run paused, skipping");
        return;
      }

      const coords = runningData.coordinates;
      const now = Date.now();

      const coordWithTimestamp: LocationCoordsWithTimestamp = {
        ...newCoord,
        timestamp: now,
      };

      let didUpdate = false;

      if (coords.length > 0) {
        const last = coords[coords.length - 1];
        const distKm = calculateDistance([last, coordWithTimestamp]);
        const timeDeltaS = (now - (last.timestamp || 0)) / 1000;

        const validation = isValidMovement(distKm, timeDeltaS, speedKmh);

        if (validation.shouldAddPoint) {
          runningData.coordinates.push(coordWithTimestamp);

          if (validation.shouldCountDistance) {
            runningData.distance += distKm;
            console.log(
              `[BG] ✅ +${(distKm * 1000).toFixed(1)}m | ` +
              `Total: ${runningData.distance.toFixed(3)}km | ` +
              `Speed: ${speedKmh.toFixed(1)} km/h`,
            );
          }

          runningData.lastUpdate = now;
          didUpdate = true;
        }
      } else {
        // First point
        runningData.coordinates.push(coordWithTimestamp);
        runningData.lastUpdate = now;
        didUpdate = true;
        console.log("[BG] 📍 First point recorded");
      }

      if (didUpdate) {
        await AsyncStorage.setItem(
          StoragesEnum.RUNNING_DATA_KEY,
          JSON.stringify(runningData),
        );

        // ─── Update notification with live metrics ────────────────────────
        try {
          const dist = formatDistanceNotification(runningData.distance);
          const time = formatTimeNotification(runningData.startTime);
          const pace = formatPace(runningData.distance, runningData.startTime);

          await Location.startLocationUpdatesAsync(LOCATION_TRACKING, {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 500,
            distanceInterval: 0.3,
            foregroundService: {
              notificationTitle: `🏃 Running • ${dist} • ${time}`,
              notificationBody: `Pace: ${pace} • Speed: ${speedKmh.toFixed(1)} km/h`,
              notificationColor: "#FF6600",
              killServiceOnDestroy: false,
            },
            activityType: Location.ActivityType.Fitness,
            showsBackgroundLocationIndicator: true,
            pausesUpdatesAutomatically: false,
          });
        } catch {
          // Notification update failed silently
        }
      }
    } catch (e) {
      console.error("[BG] Processing error:", e);
    }
  },
);