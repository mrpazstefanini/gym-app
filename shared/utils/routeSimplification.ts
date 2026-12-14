// utils/routeSimplification.ts

import { LocationObjectCoords } from "expo-location";

interface LocationCoordsWithTimestamp extends LocationObjectCoords {
  timestamp?: number;
}

/** * Generic coordinate type compatible with LocationCoordsWithTimestamp * Uses null (expo-location standard) instead of optional (?) */
type Coordinate = LocationCoordsWithTimestamp;

/** * Calculate perpendicular distance from point to line */
const perpendicularDistance = (
  point: Coordinate,
  lineStart: Coordinate,
  lineEnd: Coordinate,
): number => {
  const dx = lineEnd.longitude - lineStart.longitude;
  const dy = lineEnd.latitude - lineStart.latitude;

  if (dx === 0 && dy === 0) {
    return Math.sqrt(
      Math.pow(point.longitude - lineStart.longitude, 2) +
        Math.pow(point.latitude - lineStart.latitude, 2),
    );
  }

  const t =
    ((point.longitude - lineStart.longitude) * dx +
      (point.latitude - lineStart.latitude) * dy) /
    (dx * dx + dy * dy);

  const nearestX = lineStart.longitude + t * dx;
  const nearestY = lineStart.latitude + t * dy;

  return Math.sqrt(
    Math.pow(point.longitude - nearestX, 2) +
      Math.pow(point.latitude - nearestY, 2),
  );
};

/** * Ramer-Douglas-Peucker algorithm * epsilon: tolerance in degrees (0.00001 ≈ 1 meter) */
export const simplifyRoute = (
  points: Coordinate[],
  epsilon: number = 0.00005, // ~5 meters tolerance
): Coordinate[] => {
  if (points.length <= 2) return points;

  let maxDistance = 0;
  let maxIndex = 0;

  for (let i = 1; i < points.length - 1; i++) {
    const distance = perpendicularDistance(
      points[i],
      points[0],
      points[points.length - 1],
    );

    if (distance > maxDistance) {
      maxDistance = distance;
      maxIndex = i;
    }
  }

  if (maxDistance > epsilon) {
    const leftPoints = simplifyRoute(points.slice(0, maxIndex + 1), epsilon);
    const rightPoints = simplifyRoute(points.slice(maxIndex), epsilon);

    return [...leftPoints.slice(0, -1), ...rightPoints];
  }

  return [points[0], points[points.length - 1]];
};

/** * Limit max points with uniform sampling as fallback */
export const limitRoutePoints = (
  points: Coordinate[],
  maxPoints: number = 500,
): Coordinate[] => {
  if (points.length <= maxPoints) return points;

  const step = Math.ceil(points.length / maxPoints);
  const sampled: Coordinate[] = [];

  for (let i = 0; i < points.length; i += step) {
    sampled.push(points[i]);
  }

  // Always include the last point
  if (sampled[sampled.length - 1] !== points[points.length - 1]) {
    sampled.push(points[points.length - 1]);
  }

  return sampled;
};

/** * Main function: simplify + limit */
export const optimizeRoutePoints = (
  points: Coordinate[],
  options: {
    epsilon?: number;
    maxPoints?: number;
  } = {},
): Coordinate[] => {
  const { epsilon = 0.00005, maxPoints = 500 } = options;

  if (points.length === 0) return points;

  console.log(`[Route] Original points: ${points.length}`);

  // Step 1: Simplify with RDP
  const simplified = simplifyRoute(points, epsilon);
  console.log(`[Route] After RDP simplification: ${simplified.length}`);

  // Step 2: Hard limit if still too many
  const limited = limitRoutePoints(simplified, maxPoints);
  console.log(`[Route] After limit: ${limited.length}`);

  return limited;
};