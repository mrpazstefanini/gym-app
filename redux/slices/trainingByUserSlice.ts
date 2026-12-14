import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { ITrainingByUser } from "@/shared/models/ITrainingByUser";
import {
  clearAllTrainingsByUser,
  fetchTrainingByUser,
  updateManyTrainingByUser,
} from "../actions/trainingByUsersActions";

export interface TrainingByUserState {
  trainingByUserList: ITrainingByUser[] | null;
  loading: boolean;
  error?: string;
}

const initialState: TrainingByUserState = {
  trainingByUserList: [],
  loading: false,
  error: undefined,
};

const trainingSlice = createSlice({
  name: "training",
  initialState,
  reducers: {
    setTrainingByUser: (state, action: PayloadAction<ITrainingByUser[]>) => {
      state.trainingByUserList = action.payload;
    },
    clearTrainingByUserState: (state) => {
      state.trainingByUserList = [];
    },
  },
  extraReducers: (builder) => {
    // getting data
    builder.addCase(fetchTrainingByUser.pending, (state) => {
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(fetchTrainingByUser.fulfilled, (state, action) => {
      state.trainingByUserList = action.payload;
      state.loading = false;
    });
    builder.addCase(fetchTrainingByUser.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    });

    // ✅ updating data — was completely missing, causing UI to never react
    builder.addCase(updateManyTrainingByUser.pending, (state) => {
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(updateManyTrainingByUser.fulfilled, (state, action) => {
      state.loading = false;

      if (!action.payload || !state.trainingByUserList) return;

      // ✅ Merges each updated training back into the list immediately
      // This triggers re-render without waiting for fetchTrainingByUser
      action.payload.forEach((updatedTraining: ITrainingByUser) => {
        const index = state.trainingByUserList!.findIndex(
          (tbu) => tbu.id === updatedTraining.id,
        );
        if (index !== -1) {
          state.trainingByUserList![index] = updatedTraining;
        }
      });
    });
    builder.addCase(updateManyTrainingByUser.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    });

    // clearing data
    builder.addCase(clearAllTrainingsByUser.pending, (state) => {
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(clearAllTrainingsByUser.fulfilled, (state) => {
      state.trainingByUserList = initialState.trainingByUserList;
      state.loading = false;
    });
    builder.addCase(clearAllTrainingsByUser.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    });
  },
});

export const { setTrainingByUser, clearTrainingByUserState } =
  trainingSlice.actions;
export default trainingSlice.reducer;