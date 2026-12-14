import { LocalDatabaseServices } from "@/database/types/LocalDatabaseServices";
import { log } from "@/shared/utils/log";
import { createAsyncThunk } from "@reduxjs/toolkit";
import { RootReduxState } from "../index";
import { IExerciseHistory } from "@/shared/models/IExerciseHistory";
import { ExerciseHistoryServices } from "@/services/ExerciseHistoryServices";
import { toPlainObject } from "@/database/utils/toPlainObject";

/**
 * @description the first parameter from  async (input: Input, { getState, rejectWithValue })
 */
type Input = {
  dataBase?: LocalDatabaseServices;
  ignoreCheckState?: boolean;
} | void;

type Output = IExerciseHistory[] | null;

type State = {
  state: RootReduxState;
  rejectValue: string;
  extra: {
    databaseService: LocalDatabaseServices;
    getDatabaseService: () => LocalDatabaseServices | null;
  };
};

export const fetchExerciseHistory = createAsyncThunk<Output, Input, State>(
  "exerciseHistory/fetchExerciseHistory",
  async (
    inputData,
    { getState, rejectWithValue, extra },
  ): Promise<Output | ReturnType<typeof rejectWithValue>> => {
    try {
      const state: RootReduxState = getState();

      // 1. Verificar no estado Redux
      if (!inputData?.ignoreCheckState) {
        const listExerciseHistory =
          state.exerciseHistory?.listExerciseHistory ?? [];
        if (listExerciseHistory.length > 0) {
          log("exercise history found in Redux state");
          return listExerciseHistory;
        }
      }

      // 2. Verificar no banco local
      const databaseLocalService =
        inputData?.dataBase ?? extra.getDatabaseService();

      if (!databaseLocalService) {
        return rejectWithValue("Database service not available");
      }

      const exerciseHistoryList =
        databaseLocalService.exerciseHistoryLocalService?.getAll();

      if (exerciseHistoryList?.length > 0) {
        log("exercise history found in the local database");

        // 🔥 Converter para objetos JS puros
        const plainList = toPlainObject(exerciseHistoryList) as Output;
        return plainList;
      }

      // 3. Buscar da API
      const user = state.user?.user;
      if (!user) {
        return rejectWithValue("User not authenticated") as any;
      }

      const userId = user.id;
      if (!userId) {
        return rejectWithValue("User ID not available") as any;
      }

      const res = await ExerciseHistoryServices.getAllByUserId(userId);

      if (res?.length > 0) {
        databaseLocalService.exerciseHistoryLocalService?.saveList(res);
        log("exercise history found in the API");
        return res;
      }

      return [];
    } catch (error) {
      log("Error fetching exercise history:", error);
      return rejectWithValue("Failed to fetch exercise history");
    }
  },
);

export const addNewExerciseHistory = createAsyncThunk<
  IExerciseHistory | null,
  IExerciseHistory,
  State
>(
  "exerciseHistory/addNewExerciseHistory",
  async (exerciseData, { rejectWithValue, extra }) => {
    try {
      const CHUNK_SIZE = 200;
      const routePoints = exerciseData.routePoints || [];
      const needsChunking = routePoints.length > CHUNK_SIZE;

      let createdRecord: IExerciseHistory | null = null;

      if (needsChunking) {
        // 1. Create main record WITHOUT routePoints in API
        // ✅ ID will come from backend response, not from client
        const res = await ExerciseHistoryServices.create({
          ...exerciseData,
          routePoints: [],
        });

        if (!res) {
          return rejectWithValue("No response from API");
        }

        createdRecord = res;
        const backendId = res.id; // ✅ Use backend generated ID for chunks

        log(`[ExerciseHistory] Record created with backend ID: ${backendId}`);

        // 2. Upload chunks using the backend ID
        const chunks: (typeof routePoints)[] = [];
        for (let i = 0; i < routePoints.length; i += CHUNK_SIZE) {
          chunks.push(routePoints.slice(i, i + CHUNK_SIZE));
        }

        log(
          `[ExerciseHistory] ${routePoints.length} points → ${chunks.length} chunks`,
        );

        for (let i = 0; i < chunks.length; i++) {
          await ExerciseHistoryServices.addRouteChunk({
            exerciseHistoryId: backendId, 
            chunk: chunks[i],
            chunkIndex: i,
            totalChunks: chunks.length,
          });

          log(`[ExerciseHistory] Chunk ${i + 1}/${chunks.length} uploaded`);
        }

        // 3. Save locally with backend ID and all route points
        const databaseLocalService = extra.getDatabaseService();
        if (databaseLocalService) {
          const localRecord =
            await databaseLocalService?.exerciseHistoryLocalService?.add({
              ...exerciseData,
              id: backendId,
              routePoints, // ✅ Save all optimized points locally
            });

          return localRecord ?? null;
        }

        return createdRecord;
      } else {
        // Small enough, send normally
        const res = await ExerciseHistoryServices.create(exerciseData);

        if (!res) {
          return rejectWithValue("No response from API");
        }

        createdRecord = res;

        // Save locally
        const databaseLocalService = extra.getDatabaseService();
        if (databaseLocalService) {
          const localRecord =
            await databaseLocalService?.exerciseHistoryLocalService?.add({
              ...exerciseData,
              id: res.id, // ✅ Sync local ID with backend ID
            });

          return localRecord ?? null;
        }

        return createdRecord;
      }
    } catch (error) {
      log("Error adding exercise history:", error);
      // ✅ Re-throw so rejected.match() works in onFinishExercise
      return rejectWithValue("Failed to add exercise history");
    }
  },
);

// export const addNewExerciseHistory = createAsyncThunk<
//   IExerciseHistory | null,
//   IExerciseHistory,
//   State
// >(
//   "exerciseHistory/addNewExerciseHistory",
//   async (exerciseData, { rejectWithValue, extra }) => {
//     try {
//       const CHUNK_SIZE = 200;
//       const routePoints = exerciseData.routePoints || [];
//       const needsChunking = routePoints.length > CHUNK_SIZE;

//       const databaseLocalService = extra.getDatabaseService();

//       if (needsChunking) {
//         // 1. Create main record WITHOUT routePoints (API + Local)
//         const res = await ExerciseHistoryServices.create({
//           ...exerciseData,
//           routePoints: [],
//         });

//         if (!res) {
//           return rejectWithValue("No response from API");
//         }

//         // 2. Save main record locally WITHOUT routePoints
//         if (databaseLocalService) {
//           databaseLocalService?.exerciseHistoryLocalService?.add({
//             ...exerciseData,
//             routePoints: [],
//           });
//         }

//         // 3. Upload chunks to API + append locally
//         const chunks: (typeof routePoints)[] = [];
//         for (let i = 0; i < routePoints.length; i += CHUNK_SIZE) {
//           chunks.push(routePoints.slice(i, i + CHUNK_SIZE));
//         }

//         log(
//           `[ExerciseHistory] ${routePoints.length} points → ${chunks.length} chunks`,
//         );

//         for (let i = 0; i < chunks.length; i++) {
//           // API chunk
//           await ExerciseHistoryServices.addRouteChunk({
//             exerciseHistoryId: exerciseData.id,
//             chunk: chunks[i],
//             chunkIndex: i,
//             totalChunks: chunks.length,
//           });

//           // Local chunk
//           databaseLocalService?.exerciseHistoryLocalService?.addRouteChunk(
//             exerciseData.id,
//             chunks[i],
//           );

//           log(`[ExerciseHistory] Chunk ${i + 1}/${chunks.length} uploaded`);
//         }

//         // Return the final local record with all points
//         return (
//           databaseLocalService?.exerciseHistoryLocalService?.getById(
//             exerciseData.id,
//           ) ?? null
//         );
//       } else {
//         // Small enough, send normally
//         const res = await ExerciseHistoryServices.create(exerciseData);

//         if (!res) {
//           return rejectWithValue("No response from API");
//         }

//         if (databaseLocalService) {
//           const localRes =
//             databaseLocalService?.exerciseHistoryLocalService?.add(
//               exerciseData,
//             );
//           return localRes ?? null;
//         }
//       }

//       return null;
//     } catch (error) {
//       log("Error adding exercise history:", error);
//       return rejectWithValue("Failed to add exercise history");
//     }
//   },
// );

export const clearAllExerciseHistory = createAsyncThunk<void, void, State>(
  "exerciseHistory/clearAllExerciseHistory",
  async (_, { extra }) => {
    const databaseLocalService = extra.getDatabaseService();
    if (!databaseLocalService) {
      log("Database service not available");
      return;
    }
    await databaseLocalService?.exerciseHistoryLocalService?.resetAll();
  },
);
